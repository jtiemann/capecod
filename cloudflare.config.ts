import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'capecod-storm-reenactment',
    compatibilityDate: '2026-12-14',
    domains: ['capecod.sweetzees.com'],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      notFoundHandling: 'single-page-application',
    },
  },
});
