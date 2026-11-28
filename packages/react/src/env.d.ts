/** Minimal environment for dev detection (bundlers define process.env.NODE_ENV). */
declare const process: {
  env: { NODE_ENV?: 'development' | 'production' | 'test' };
  cwd(): string;
};
