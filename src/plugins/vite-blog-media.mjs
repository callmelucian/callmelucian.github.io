import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const URL_PREFIX = '/blog-media/';
const BLOG_ROOT = path.resolve(process.cwd(), 'src', 'content', 'blog');
const VIDEO_EXT_RE = /\.(mp4|webm|ogg|m4v|mov)$/i;

const MIME_TYPES = {
	'.mp4': 'video/mp4',
	'.m4v': 'video/mp4',
	'.webm': 'video/webm',
	'.ogg': 'video/ogg',
	'.mov': 'video/quicktime',
};

function serveVideoFile(req, res, next) {
	const urlPath = (req.url || '').split('?')[0];
	if (!urlPath.startsWith(URL_PREFIX)) {
		return next();
	}

	const relEncoded = urlPath.slice(URL_PREFIX.length);
	let relDecoded;
	try {
		relDecoded = relEncoded.split('/').map(decodeURIComponent).join(path.sep);
	} catch {
		res.statusCode = 400;
		res.end('Bad Request');
		return;
	}

	const target = path.resolve(BLOG_ROOT, relDecoded);
	if (!target.startsWith(BLOG_ROOT + path.sep) || !VIDEO_EXT_RE.test(target)) {
		res.statusCode = 404;
		res.end('Not Found');
		return;
	}

	let stat;
	try {
		stat = fs.statSync(target);
		if (!stat.isFile()) throw new Error('Not a file');
	} catch {
		res.statusCode = 404;
		res.end('Not Found');
		return;
	}

	const ext = path.extname(target).toLowerCase();
	const contentType = MIME_TYPES[ext] || 'application/octet-stream';
	const total = stat.size;
	const range = req.headers.range;

	res.setHeader('Content-Type', contentType);
	res.setHeader('Accept-Ranges', 'bytes');

	if (range) {
		const match = /^bytes=(\d*)-(\d*)$/.exec(range);
		if (!match) {
			res.statusCode = 416;
			res.setHeader('Content-Range', `bytes */${total}`);
			res.end();
			return;
		}
		const start = match[1] ? Number.parseInt(match[1], 10) : 0;
		const end = match[2] ? Math.min(Number.parseInt(match[2], 10), total - 1) : total - 1;
		if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
			res.statusCode = 416;
			res.setHeader('Content-Range', `bytes */${total}`);
			res.end();
			return;
		}
		res.statusCode = 206;
		res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
		res.setHeader('Content-Length', String(end - start + 1));
		fs.createReadStream(target, { start, end }).pipe(res);
		return;
	}

	res.statusCode = 200;
	res.setHeader('Content-Length', String(total));
	fs.createReadStream(target).pipe(res);
}

function copyVideosRecursive(srcDir, destBaseDir) {
	if (!fs.existsSync(srcDir)) return;
	for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
		const fullSrc = path.join(srcDir, entry.name);
		if (entry.isDirectory()) {
			copyVideosRecursive(fullSrc, destBaseDir);
		} else if (entry.isFile() && VIDEO_EXT_RE.test(entry.name)) {
			const rel = path.relative(BLOG_ROOT, fullSrc);
			const fullDest = path.join(destBaseDir, rel);
			fs.mkdirSync(path.dirname(fullDest), { recursive: true });
			fs.copyFileSync(fullSrc, fullDest);
		}
	}
}

export function blogMediaPlugin() {
	return {
		name: 'blog-media-dev-server',
		configureServer(server) {
			server.middlewares.use(serveVideoFile);
		},
		configurePreviewServer(server) {
			server.middlewares.use(serveVideoFile);
		},
	};
}

export function blogMediaIntegration() {
	return {
		name: 'blog-media-build-copy',
		hooks: {
			'astro:build:done': async ({ dir }) => {
				const outDir = path.join(fileURLToPath(dir), 'blog-media');
				const publishedDir = path.join(BLOG_ROOT, 'published');
				copyVideosRecursive(publishedDir, outDir);
			},
		},
	};
}
