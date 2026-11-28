import type { Metadata } from 'next';
import { ErrorScreen } from './error-screen';

export const metadata: Metadata = {
  title: 'ForgeKC — error',
  description: 'Something went wrong. Reload the page or return to the workspace.'
};

export default function ErrorPage() {
  return <ErrorScreen />;
}
