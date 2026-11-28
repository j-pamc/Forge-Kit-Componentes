import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Workspace } from '../workspace';
import { isWorkspaceSection, WORKSPACE_SECTION_LABELS } from '../sections';

type SectionParams = { params: Promise<{ section: string }> };

export async function generateMetadata({ params }: SectionParams): Promise<Metadata> {
  const { section } = await params;
  if (!isWorkspaceSection(section)) return {};
  return { title: `ForgeKC — workspace ${WORKSPACE_SECTION_LABELS[section].toLowerCase()}` };
}

export default async function WorkspaceSectionPage({ params }: SectionParams) {
  const { section } = await params;
  if (!isWorkspaceSection(section)) notFound();
  return <Workspace section={section} />;
}
