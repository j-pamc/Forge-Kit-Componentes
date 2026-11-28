'use client';

import { Tabs, Text } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <Tabs
            defaultValue="details"
            items={[
              { id: 'details', label: 'Details', content: <Text>Project details.</Text> },
              { id: 'activity', label: 'Activity', content: <Text>Recent activity.</Text> }
            ]}
          />
        </Preview>
      );
}
