import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://hexguard.net',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  integrations: [sitemap()],
  // Keep every asset a separate same-origin file; never inline scripts or images.
  vite: { build: { assetsInlineLimit: 0 } },
});
