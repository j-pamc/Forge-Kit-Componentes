'use client';

import { useState } from 'react';
import { FileExplorer, Heading, Stack, Text, type FileExplorerItem } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface FileManagerProps {
  /** Called after a rename, a delete or a new folder, with the items as they are now. */
  onChange?: (items: FileExplorerItem[]) => void | Promise<void>;
}

const ITEMS: FileExplorerItem[] = [
  { id: 'docs', name: 'Documents', kind: 'folder', parentId: null },
  { id: 'images', name: 'Images', kind: 'folder', parentId: null },
  { id: 'src', name: 'Source', kind: 'folder', parentId: null },
  { id: 'brief', name: 'brief.pdf', kind: 'file', parentId: 'docs', size: 240000, modified: '2026-11-10' },
  { id: 'notes', name: 'notes.md', kind: 'file', parentId: 'docs', size: 2400, modified: '2026-11-09' },
  { id: 'logo', name: 'logo.svg', kind: 'file', parentId: 'images', size: 4800, modified: '2026-11-02' },
  { id: 'hero', name: 'hero.png', kind: 'file', parentId: 'images', size: 820000, modified: '2026-11-05' },
  { id: 'app', name: 'app.tsx', kind: 'file', parentId: 'src', size: 3400, modified: '2026-11-11' },
  { id: 'theme', name: 'theme.css', kind: 'file', parentId: 'src', size: 1800, modified: '2026-11-07' },
  { id: 'readme', name: 'README.md', kind: 'file', parentId: null, size: 940, modified: '2026-11-01' }
];

export default function FileManager({ onChange }: FileManagerProps) {
  const t = useTexts(texts);
  const [items, setItems] = useState<FileExplorerItem[]>(ITEMS);

  const update = (next: FileExplorerItem[]) => {
    setItems(next);
    void onChange?.(next);
  };

  /** A folder takes its whole subtree with it. */
  const remove = (id: string) => {
    const gone = new Set([id]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const item of items) {
        if (item.parentId && gone.has(item.parentId) && !gone.has(item.id)) {
          gone.add(item.id);
          grew = true;
        }
      }
    }
    update(items.filter((item) => !gone.has(item.id)));
  };

  return (
    <div style={{ padding: '1rem', minInlineSize: 0 }}>
      <FileExplorer
        label={t.label}
        items={items}
        onRename={(id, name) => update(items.map((item) => (item.id === id ? { ...item, name } : item)))}
        onDelete={remove}
        onNewFolder={(parentId) => update([...items, { id: crypto.randomUUID(), name: t.newFolder, kind: 'folder', parentId }])}
        renderPreview={(item) => (
          <Stack gap="xs">
            <Heading level={2} size="sm">
              {item.name}
            </Heading>
            <Text color="muted">
              {t.size}: {item.size ? `${Math.max(1, Math.round(item.size / 1000))} ${t.kb}` : '-'}
            </Text>
            <Text color="muted">
              {t.modified}: {item.modified ?? '-'}
            </Text>
          </Stack>
        )}
      />
    </div>
  );
}
