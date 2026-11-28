'use client';

import { Button, DropdownMenu, Icon, type MenuItem } from '@forgekc/react';
import { frameworkLabels, frameworkStatus, frameworks } from '@/lib/frameworks';
import { useFramework } from '@/lib/use-framework';
import type { Locale } from '@/lib/locale-utils';
import { useSiteChrome } from '@/lib/site-chrome-context';

/** Version control: one honest entry, `latest`, and a disabled line saying there is no stable release. */
export function VersionControl({ locale }: { locale: Locale }) {
  const t = useSiteChrome().t.controls;
  const items: MenuItem[] = [
    { id: 'latest', type: 'radio', checked: true, label: t.versionLatest },
    { id: 'sep', type: 'separator' },
    { id: 'none', label: t.versionNone, disabled: true }
  ];
  return (
    <DropdownMenu
      items={items}
      label={t.version}
      trigger={
        <Button variant="ghost" size="sm" aria-label={`${t.version}: latest`} iconEnd={<Icon name="chevron-down" size="sm" />}>
          latest
        </Button>
      }
    />
  );
}

/** System control: React, Angular, Blazor, each with its real state. Choosing changes the URL (`?fw=`), never the code. */
export function SystemControl({ locale }: { locale: Locale }) {
  const t = useSiteChrome().t.controls;
  const [framework, choose] = useFramework();
  const items: MenuItem[] = frameworks.map((id) => ({
    id,
    type: 'radio',
    checked: framework === id,
    label: `${frameworkLabels[id]} · ${frameworkStatus[id] === 'stable' ? t.stable : t.building}`,
    onChange: () => choose(id)
  }));
  return (
    <DropdownMenu
      items={items}
      label={t.system}
      trigger={
        <Button variant="ghost" size="sm" aria-label={`${t.system}: ${frameworkLabels[framework]}`} iconEnd={<Icon name="chevron-down" size="sm" />}>
          {frameworkLabels[framework]}
        </Button>
      }
    />
  );
}

/** Notice shown when a framework that is not published yet is selected. */
export function FrameworkNotice({ locale, statusHref }: { locale: Locale; statusHref: string }) {
  const t = useSiteChrome().t.controls;
  const [framework] = useFramework();
  if (frameworkStatus[framework] === 'stable') return null;
  return (
    <p className="site-framework-notice" role="status">
      {framework === 'angular' ? t.noticeAngular : t.noticeBlazor}{' '}
      <a href={statusHref}>{t.noticeLink}</a>
    </p>
  );
}
