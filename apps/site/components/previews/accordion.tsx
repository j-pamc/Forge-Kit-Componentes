'use client';

import { Accordion, Text } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <Accordion
            defaultValue="general"
            items={[
              { id: 'general', title: 'General', content: <Text>Workspace name and locale.</Text> },
              { id: 'members', title: 'Members', content: <Text>Invite people and set roles.</Text> }
            ]}
          />
        </Preview>
      );
}
