'use client';

import { useState } from 'react';
import { Pagination } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

function ControlledPagination() {
  const [page, setPage] = useState(1);
  return <Pagination total={120} page={page} pageSize={20} onChange={setPage} />;
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <ControlledPagination />
        </Preview>
      );
}
