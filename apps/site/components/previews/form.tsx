'use client';

import { Button, Form, FormField, Input } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Form onSubmit={() => {}}>
            <FormField label="Project name">
              <Input placeholder="Apollo" />
            </FormField>
            <Button type="submit">Save</Button>
          </Form>
        </Preview>
      );
}
