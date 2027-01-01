import path from 'node:path';

const VIDEO_EXT_RE = /\.(mp4|webm|ogg|m4v|mov)(?:[?#].*)?$/i;
const EXTERNAL_OR_ROOT_RE = /^(?:https?:|\/\/|\/)/i;
const BLOG_ROOT = path.resolve(process.cwd(), 'src', 'content', 'blog');

function toBlogMediaUrl(rawUrl, filePath) {
	if (EXTERNAL_OR_ROOT_RE.test(rawUrl) || !filePath) {
		return rawUrl;
	}
	let decoded = rawUrl;
	try {
		decoded = decodeURIComponent(rawUrl);
	} catch {
		// Leave rawUrl as-is if percent-decoding fails
	}
	const absolute = path.resolve(path.dirname(filePath), decoded);
	const rel = path.relative(BLOG_ROOT, absolute);
	if (rel.startsWith('..') || path.isAbsolute(rel)) {
		return rawUrl;
	}
	return `/blog-media/${rel.split(path.sep).map(encodeURIComponent).join('/')}`;
}

function walk(node, filePath) {
	if (!node || !Array.isArray(node.children)) return;
	for (let i = 0; i < node.children.length; i++) {
		const child = node.children[i];
		if (child.type === 'image' && typeof child.url === 'string' && VIDEO_EXT_RE.test(child.url)) {
			const caption = typeof child.alt === 'string' ? child.alt.trim() : '';
			node.children[i] = {
				type: 'blogVideo',
				data: {
					hName: 'video',
					hProperties: {
						src: toBlogMediaUrl(child.url, filePath),
						controls: true,
						playsInline: true,
						preload: 'metadata',
						'data-caption': caption,
						...(caption ? { 'aria-label': caption } : {}),
					},
				},
			};
		} else {
			walk(child, filePath);
		}
	}
}

export default function remarkVideo() {
	return (tree, file) => {
		walk(tree, file?.path);
	};
}
