import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { RequestLogModel } from '../models/requestLog.model.ts';
import { sendError, sendSuccess } from '../utils/response.util.ts';

export interface FileTreeNode {
  name: string;
  relativePath: string;
  type: 'file' | 'directory';
  sizeBytes?: number;
  children?: FileTreeNode[];
}

const SERVER_ROOT = path.resolve(process.cwd(), 'server');

function buildTree(dirPath: string, baseRelative = 'server'): FileTreeNode[] {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const sorted = entries.sort((a, b) => {
    if (a.isDirectory() && !b.isDirectory()) return -1;
    if (!a.isDirectory() && b.isDirectory()) return 1;
    return a.name.localeCompare(b.name);
  });

  return sorted.map((entry) => {
    const fullPath = path.join(dirPath, entry.name);
    const relativePath = `${baseRelative}/${entry.name}`;

    if (entry.isDirectory()) {
      return {
        name: entry.name,
        relativePath,
        type: 'directory',
        children: buildTree(fullPath, relativePath),
      };
    }

    const stat = fs.statSync(fullPath);
    return {
      name: entry.name,
      relativePath,
      type: 'file',
      sizeBytes: stat.size,
    };
  });
}

export function getProjectStructure(_req: Request, res: Response): void {
  if (!fs.existsSync(SERVER_ROOT)) {
    sendError(res, 404, 'Backend directory not found');
    return;
  }

  const tree: FileTreeNode[] = [
    {
      name: 'server',
      relativePath: 'server',
      type: 'directory',
      children: buildTree(SERVER_ROOT, 'server'),
    },
    {
      name: 'server.ts',
      relativePath: 'server.ts',
      type: 'file',
      sizeBytes: fs.existsSync(path.resolve(process.cwd(), 'server.ts'))
        ? fs.statSync(path.resolve(process.cwd(), 'server.ts')).size
        : 0,
    },
  ];

  sendSuccess(res, 200, {
    tree,
    recentLogs: RequestLogModel.getRecent(),
  });
}

export function getServerSourceFile(req: Request, res: Response): void {
  const rawPath = req.query.path;
  if (typeof rawPath !== 'string' || !rawPath.trim()) {
    sendError(res, 400, 'Missing file path query parameter');
    return;
  }

  if (rawPath === 'server.ts') {
    const entryPath = path.resolve(process.cwd(), 'server.ts');
    const content = fs.readFileSync(entryPath, 'utf8');
    sendSuccess(res, 200, { path: 'server.ts', content });
    return;
  }

  const normalizedRel = rawPath.replace(/^server\//, '');
  const resolved = path.resolve(SERVER_ROOT, normalizedRel);

  if (
    !resolved.startsWith(SERVER_ROOT + path.sep) ||
    !resolved.endsWith('.ts') ||
    !fs.existsSync(resolved) ||
    !fs.statSync(resolved).isFile()
  ) {
    sendError(res, 404, 'Requested server source file was not found');
    return;
  }

  const content = fs.readFileSync(resolved, 'utf8');
  sendSuccess(res, 200, {
    path: `server/${normalizedRel}`,
    content,
  });
}
