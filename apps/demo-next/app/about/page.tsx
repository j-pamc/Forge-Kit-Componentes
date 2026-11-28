import Link from 'next/link';

export default function AboutPage() {
  return (
    <section>
      <h1>About Apollo</h1>
      <p>
        Apollo is the workspace we use to plan, build and ship the design system with one
        consistent look and feel.
      </p>
      <p>
        <Link href="/">Back to the workspace</Link>
      </p>
    </section>
  );
}
