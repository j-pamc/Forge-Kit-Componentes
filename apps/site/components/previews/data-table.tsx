'use client';

import { DataTableShowcase } from '../datatable-showcase';
import type { PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return <DataTableShowcase />;
}
