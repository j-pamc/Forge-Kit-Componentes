'use client';

import { Hierarchy } from '@forgekc/react/diagrams';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Hierarchy
            label="Company"
            defaultValue={{
              id: 'ada',
              label: 'Ada Lovelace',
              role: 'CEO',
              children: [
                {
                  id: 'grace',
                  label: 'Grace Hopper',
                  role: 'CTO',
                  children: [{ id: 'alan', label: 'Alan Turing', role: 'Engineering lead' }]
                },
                { id: 'katherine', label: 'Katherine Johnson', role: 'CFO' }
              ]
            }}
          />
        </Preview>
      );
}
