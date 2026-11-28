'use client';

import { useState } from 'react';
import { Checkbox, FormField, Input, RadioGroup, Switch } from '@forgekc/react';

export function FormDemo() {
  const [plan, setPlan] = useState('basic');
  const [terms, setTerms] = useState(false);
  const [alerts, setAlerts] = useState(true);

  return (
    <div className="demo-card">
      <RadioGroup
        label="Plan"
        value={plan}
        onChange={setPlan}
        options={[
          { value: 'basic', label: 'Basic' },
          { value: 'pro', label: 'Pro' },
          { value: 'team', label: 'Team', disabled: true }
        ]}
      />
      <Checkbox label="I accept the terms" checked={terms} onChange={setTerms} />
      <Switch
        label="Notifications"
        checked={alerts}
        onChange={setAlerts}
        onLabel="On"
        offLabel="Off"
      />
      <FormField label="Email" hint="name@example.pt">
        <Input />
      </FormField>
    </div>
  );
}
