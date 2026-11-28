import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="demo-center">
      <p className="demo-code">404</p>
      <h1>Page not found</h1>
      <p>The page you opened does not exist in this workspace.</p>
      <p>
        <Link href="/">Go home</Link> · <Link href="/workspace">Open the workspace</Link>
      </p>
    </section>
  );
}
