// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import { UNDER_CONSTRUCTION } from './src/consts.ts';
import rehypeImageGallery from './src/plugins/rehype-image-gallery.mjs';
import remarkVideo from './src/plugins/remark-video.mjs';
import { blogMediaIntegration, blogMediaPlugin } from './src/plugins/vite-blog-media.mjs';

// https://astro.build/config
export default defineConfig({
	site: 'https://callmelucian.github.io',
	integrations: [mdx(), sitemap({ filter: () => !UNDER_CONSTRUCTION }), blogMediaIntegration()],
	markdown: {
		remarkPlugins: [remarkMath, remarkVideo],
		rehypePlugins: [rehypeKatex, rehypeImageGallery],
	},
	vite: {
		plugins: [blogMediaPlugin()],
	},
	fonts: [
		{
			provider: fontProviders.local(),
			name: 'Atkinson',
			cssVariable: '--font-atkinson',
			fallbacks: ['sans-serif'],
			options: {
				variants: [
					{
						src: ['./src/assets/fonts/atkinson-regular.woff'],
						weight: 400,
						style: 'normal',
						display: 'swap',
					},
					{
						src: ['./src/assets/fonts/atkinson-bold.woff'],
						weight: 700,
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
	],
});
