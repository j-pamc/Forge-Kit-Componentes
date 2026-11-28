import type { Metadata } from 'next';
import { Login } from './login';

export const metadata: Metadata = {
  title: 'ForgeKC — sign in',
  description: 'Sign in to the Apollo workspace.'
};

export default function LoginPage() {
  return <Login />;
}
