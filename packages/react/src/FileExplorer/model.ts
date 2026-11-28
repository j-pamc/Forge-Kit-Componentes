/** FileExplorer data model. Folder nodes use the shared Tree model (FX1). */
import { parentMapFromNodes, type TreeNode } from '../Tree/model';
import type { FileExplorerItem } from '../FileExplorer';

export type FileExplorerSortKey = 'name' | 'modified' | 'size';
export type FileExplorerSortDirection = 'asc' | 'desc';
export type FileExplorerView = 'list' | 'grid';

const byName = (a: FileExplorerItem, b: FileExplorerItem) => a.name.localeCompare(b.name);

/** Folders always come first; within a kind the selected column decides the order. */
export function sortContents(
  items: FileExplorerItem[],
  sortBy: FileExplorerSortKey,
  direction: FileExplorerSortDirection
): FileExplorerItem[] {
  const factor = direction === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
    if (sortBy === 'size') return factor * ((a.size ?? 0) - (b.size ?? 0)) || byName(a, b);
    if (sortBy === 'modified') {
      return factor * ((a.modified ?? '').localeCompare(b.modified ?? '')) || byName(a, b);
    }
    return factor * byName(a, b);
  });
}

/** Builds the folder hierarchy as Tree nodes — no second tree implementation. */
export function folderNodes(items: FileExplorerItem[], parentId: string | null): TreeNode[] {
  return items
    .filter((item) => item.kind === 'folder' && item.parentId === parentId)
    .sort(byName)
    .map((item) => {
      const children = folderNodes(items, item.id);
      return { id: item.id, label: item.name, children: children.length > 0 ? children : undefined };
    });
}

/** Ancestors with children start expanded so the current folder is reachable in the tree. */
export function expandedFolders(items: FileExplorerItem[]): string[] {
  const parents = new Set(
    items
      .filter((item) => item.kind === 'folder' && item.parentId !== null)
      .map((item) => item.parentId)
  );
  return items.filter((item) => item.kind === 'folder' && parents.has(item.id)).map((item) => item.id);
}

/** Breadcrumb trail for a folder id; the parent map comes from the shared Tree model. */
export function pathTo(
  nodes: TreeNode[],
  byId: Map<string, FileExplorerItem>,
  current: string | null
): FileExplorerItem[] {
  const parents = parentMapFromNodes(nodes);
  const path: FileExplorerItem[] = [];
  const seen = new Set<string>();
  let cursor = current;
  while (cursor && !seen.has(cursor)) {
    seen.add(cursor);
    const item = byId.get(cursor);
    if (!item) break;
    path.unshift(item);
    cursor = parents.get(cursor) ?? null;
  }
  return path;
}

interface SizeTexts {
  size: string;
  unitB: string;
  unitKB: string;
  unitMB: string;
}

export function formatSize(item: FileExplorerItem, texts: SizeTexts): string {
  if (item.kind !== 'file' || item.size == null) return '';
  let value = item.size;
  let unit = texts.unitB;
  if (item.size >= 1024 * 1024) {
    value = Number((item.size / (1024 * 1024)).toFixed(1));
    unit = texts.unitMB;
  } else if (item.size >= 1024) {
    value = Number((item.size / 1024).toFixed(1));
    unit = texts.unitKB;
  }
  return texts.size.replace('{size}', String(value)).replace('{unit}', unit);
}

/** Decorative icon chosen from the extension; only core icons are used. */
export function fileTypeIcon(item: FileExplorerItem): string {
  if (item.kind === 'folder') return 'folder';
  const extension = item.name.split('.').pop()?.toLowerCase() ?? '';
  if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'avif'].includes(extension)) return 'image';
  if (['ts', 'tsx', 'js', 'jsx', 'json', 'html', 'css', 'py', 'go', 'rs', 'java', 'c'].includes(extension))
    return 'code';
  if (['sh', 'bat', 'ps1', 'sql'].includes(extension)) return 'script';
  if (['txt', 'md', 'pdf', 'doc', 'docx', 'rtf'].includes(extension)) return 'file';
  return 'file';
}
