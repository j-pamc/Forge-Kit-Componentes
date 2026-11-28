'use client';

import Link from 'next/link';
import { Alert, Badge, Button, Heading, Progress, Text } from '@forgekc/react';
import { Counter } from './counter';
import { FormDemo } from './form-demo';

export default function HomePage() {
  return (
    <section className="demo-home">
      <div className="demo-row">
        <Badge variant="success">Workspace</Badge>
        <Badge variant="info">Sprint 24</Badge>
      </div>
      <Heading level={1} size="lg">
        Plan, track and ship with Apollo
      </Heading>
      <Text size="lg" color="muted">
        A focused workspace for the team: tasks, reviews, settings and the notifications that keep
        everyone aligned.
      </Text>

      <div className="demo-row">
        <Button asChild>
          <Link href="/login">Sign in</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/workspace">Open the workspace</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/showcase">Browse the component library</Link>
        </Button>
      </div>

      <Alert
        variant="info"
        title="Everything in one place"
        description="Your tasks, your team and your settings share one shell."
      />
      <Progress value={68} showValue label="Sprint progress" />

      <div className="demo-grid">
        <div className="demo-card">
          <Text as="span">
            <strong>Tasks</strong>
          </Text>
          <Text size="sm" color="muted">
            Create, filter and update the work in the task list.
          </Text>
          <Button asChild size="sm" variant="secondary">
            <Link href="/workspace/tasks">Open tasks</Link>
          </Button>
        </div>
        <div className="demo-card">
          <Text as="span">
            <strong>Team</strong>
          </Text>
          <Text size="sm" color="muted">
            See who is online and what each person is working on.
          </Text>
          <Button asChild size="sm" variant="secondary">
            <Link href="/workspace/team">Meet the team</Link>
          </Button>
        </div>
        <div className="demo-card">
          <Text as="span">
            <strong>Settings</strong>
          </Text>
          <Text size="sm" color="muted">
            Adjust notifications, density and the weekly digest.
          </Text>
          <Button asChild size="sm" variant="secondary">
            <Link href="/workspace/settings">Open settings</Link>
          </Button>
        </div>
      </div>

      <section>
        <Heading level={2} size="sm">
          Account preferences
        </Heading>
        <FormDemo />
      </section>

      <section>
        <Heading level={2} size="sm">
          Saved views
        </Heading>
        <Counter />
      </section>
    </section>
  );
}
