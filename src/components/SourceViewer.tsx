import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface SourceViewerProps {
  filePath: string;
  content: string;
  loading: boolean;
  error: string | null;
}

export function SourceViewer({
  filePath,
  content,
  loading,
  error,
}: SourceViewerProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  const lines = content ? content.split('\n') : [];

  return (
    <section
      id="source"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            Backend Source Inspector
          </h2>
          <p className="text-xs font-mono text-slate-500 truncate mt-0.5">
            {filePath}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          disabled={!content || loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Copy File</span>
            </>
          )}
        </button>
      </div>

      {loading ? (
        <div className="p-5 space-y-2.5">
          {[1, 2, 3, 4, 5, 6].map((row) => (
            <div key={row} className="h-4 bg-slate-100 rounded animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="p-5 text-sm text-red-700 bg-red-50/50">{error}</div>
      ) : (
        <div className="overflow-x-auto bg-slate-950 text-slate-100">
          <table className="w-full border-collapse text-xs font-mono leading-6">
            <tbody>
              {lines.map((line, idx) => (
                <tr key={idx} className="hover:bg-slate-900/70">
                  <td className="select-none text-right pr-4 pl-4 text-slate-500 tabular-nums w-12 align-top">
                    {idx + 1}
                  </td>
                  <td className="pr-5 whitespace-pre text-slate-100">{line || ' '}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
