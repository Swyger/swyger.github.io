import { defineConfig, passthroughImageService } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import remarkExternalLinks from './src/lib/remark-externallinks.mjs';
import remarkAnnotations from './src/lib/remark-annotations.mjs';

export default defineConfig({
  site: 'https://swyger.github.io',
  trailingSlash: 'never',
  build: { format: 'file' },
  image: { service: passthroughImageService() },
  devToolbar: { enabled: false },
  markdown: {
    processor: satteri({
      mdastPlugins: [remarkExternalLinks, remarkAnnotations],
      features: { attributes: true, directive: true },
    }),
  }
});
