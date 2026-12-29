import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'sujanstore-meta-webhook',
    entrypoint: './src/index.ts',
    compatibilityDate: '2026-12-01',
    observability: {
      enabled: true,
    },
    env: {
      DB: {
        type: 'd1',
        name: 'sujanstore-social-inbox',
        id: 'cfb0e953-2cd7-416a-8ac0-788b0579fb25',
      },
    },
  },
});
