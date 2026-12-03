import { CheckCircle2, PlayCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EndpointWorkbench } from './components/EndpointWorkbench';
import { FileTreeSidebar } from './components/FileTreeSidebar';
import { RequestLogsTable } from './components/RequestLogsTable';
import { SourceViewer } from './components/SourceViewer';
import type {
  EndpointKey,
  EndpointSpec,
  FileTreeNode,
  RequestLogEntry,
} from './types/api';

const ENDPOINT_SPECS: EndpointSpec[] = [
  {
    key: 'hello',
    method: 'GET',
    path: '/api/hello',
    title: 'Hello World Endpoint',
    requirementLabel: 'Requirement 02 · GET Request',
    description:
      'Returns the "Hello World" response from hello.controller.ts via the Express API router.',
    controllerPath: 'server/controllers/hello.controller.ts',
  },
  {
    key: 'token',
    method: 'GET',
    path: '/api/token',
    title: 'Issue JSON Web Token',
    requirementLabel: 'Requirement 03 · JWT Generation',
    description:
      'Generates a signed HS256 JSON Web Token using UserModel and jsonwebtoken, returning the token in the response.',
    controllerPath: 'server/controllers/auth.controller.ts',
  },
  {
    key: 'post',
    method: 'POST',
    path: '/api/post',
    title: 'Post Body Endpoint',
    requirementLabel: 'Requirement 04 · POST Request',
    description:
      'Accepts a JSON payload, validates it safely, and responds with "I am post body" from post.controller.ts.',
    controllerPath: 'server/controllers/post.controller.ts',
  },
  {
    key: 'protected',
    method: 'GET',
    path: '/api/protected',
    title: 'Protected Auth Middleware Route',
    requirementLabel: 'Requirement 01 · Auth Middleware',
    description:
      'Protected by authenticateToken middleware. Requires a valid Bearer JWT from GET /api/token.',
    controllerPath: 'server/middlewares/auth.middleware.ts',
  },
];

interface ArchitectureLayer {
  folder: string;
  role: string;
  summary: string;
  targetFile: string;
}

const ARCHITECTURE_LAYERS: ArchitectureLayer[] = [
  {
    folder: 'server/models/',
    role: 'Data & Domain Models',
    summary: 'UserModel token payload builder and RequestLogModel traffic store.',
    targetFile: 'server/models/user.model.ts',
  },
  {
    folder: 'server/controllers/',
    role: 'Request Controllers',
    summary: 'Handles Hello World, JWT generation, POST body, and structure inspection.',
    targetFile: 'server/controllers/auth.controller.ts',
  },
  {
    folder: 'server/routes/',
    role: 'Express Routing',
    summary: 'Maps HTTP verbs and /api paths to controllers and auth middleware.',
    targetFile: 'server/routes/api.routes.ts',
  },
  {
    folder: 'server/middlewares/',
    role: 'Auth & Error Middleware',
    summary: 'Verifies Bearer JWT signatures and normalizes 404/JSON error responses.',
    targetFile: 'server/middlewares/auth.middleware.ts',
  },
];

interface VerificationSummary {
  helloOk: boolean;
  tokenOk: boolean;
  postOk: boolean;
  protectedOk: boolean;
}

export default function App() {
  const [tree, setTree] = useState<FileTreeNode[]>([]);
  const [logs, setLogs] = useState<RequestLogEntry[]>([]);
  const [loadingTree, setLoadingTree] = useState(true);

  const [selectedFile, setSelectedFile] = useState(
    'server/controllers/hello.controller.ts'
  );
  const [sourceContent, setSourceContent] = useState('');
  const [loadingSource, setLoadingSource] = useState(false);
  const [sourceError, setSourceError] = useState<string | null>(null);

  const [activeEndpoint, setActiveEndpoint] = useState<EndpointKey>('hello');
  const [issuedToken, setIssuedToken] = useState('');
  const [runningSuite, setRunningSuite] = useState(false);
  const [suiteSummary, setSuiteSummary] = useState<VerificationSummary | null>(null);

  const fetchStructure = useCallback(async () => {
    try {
      const res = await fetch('/api/structure');
      if (!res.ok) return;
      const data = (await res.json()) as {
        tree?: FileTreeNode[];
        recentLogs?: RequestLogEntry[];
      };
      if (Array.isArray(data.tree)) setTree(data.tree);
      if (Array.isArray(data.recentLogs)) setLogs(data.recentLogs);
    } catch {
      // Handled gracefully
    } finally {
      setLoadingTree(false);
    }
  }, []);

  const fetchSourceFile = useCallback(async (filePath: string) => {
    setSelectedFile(filePath);
    setLoadingSource(true);
    setSourceError(null);
    try {
      const res = await fetch(
        `/api/structure/file?path=${encodeURIComponent(filePath)}`
      );
      const data = (await res.json()) as {
        success?: boolean;
        content?: string;
        message?: string;
      };
      if (!res.ok || !data.content) {
        setSourceError(data.message || 'Unable to load source file.');
        setSourceContent('');
        return;
      }
      setSourceContent(data.content);
    } catch {
      setSourceError('Failed to fetch source file from backend.');
      setSourceContent('');
    } finally {
      setLoadingSource(false);
    }
  }, []);

  useEffect(() => {
    fetchStructure();
    fetchSourceFile('server/controllers/hello.controller.ts');
  }, [fetchStructure, fetchSourceFile]);

  function handleInspectFile(filePath: string) {
    fetchSourceFile(filePath);
    const el = document.getElementById('source');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  async function handleRunAllChecks() {
    setRunningSuite(true);
    try {
      const helloRes = await fetch('/api/hello');
      const helloJson = (await helloRes.json()) as { message?: string };

      const tokenRes = await fetch('/api/token');
      const tokenJson = (await tokenRes.json()) as { token?: string };
      const freshToken = tokenJson.token || '';
      if (freshToken) setIssuedToken(freshToken);

      const postRes = await fetch('/api/post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ check: 'Module 15 verification' }),
      });
      const postJson = (await postRes.json()) as { message?: string };

      let protectedOk = false;
      if (freshToken) {
        const protRes = await fetch('/api/protected', {
          headers: { Authorization: `Bearer ${freshToken}` },
        });
        protectedOk = protRes.ok;
      }

      setSuiteSummary({
        helloOk: helloRes.ok && helloJson.message === 'Hello World',
        tokenOk: tokenRes.ok && Boolean(freshToken),
        postOk: postRes.ok && postJson.message === 'I am post body',
        protectedOk,
      });

      await fetchStructure();
    } finally {
      setRunningSuite(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#endpoints"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Module 15 Backend
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#endpoints"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Endpoints
            </a>
            <a
              href="#architecture"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
            <a
              href="#source"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Source
            </a>
            <a
              href="#logs"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Logs
            </a>
          </nav>

          <button
            type="button"
            onClick={handleRunAllChecks}
            disabled={runningSuite}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600"
          >
            <PlayCircle className="w-4 h-4" />
            <span>{runningSuite ? 'Running Checks...' : 'Run All Checks'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="max-w-[1440px] mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sidebar: MVC Folder Structure & Requirements */}
        <aside className="lg:col-span-3 space-y-6 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900">
                Project Folder Tree
              </h2>
              <span className="text-[11px] font-mono text-slate-500">
                /server
              </span>
            </div>
            <FileTreeSidebar
              tree={tree}
              selectedFile={selectedFile}
              onSelectFile={handleInspectFile}
              loading={loadingTree}
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-900">
              Assignment Checklist
            </h2>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Models, controllers, routes, auth middleware, config & utils</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    suiteSummary?.helloOk ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setActiveEndpoint('hello')}
                  className="text-left hover:text-slate-900 transition-colors"
                >
                  GET <code className="text-slate-800">/api/hello</code> → “Hello World”
                </button>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    suiteSummary?.tokenOk ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setActiveEndpoint('token')}
                  className="text-left hover:text-slate-900 transition-colors"
                >
                  GET <code className="text-slate-800">/api/token</code> → Issue JWT
                </button>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    suiteSummary?.postOk ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setActiveEndpoint('post')}
                  className="text-left hover:text-slate-900 transition-colors"
                >
                  POST <code className="text-slate-800">/api/post</code> → “I am post body”
                </button>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    suiteSummary?.protectedOk ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setActiveEndpoint('protected')}
                  className="text-left hover:text-slate-900 transition-colors"
                >
                  GET <code className="text-slate-800">/api/protected</code> → JWT Guard
                </button>
              </li>
            </ul>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="lg:col-span-9 space-y-8 min-w-0">
          {/* Page Intro */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Express MVC Architecture</span>
              <span aria-hidden="true">·</span>
              <span>TypeScript</span>
              <span aria-hidden="true">·</span>
              <span>JWT HS256 Auth Middleware</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Express Backend API & MVC Structure
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              Interactive test bench for the Module 15 backend project. Execute the GET,
              JWT token, POST body, and protected middleware routes directly against the
              live Express server, or inspect any backend file from the tree.
            </p>
          </div>

          {/* Suite Verification Banner (shown only after user runs all checks) */}
          {suiteSummary && (
            <div
              role="status"
              className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs"
            >
              <span className="font-semibold text-slate-900">
                Verification Suite Results
              </span>
              <div className="flex flex-wrap items-center gap-4 font-mono">
                <span className={suiteSummary.helloOk ? 'text-emerald-700' : 'text-red-700'}>
                  GET /api/hello: {suiteSummary.helloOk ? 'PASS' : 'FAIL'}
                </span>
                <span className={suiteSummary.tokenOk ? 'text-emerald-700' : 'text-red-700'}>
                  GET /api/token: {suiteSummary.tokenOk ? 'PASS' : 'FAIL'}
                </span>
                <span className={suiteSummary.postOk ? 'text-emerald-700' : 'text-red-700'}>
                  POST /api/post: {suiteSummary.postOk ? 'PASS' : 'FAIL'}
                </span>
                <span
                  className={suiteSummary.protectedOk ? 'text-emerald-700' : 'text-red-700'}
                >
                  GET /api/protected: {suiteSummary.protectedOk ? 'PASS' : 'FAIL'}
                </span>
              </div>
            </div>
          )}

          {/* Interactive Endpoint Workbench */}
          <EndpointWorkbench
            specs={ENDPOINT_SPECS}
            activeEndpoint={activeEndpoint}
            onSelectEndpoint={setActiveEndpoint}
            issuedToken={issuedToken}
            onTokenIssued={setIssuedToken}
            onInspectController={handleInspectFile}
            onRequestComplete={fetchStructure}
          />

          {/* MVC Architecture Grid */}
          <section id="architecture" className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Backend MVC Folder Structure
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Organized separation of concerns across models, controllers, routes, and
                auth middleware.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {ARCHITECTURE_LAYERS.map((layer) => (
                <div
                  key={layer.folder}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-sky-700 font-medium">
                      {layer.folder}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {layer.role}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {layer.summary}
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => handleInspectFile(layer.targetFile)}
                      className="text-xs font-medium text-slate-800 hover:text-sky-700 underline underline-offset-4 transition-colors"
                    >
                      Inspect {layer.targetFile.split('/').pop()}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Source Code Inspector */}
          <SourceViewer
            filePath={selectedFile}
            content={sourceContent}
            loading={loadingSource}
            error={sourceError}
          />

          {/* Live Server Request Logs */}
          <RequestLogsTable
            logs={logs}
            onTriggerSampleCheck={handleRunAllChecks}
          />
        </main>
      </div>
    </div>
  );
}
