import type { Metadata } from 'next';
import { Workspace } from './workspace';

export const metadata: Metadata = {
  title: 'ForgeKC — component library',
  description: 'The Apollo workspace built with the ForgeKC component library.'
};

export default function ShowcasePage() {
  return (
    <section>
      <h1>Apollo — project workspace</h1>
      <Workspace />
    </section>
  );
}
