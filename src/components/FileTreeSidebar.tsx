import { ChevronDown, ChevronRight, FileCode2, Folder, FolderOpen } from 'lucide-react';
import { useState } from 'react';
import type { FileTreeNode } from '../types/api';

interface FileTreeSidebarProps {
  tree: FileTreeNode[];
  selectedFile: string;
  onSelectFile: (relativePath: string) => void;
  loading: boolean;
}

interface TreeBranchProps {
  node: FileTreeNode;
  depth: number;
  selectedFile: string;
  onSelectFile: (relativePath: string) => void;
}

function TreeBranch({ node, depth, selectedFile, onSelectFile }: TreeBranchProps) {
  const [expanded, setExpanded] = useState(true);
  const paddingLeft = 10 + depth * 14;

  if (node.type === 'directory') {
    return (
      <div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          style={{ paddingLeft: `${paddingLeft}px` }}
          className="w-full flex items-center gap-2 py-1.5 pr-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-sky-600"
        >
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          )}
          {expanded ? (
            <FolderOpen className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          ) : (
            <Folder className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          )}
          <span className="truncate">{node.name}</span>
        </button>
        {expanded && node.children && (
          <div>
            {node.children.map((child) => (
              <TreeBranch
                key={child.relativePath}
                node={child}
                depth={depth + 1}
                selectedFile={selectedFile}
                onSelectFile={onSelectFile}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const isSelected = selectedFile === node.relativePath;

  return (
    <button
      type="button"
      onClick={() => onSelectFile(node.relativePath)}
      style={{ paddingLeft: `${paddingLeft + 18}px` }}
      className={`w-full flex items-center justify-between gap-2 py-1.5 pr-2 text-left text-xs rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-sky-600 ${
        isSelected
          ? 'bg-slate-900 text-white font-medium'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      <span className="flex items-center gap-2 min-w-0">
        <FileCode2
          className={`w-3.5 h-3.5 shrink-0 ${
            isSelected ? 'text-sky-300' : 'text-slate-400'
          }`}
        />
        <span className="truncate font-mono text-[11px]">{node.name}</span>
      </span>
      {typeof node.sizeBytes === 'number' && (
        <span
          className={`font-mono text-[10px] tabular-nums shrink-0 ${
            isSelected ? 'text-slate-300' : 'text-slate-400'
          }`}
        >
          {node.sizeBytes}B
        </span>
      )}
    </button>
  );
}

export function FileTreeSidebar({
  tree,
  selectedFile,
  onSelectFile,
  loading,
}: FileTreeSidebarProps) {
  if (loading) {
    return (
      <div className="space-y-2 py-1" aria-label="Loading backend structure">
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <div
            key={idx}
            className="h-6 bg-slate-100 rounded animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (tree.length === 0) {
    return (
      <p className="text-xs text-slate-500 py-2">
        No server files found.
      </p>
    );
  }

  return (
    <nav aria-label="Backend folder tree" className="space-y-0.5">
      {tree.map((node) => (
        <TreeBranch
          key={node.relativePath}
          node={node}
          depth={0}
          selectedFile={selectedFile}
          onSelectFile={onSelectFile}
        />
      ))}
    </nav>
  );
}
