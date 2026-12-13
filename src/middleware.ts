import { defineMiddleware } from 'astro:middleware';
import { SITE_TITLE, UNDER_CONSTRUCTION } from './consts';

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>${SITE_TITLE}: coming soon</title>
<style>
	body { margin: 0; min-height: 100vh; display: grid; place-items: center;
		font-family: system-ui, sans-serif; background: #f5f6f8; color: #222939; text-align: center; }
	h1 { font-size: 2rem; margin: 0 0 .5rem; }
	p { color: #60739f; margin: 0; }
</style>
</head>
<body>
	<main>
		<h1>🚧 Blog is still under construction</h1>
		<p>Check back soon.</p>
	</main>
</body>
</html>`;

export const onRequest = defineMiddleware((_context, next) => {
	if (!UNDER_CONSTRUCTION || import.meta.env.DEV) return next();
	return new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
});
