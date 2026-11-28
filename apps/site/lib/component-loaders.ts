import { createElement } from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@forgekc/react';
import type { ComponentType } from 'react';
import { componentNames } from './catalog';
import type { ExampleArgs } from './example-code';

/** A component drawn from a story, so its instance props are plain story args. */
export type ExampleComponent = ComponentType<ExampleArgs>;
export type ComponentLoader = () => Promise<ExampleComponent>;

const asComponent = (value: unknown): ExampleComponent => value as ExampleComponent;

/**
 * @forgekc/react marks its files `sideEffects: false` and ships one ESM file per
 * component in dist/, but its `exports` map only opens the five barrel entries.
 * A namespace import of a barrel therefore freezes every component into every
 * bundle. Each entry below imports exactly one dist file instead, so a
 * component page downloads only the component it documents. The absolute paths
 * are relative to this file; the package's own exports are left untouched.
 *
 * The keys are written once here (a bundler needs literal import specifiers to
 * create a chunk) and `componentLoaders` is generated from the catalog so a new
 * catalog name cannot silently miss an entry: test/component-loaders.test.ts
 * checks both directions.
 */
const definitions: Record<string, ComponentLoader> = {
  Button: () => import('@forgekc/react/components/Button').then((m) => asComponent(m.Button)),
  Checkbox: () => import('@forgekc/react/components/Checkbox').then((m) => asComponent(m.Checkbox)),
  ColorPicker: () => import('@forgekc/react/components/ColorPicker').then((m) => asComponent(m.ColorPicker)),
  DatePicker: () => import('@forgekc/react/components/DatePicker').then((m) => asComponent(m.DatePicker)),
  FileUpload: () => import('@forgekc/react/components/FileUpload').then((m) => asComponent(m.FileUpload)),
  Form: () => import('@forgekc/react/components/Form').then((m) => asComponent(m.Form)),
  FormField: () => import('@forgekc/react/components/FormField').then((m) => asComponent(m.FormField)),
  InplaceEdit: () => import('@forgekc/react/components/InplaceEdit').then((m) => asComponent(m.InplaceEdit)),
  Input: () => import('@forgekc/react/components/Input').then((m) => asComponent(m.Input)),
  NumberInput: () => import('@forgekc/react/components/NumberInput').then((m) => asComponent(m.NumberInput)),
  OTPInput: () => import('@forgekc/react/components/OTPInput').then((m) => asComponent(m.OTPInput)),
  Radio: () => import('@forgekc/react/components/Radio').then((m) => asComponent(m.Radio)),
  Rating: () => import('@forgekc/react/components/Rating').then((m) => asComponent(m.Rating)),
  RichTextEditor: () => import('@forgekc/react/components/RichTextEditor').then((m) => asComponent(m.RichTextEditor)),
  Select: () => import('@forgekc/react/components/Select').then((m) => asComponent(m.Select)),
  Slider: () => import('@forgekc/react/components/Slider').then((m) => asComponent(m.Slider)),
  Switch: () => import('@forgekc/react/components/Switch').then((m) => asComponent(m.Switch)),
  TagsInput: () => import('@forgekc/react/components/TagsInput').then((m) => asComponent(m.TagsInput)),
  ThemeSwitcher: () => import('@forgekc/react/components/ThemeSwitcher').then((m) => asComponent(m.ThemeSwitcher)),
  TimePicker: () => import('@forgekc/react/components/TimePicker').then((m) => asComponent(m.TimePicker)),
  TransferList: () => import('@forgekc/react/components/TransferList').then((m) => asComponent(m.TransferList)),
  Code: () => import('@forgekc/react/components/Code').then((m) => asComponent(m.Code)),
  Heading: () => import('@forgekc/react/components/Heading').then((m) => asComponent(m.Heading)),
  Kbd: () => import('@forgekc/react/components/Kbd').then((m) => asComponent(m.Kbd)),
  Link: () => import('@forgekc/react/components/Link').then((m) => asComponent(m.Link)),
  Text: () => import('@forgekc/react/components/Text').then((m) => asComponent(m.Text)),
  Avatar: () => import('@forgekc/react/components/Avatar').then((m) => asComponent(m.Avatar)),
  Badge: () => import('@forgekc/react/components/Badge').then((m) => asComponent(m.Badge)),
  Card: () => import('@forgekc/react/components/Card').then((m) => asComponent(m.Card)),
  Chip: () => import('@forgekc/react/components/Chip').then((m) => asComponent(m.Chip)),
  Divider: () => import('@forgekc/react/components/Divider').then((m) => asComponent(m.Divider)),
  Image: () => import('@forgekc/react/components/Image').then((m) => asComponent(m.Image)),
  ListGroup: () => import('@forgekc/react/components/ListGroup').then((m) => asComponent(m.ListGroup)),
  Accordion: () => import('@forgekc/react/components/Accordion').then((m) => asComponent(m.Accordion)),
  Carousel: () => import('@forgekc/react/components/Carousel').then((m) => asComponent(m.Carousel)),
  Charts: () => import('@forgekc/react/components/Charts').then((m) => asComponent(m.Charts)),
  Flow: () => import('@forgekc/react/components/Flow').then((m) => asComponent(m.Flow)),
  Hierarchy: () => import('@forgekc/react/components/Hierarchy').then((m) => asComponent(m.Hierarchy)),
  Pipeline: () => import('@forgekc/react/components/Pipeline').then((m) => asComponent(m.Pipeline)),
  Timeline: () => import('@forgekc/react/components/Timeline').then((m) => asComponent(m.Timeline)),
  Alert: () => import('@forgekc/react/components/Alert').then((m) => asComponent(m.Alert)),
  CookieBanner: () => import('@forgekc/react/components/CookieBanner').then((m) => asComponent(m.CookieBanner)),
  EmptyState: () => import('@forgekc/react/components/EmptyState').then((m) => asComponent(m.EmptyState)),
  ErrorBoundary: () => import('@forgekc/react/components/ErrorBoundary').then((m) => asComponent(m.ErrorBoundary)),
  NotificationCenter: () => import('@forgekc/react/components/NotificationCenter').then((m) => asComponent(m.NotificationCenter)),
  Progress: () => import('@forgekc/react/components/Progress').then((m) => asComponent(m.Progress)),
  SessionTimeout: () => import('@forgekc/react/components/SessionTimeout').then((m) => asComponent(m.SessionTimeout)),
  Skeleton: () => import('@forgekc/react/components/Skeleton').then((m) => asComponent(m.Skeleton)),
  // The public Toast page documents ToastProvider; Toast.js has no `Toast` export.
  Toast: () => import('@forgekc/react/components/Toast').then((m) => asComponent(m.ToastProvider)),
  Command: () => import('@forgekc/react/components/Command').then((m) => asComponent(m.Command)),
  Dialog: () => import('@forgekc/react/components/Dialog').then((m) => asComponent(m.Dialog)),
  DropdownMenu: () => import('@forgekc/react/components/DropdownMenu').then((m) => asComponent(m.DropdownMenu)),
  Popover: () => import('@forgekc/react/components/Popover').then((m) => asComponent(m.Popover)),
  ShortcutPanel: () => import('@forgekc/react/components/ShortcutPanel').then((m) => asComponent(m.ShortcutPanel)),
  Breadcrumb: () => import('@forgekc/react/components/Breadcrumb').then((m) => asComponent(m.Breadcrumb)),
  Menubar: () => import('@forgekc/react/components/Menubar').then((m) => asComponent(m.Menubar)),
  Nav: () => import('@forgekc/react/components/Nav').then((m) => asComponent(m.Nav)),
  Navbar: () => import('@forgekc/react/components/Navbar').then((m) => asComponent(m.Navbar)),
  Pagination: () => import('@forgekc/react/components/Pagination').then((m) => asComponent(m.Pagination)),
  Scrollspy: () => import('@forgekc/react/components/Scrollspy').then((m) => asComponent(m.Scrollspy)),
  Sidebar: () => import('@forgekc/react/components/Sidebar').then((m) => asComponent(m.Sidebar)),
  Stepper: () => import('@forgekc/react/components/Stepper').then((m) => asComponent(m.Stepper)),
  Tabs: () => import('@forgekc/react/components/Tabs').then((m) => asComponent(m.Tabs)),
  Toolbar: () => import('@forgekc/react/components/Toolbar').then((m) => asComponent(m.Toolbar)),
  Tree: () => import('@forgekc/react/components/Tree').then((m) => asComponent(m.Tree)),
  AppShell: () => import('@forgekc/react/components/AppShell').then((m) => asComponent(m.AppShell)),
  Grid: () => import('@forgekc/react/components/Grid').then((m) => asComponent(m.Grid)),
  Resizable: () => import('@forgekc/react/components/Resizable').then((m) => asComponent(m.Resizable)),
  ScrollArea: () => import('@forgekc/react/components/ScrollArea').then((m) => asComponent(m.ScrollArea)),
  DataTable: () => import('@forgekc/react/components/DataTable').then((m) => asComponent(m.DataTable)),
  FileExplorer: () => import('@forgekc/react/components/FileExplorer').then((m) => asComponent(m.FileExplorer)),
  FilterBar: () => import('@forgekc/react/components/FilterBar').then((m) => asComponent(m.FilterBar)),
  Gantt: () => import('@forgekc/react/components/Gantt').then((m) => asComponent(m.Gantt)),
  Kanban: () => import('@forgekc/react/components/Kanban').then((m) => asComponent(m.Kanban)),
  Scheduler: () => import('@forgekc/react/components/Scheduler').then((m) => asComponent(m.Scheduler))
};

/** One loader per catalog name, derived from the catalog so the two cannot drift. */
export const componentLoaders: Record<string, ComponentLoader> = Object.fromEntries(
  componentNames.map((name) => [name, definitions[name]])
) as Record<string, ComponentLoader>;

/** A token placeholder; the library skeleton is itself a tiny per-file module. */
function Loading() {
  return createElement(Skeleton, { variant: 'text' });
}

const dynamicComponents = new Map<string, ExampleComponent>();

/**
 * The component behind a catalog name, split into its own chunk. `next/dynamic`
 * keeps server rendering (the SSR HTML still contains the example), while the
 * loading fallback covers the client-side download. The map is module-level so
 * repeated renders reuse one lazy component instead of remounting on each render.
 */
export function useLazyComponent(name: string): ExampleComponent | undefined {
  const cached = dynamicComponents.get(name);
  if (cached) return cached;
  const loader = componentLoaders[name];
  if (!loader) return undefined;
  const Component = dynamic(loader, { loading: Loading }) as ExampleComponent;
  dynamicComponents.set(name, Component);
  return Component;
}
