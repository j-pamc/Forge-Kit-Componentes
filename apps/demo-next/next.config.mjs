/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Do not generate extra rule files in the repo.
  agentRules: false,
  // SPA by principle: client-side navigation, no document reloads.
  // (App Router transitions are client-side by default; we don't use internal <a> tags.)
};

export default nextConfig;
