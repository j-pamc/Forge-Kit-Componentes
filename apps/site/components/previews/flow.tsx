'use client';

import { Flow } from '@forgekc/react/diagrams';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Flow
            label="Expense approval"
            defaultValue={{
              version: 1,
              notation: 'flowchart',
              name: 'Expense approval',
              nodes: [
                { id: 'start', kind: 'start', label: 'Receipt received' },
                { id: 'check', kind: 'process', label: 'Check the receipt' },
                { id: 'ok', kind: 'decision', label: 'Valid?' },
                { id: 'pay', kind: 'io', label: 'Send the payment' },
                { id: 'reject', kind: 'process', label: 'Ask for a new receipt' },
                { id: 'end', kind: 'end', label: 'Done' }
              ],
              edges: [
                { id: 'e1', from: 'start', to: 'check' },
                { id: 'e2', from: 'check', to: 'ok' },
                { id: 'e3', from: 'ok', to: 'pay', label: 'yes' },
                { id: 'e4', from: 'ok', to: 'reject', label: 'no' },
                { id: 'e5', from: 'pay', to: 'end' },
                { id: 'e6', from: 'reject', to: 'check' }
              ]
            }}
          />
        </Preview>
      );
}
