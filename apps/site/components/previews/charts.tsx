'use client';

import { ChartsDashboard } from '../charts-dashboard';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <ChartsDashboard />
        </Preview>
      );
}
