import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['test/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    // 154+ jsdom files run concurrently; heavy component renders (DataTable, Charts, Gantt)
    // exceed the 5 s default under full-suite load but finish in ~1-2 s in isolation.
    // 157 jsdom files run concurrently; capping workers keeps memory bounded when turbo
    // runs every package in parallel, without changing per-file isolation.
    maxWorkers: 4,
    testTimeout: 30_000
  }
});
