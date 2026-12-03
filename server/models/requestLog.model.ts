export interface RequestLogEntry {
  id: string;
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  authenticated: boolean;
  timestamp: string;
}

const MAX_LOGS = 25;
const logs: RequestLogEntry[] = [];

export const RequestLogModel = {
  record(entry: Omit<RequestLogEntry, 'id' | 'timestamp'>): RequestLogEntry {
    const record: RequestLogEntry = {
      ...entry,
      id: `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    };
    logs.unshift(record);
    if (logs.length > MAX_LOGS) {
      logs.length = MAX_LOGS;
    }
    return record;
  },

  getRecent(): RequestLogEntry[] {
    return [...logs];
  },
};
