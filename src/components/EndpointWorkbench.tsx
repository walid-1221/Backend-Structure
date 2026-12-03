import { Check, Copy, KeyRound, Lock, Play, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type {
  ApiExecutionResult,
  EndpointKey,
  EndpointSpec,
} from '../types/api';

interface EndpointWorkbenchProps {
  specs: EndpointSpec[];
  activeEndpoint: EndpointKey;
  onSelectEndpoint: (key: EndpointKey) => void;
  issuedToken: string;
  onTokenIssued: (token: string) => void;
  onInspectController: (controllerPath: string) => void;
  onRequestComplete: () => void;
}

function decodeJwtClaims(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function EndpointWorkbench({
  specs,
  activeEndpoint,
  onSelectEndpoint,
  issuedToken,
  onTokenIssued,
  onInspectController,
  onRequestComplete,
}: EndpointWorkbenchProps) {
  const activeSpec = specs.find((s) => s.key === activeEndpoint) ?? specs[0];

  const [usernameParam, setUsernameParam] = useState('module15_learner');
  const [postBodyText, setPostBodyText] = useState(
    '{\n  "assignment": "Module 15",\n  "author": "Student",\n  "topic": "Express MVC & JWT"\n}'
  );
  const [bearerInput, setBearerInput] = useState('');
  const [responseFormat, setResponseFormat] = useState<'json' | 'text'>('json');
  const [isSending, setIsSending] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [resultsByKey, setResultsByKey] = useState<
    Partial<Record<EndpointKey, ApiExecutionResult>>
  >({});
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  const currentResult = resultsByKey[activeEndpoint] ?? null;
  const effectiveBearer = bearerInput || issuedToken;
  const decodedClaims = issuedToken ? decodeJwtClaims(issuedToken) : null;

  function buildTargetUrl(): string {
    if (activeEndpoint === 'token' && usernameParam.trim()) {
      return `${activeSpec.path}?username=${encodeURIComponent(usernameParam.trim())}`;
    }
    if (
      (activeEndpoint === 'hello' || activeEndpoint === 'post') &&
      responseFormat === 'text'
    ) {
      return `${activeSpec.path}?format=text`;
    }
    return activeSpec.path;
  }

  function buildCurlCommand(): string {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const url = `${origin}${buildTargetUrl()}`;

    if (activeSpec.method === 'POST') {
      const compactBody = postBodyText.replace(/\s+/g, ' ').trim();
      return `curl -X POST "${url}" -H "Content-Type: application/json" -d '${compactBody}'`;
    }
    if (activeEndpoint === 'protected' && effectiveBearer) {
      return `curl -X GET "${url}" -H "Authorization: Bearer ${effectiveBearer}"`;
    }
    return `curl -X GET "${url}"`;
  }

  async function handleSendRequest() {
    setClientError(null);
    const url = buildTargetUrl();
    const headers: Record<string, string> = {};
    let bodyPayload: string | undefined;

    if (activeSpec.method === 'POST') {
      try {
        const parsed = JSON.parse(postBodyText);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
          setClientError('POST body must be a valid JSON object.');
          return;
        }
        headers['Content-Type'] = 'application/json';
        bodyPayload = JSON.stringify(parsed);
      } catch {
        setClientError('Invalid JSON syntax in request body.');
        return;
      }
    }

    if (activeEndpoint === 'protected' && effectiveBearer.trim()) {
      headers['Authorization'] = `Bearer ${effectiveBearer.trim()}`;
    }

    setIsSending(true);
    const startedAt = performance.now();

    try {
      const response = await fetch(url, {
        method: activeSpec.method,
        headers,
        body: bodyPayload,
      });

      const durationMs = Number((performance.now() - startedAt).toFixed(1));
      const contentType = response.headers.get('content-type') || '';
      const responseHeaders: Record<string, string> = {
        'content-type': contentType || 'application/json',
      };

      let parsedBody: unknown = null;
      let rawText: string | undefined;

      if (contentType.includes('application/json')) {
        parsedBody = await response.json();
        if (
          activeEndpoint === 'token' &&
          parsedBody &&
          typeof parsedBody === 'object' &&
          'token' in parsedBody &&
          typeof (parsedBody as { token?: unknown }).token === 'string'
        ) {
          const newToken = (parsedBody as { token: string }).token;
          onTokenIssued(newToken);
          setBearerInput(newToken);
        }
      } else {
        rawText = await response.text();
      }

      setResultsByKey((prev) => ({
        ...prev,
        [activeEndpoint]: {
          endpointKey: activeEndpoint,
          method: activeSpec.method,
          url,
          statusCode: response.status,
          statusText: response.statusText,
          durationMs,
          headers: responseHeaders,
          body: parsedBody,
          rawText,
          executedAt: new Date().toLocaleTimeString(),
        },
      }));
      onRequestComplete();
    } catch (err) {
      setClientError(
        err instanceof Error ? err.message : 'Failed to reach Express backend.'
      );
    } finally {
      setIsSending(false);
    }
  }

  async function handleCopyCurl() {
    try {
      await navigator.clipboard.writeText(buildCurlCommand());
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  async function handleCopyToken() {
    if (!issuedToken) return;
    try {
      await navigator.clipboard.writeText(issuedToken);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  const isSuccessStatus =
    currentResult && currentResult.statusCode >= 200 && currentResult.statusCode < 300;

  return (
    <section
      id="endpoints"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Segmented endpoint tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
        <div
          role="tablist"
          aria-label="API endpoints"
          className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg"
        >
          {specs.map((spec) => {
            const active = spec.key === activeEndpoint;
            return (
              <button
                key={spec.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setClientError(null);
                  onSelectEndpoint(spec.key);
                }}
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span
                  className={`font-mono text-[10px] font-semibold uppercase ${
                    spec.method === 'POST' ? 'text-amber-700' : 'text-sky-700'
                  }`}
                >
                  {spec.method}
                </span>
                <span>{spec.path}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onInspectController(activeSpec.controllerPath)}
          className="text-xs font-medium text-sky-700 hover:text-sky-900 underline underline-offset-4 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600"
        >
          View {activeSpec.controllerPath}
        </button>
      </div>

      {/* Main split: Request Builder | Response Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Left: Request Builder */}
        <div className="lg:col-span-6 p-5 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{activeSpec.requirementLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{activeSpec.controllerPath}</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 mt-1">
              {activeSpec.title}
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              {activeSpec.description}
            </p>
          </div>

          {/* Endpoint URL Bar */}
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`px-2 py-0.5 text-[11px] font-mono font-semibold rounded shrink-0 ${
                  activeSpec.method === 'POST'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-sky-100 text-sky-800'
                }`}
              >
                {activeSpec.method}
              </span>
              <code className="text-xs text-slate-800 truncate">
                {buildTargetUrl()}
              </code>
            </div>

            <button
              type="button"
              onClick={handleCopyCurl}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded transition-colors whitespace-nowrap shrink-0"
            >
              {copiedCurl ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy curl</span>
                </>
              )}
            </button>
          </div>

          {/* Conditional Controls */}
          {(activeEndpoint === 'hello' || activeEndpoint === 'post') && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-slate-700">
                Response Format
              </span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setResponseFormat('json')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    responseFormat === 'json'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  JSON
                </button>
                <button
                  type="button"
                  onClick={() => setResponseFormat('text')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    responseFormat === 'text'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Plain Text
                </button>
              </div>
            </div>
          )}

          {activeEndpoint === 'token' && (
            <div className="space-y-1.5">
              <label
                htmlFor="jwt-username"
                className="block text-xs font-medium text-slate-700"
              >
                Optional Username Claim
              </label>
              <input
                id="jwt-username"
                type="text"
                value={usernameParam}
                onChange={(e) => setUsernameParam(e.target.value)}
                placeholder="module15_learner"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600"
              />
              <p className="text-xs text-slate-500">
                Alphanumeric, underscore, or hyphen (2–32 chars). Signed with HS256 on the server.
              </p>
            </div>
          )}

          {activeEndpoint === 'post' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="post-json-body"
                  className="block text-xs font-medium text-slate-700"
                >
                  JSON Request Body
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setPostBodyText(
                      '{\n  "assignment": "Module 15",\n  "author": "Student",\n  "topic": "Express MVC & JWT"\n}'
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
              <textarea
                id="post-json-body"
                rows={5}
                value={postBodyText}
                onChange={(e) => setPostBodyText(e.target.value)}
                spellCheck={false}
                className="w-full px-3 py-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600"
              />
            </div>
          )}

          {activeEndpoint === 'protected' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="bearer-token-input"
                  className="block text-xs font-medium text-slate-700"
                >
                  Authorization Bearer Token
                </label>
                <div className="flex items-center gap-3">
                  {issuedToken && (
                    <button
                      type="button"
                      onClick={() => setBearerInput(issuedToken)}
                      className="text-xs font-medium text-sky-700 hover:text-sky-900"
                    >
                      Use Issued Token
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setBearerInput('')}
                    className="text-xs text-slate-500 hover:text-slate-800"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <textarea
                id="bearer-token-input"
                rows={3}
                value={bearerInput}
                onChange={(e) => setBearerInput(e.target.value)}
                placeholder="Paste a JWT or generate one from GET /api/token first..."
                spellCheck={false}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600"
              />
              <p className="text-xs text-slate-500">
                Send without a token to verify that <code className="text-slate-700">auth.middleware.ts</code> blocks access with 401 Unauthorized.
              </p>
            </div>
          )}

          {clientError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              {clientError}
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleSendRequest}
              disabled={isSending}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              {activeEndpoint === 'token' ? (
                <KeyRound className="w-4 h-4" />
              ) : activeEndpoint === 'protected' ? (
                <Lock className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{isSending ? 'Sending...' : 'Send Request'}</span>
            </button>
          </div>
        </div>

        {/* Right: Response Inspector */}
        <div className="lg:col-span-6 p-5 bg-slate-50/40 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-700">
                Server Response
              </span>

              {currentResult ? (
                <div className="flex items-center gap-3 text-xs tabular-nums">
                  <span
                    className={`font-mono font-semibold ${
                      isSuccessStatus ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {currentResult.statusCode} {currentResult.statusText}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="font-mono text-slate-600">
                    {currentResult.durationMs} ms
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-slate-500">{currentResult.executedAt}</span>
                </div>
              ) : (
                <span className="text-xs text-slate-400">Waiting for request</span>
              )}
            </div>

            {isSending ? (
              <div className="bg-slate-950 rounded-lg p-4 space-y-2.5 min-h-[220px]">
                <div className="h-4 w-2/3 bg-slate-800 rounded animate-pulse" />
                <div className="h-4 w-1/2 bg-slate-800 rounded animate-pulse" />
                <div className="h-4 w-4/5 bg-slate-800 rounded animate-pulse" />
              </div>
            ) : currentResult ? (
              <div className="bg-slate-950 text-slate-100 rounded-lg p-4 overflow-x-auto min-h-[220px] max-h-[340px]">
                <pre className="text-xs font-mono leading-relaxed whitespace-pre-wrap break-all">
                  {currentResult.rawText !== undefined
                    ? currentResult.rawText
                    : JSON.stringify(currentResult.body, null, 2)}
                </pre>
              </div>
            ) : (
              <div className="border border-dashed border-slate-300 rounded-lg p-8 text-center min-h-[220px] flex flex-col items-center justify-center">
                <p className="text-sm font-medium text-slate-700">
                  No response captured yet
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  Click Send Request to execute{' '}
                  <code className="text-slate-700">{activeSpec.path}</code> against the
                  Express server.
                </p>
              </div>
            )}
          </div>

          {/* Decoded JWT helper strip when token is generated */}
          {activeEndpoint === 'token' && issuedToken && decodedClaims && (
            <div className="border border-slate-200 bg-white rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Decoded JWT Claims (In-Memory Session)
                </span>
                <button
                  type="button"
                  onClick={handleCopyToken}
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900"
                >
                  {copiedToken ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Token Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy Token</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="text-[11px] font-mono text-slate-600 overflow-x-auto">
                {JSON.stringify(decodedClaims, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
