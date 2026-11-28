import type { Metadata } from 'next';
import { Workspace } from './workspace';

export const metadata: Metadata = {
  title: 'ForgeKC — workspace overview',
  description: 'Plan, track and ship the Apollo release from one workspace.'
};

export default function WorkspacePage() {
  return <Workspace section="overview" />;
}
