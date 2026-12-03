import { useState } from 'react';
import type { RequestLogEntry } from '../types/api';

interface RequestLogsTableProps {
  logs: RequestLogEntry[];
  onTriggerSampleCheck: () => void;
}

type LogFilter = 'all' | 'GET' | 'POST' | '4xx';

export function RequestLogsTable({
  logs,
  onTriggerSampleCheck,
}: RequestLogsTableProps) {
  const [filter, setFilter] = useState<LogFilter>('all');

  const filteredLogs = logs.filter((entry) => {
    if (filter === 'GET') return entry.method === 'GET';
    if (filter === 'POST') return entry.method === 'POST';
    if (filter === '4xx') return entry.statusCode >= 400;
    return true;
  });

  return (
    <section
      id="logs"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Server Request Log
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live HTTP requests recorded by Express middleware
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(['all', 'GET', 'POST', '4xx'] as LogFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {key === 'all' ? 'All' : key}
            </button>
          ))}
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            {logs.length === 0
              ? 'No API requests recorded yet'
              : 'No matching requests for this filter'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {logs.length === 0
              ? 'Run a check or send any request from the workbench above.'
              : 'Switch the filter tab or send another request.'}
          </p>
          {logs.length === 0 && (
            <button
              type="button"
              onClick={onTriggerSampleCheck}
              className="mt-4 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
            >
              Run All Checks
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/40">
                <th className="py-2.5 px-5">Method</th>
                <th className="py-2.5 px-4">Endpoint</th>
                <th className="py-2.5 px-4">Auth Header</th>
                <th className="py-2.5 px-4 text-right">Status</th>
                <th className="py-2.5 px-4 text-right">Duration</th>
                <th className="py-2.5 px-5 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredLogs.map((log) => {
                const isOk = log.statusCode >= 200 && log.statusCode < 300;
                return (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors h-10">
                    <td className="px-5 font-mono font-semibold text-slate-800">
                      {log.method}
                    </td>
                    <td className="px-4 font-mono text-slate-700">{log.path}</td>
                    <td className="px-4 text-slate-500">
                      {log.authenticated ? 'Bearer JWT' : 'Public'}
                    </td>
                    <td
                      className={`px-4 text-right font-mono font-semibold tabular-nums ${
                        isOk ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {log.statusCode}
                    </td>
                    <td className="px-4 text-right font-mono text-slate-600 tabular-nums">
                      {log.durationMs} ms
                    </td>
                    <td className="px-5 text-right font-mono text-slate-500 tabular-nums">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
