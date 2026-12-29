import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'sujanstore-meta-webhook',
    entrypoint: './src/index.ts',
    compatibilityDate: '2026-12-01',
    observability: {
      enabled: true,
    },
  },
});
