export interface FileTreeNode {
  name: string;
  relativePath: string;
  type: 'file' | 'directory';
  sizeBytes?: number;
  children?: FileTreeNode[];
}

export interface RequestLogEntry {
  id: string;
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  authenticated: boolean;
  timestamp: string;
}

export type EndpointKey = 'hello' | 'token' | 'post' | 'protected';

export interface EndpointSpec {
  key: EndpointKey;
  method: 'GET' | 'POST';
  path: string;
  title: string;
  requirementLabel: string;
  description: string;
  controllerPath: string;
}

export interface ApiExecutionResult {
  endpointKey: EndpointKey;
  method: string;
  url: string;
  statusCode: number;
  statusText: string;
  durationMs: number;
  headers: Record<string, string>;
  body: unknown;
  rawText?: string;
  executedAt: string;
}
