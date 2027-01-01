/**
 * Rehype plugin that enhances standalone images and consecutive-image paragraphs:
 * - A <p> containing a single <img> (and optional whitespace) becomes a <figure class="blog-figure">
 *   with an optional italic <figcaption> from the alt text.
 * - A <p> containing 2+ <img> elements with only whitespace or <br> between them becomes
 *   an interactive carousel gallery <figure class="blog-gallery" data-gallery>.
 *
 * Because it runs as a rehype plugin on existing <img> nodes, Astro's built-in image optimization
 * for relative markdown image paths (e.g. ./post-name/photo.jpg) continues to work untouched.
 */
function isWhitespaceText(node) {
	return node.type === 'text' && /^\s*$/.test(node.value);
}

function isMediaElement(node) {
	return node.type === 'element' && (node.tagName === 'img' || node.tagName === 'video');
}

function getCaption(el) {
	if (el.tagName === 'video') {
		return typeof el.properties?.['data-caption'] === 'string'
			? el.properties['data-caption'].trim()
			: '';
	}
	return typeof el.properties?.alt === 'string' ? el.properties.alt.trim() : '';
}

function isBreakElement(node) {
	return node.type === 'element' && node.tagName === 'br';
}

function getParagraphMedia(node) {
	if (node.type !== 'element' || node.tagName !== 'p' || !Array.isArray(node.children)) {
		return null;
	}
	const items = [];
	for (const child of node.children) {
		if (isMediaElement(child)) {
			items.push(child);
		} else if (isWhitespaceText(child) || isBreakElement(child)) {
			continue;
		} else {
			return null;
		}
	}
	return items.length > 0 ? items : null;
}

function makeElement(tagName, properties = {}, children = []) {
	return {
		type: 'element',
		tagName,
		properties,
		children,
	};
}

function makeText(value) {
	return { type: 'text', value };
}

function createArrowSvg(direction) {
	const d = direction === 'prev' ? 'M19 12H5m0 0 6-6m-6 6 6 6' : 'M5 12h14m0 0-6-6m6 6-6 6';
	return makeElement(
		'svg',
		{
			viewBox: '0 0 24 24',
			width: '18',
			height: '18',
			fill: 'none',
			stroke: 'currentColor',
			'stroke-width': '2',
			'stroke-linecap': 'round',
			'stroke-linejoin': 'round',
			'aria-hidden': 'true',
		},
		[makeElement('path', { d })],
	);
}

function transformSingleMedia(item) {
	const caption = getCaption(item);
	const children = [item];
	if (caption) {
		children.push(makeElement('figcaption', { className: ['blog-figure-caption'] }, [makeText(caption)]));
	}
	return makeElement('figure', { className: ['blog-figure'] }, children);
}

function transformGallery(items) {
	const total = items.length;
	const firstCaption = getCaption(items[0]);

	const slides = items.map((item) => {
		const caption = getCaption(item);
		return makeElement(
			'div',
			{
				className: ['blog-gallery-slide'],
				'data-caption': caption,
			},
			[item],
		);
	});

	const track = makeElement('div', { className: ['blog-gallery-track'] }, slides);
	const prevBtn = makeElement(
		'button',
		{
			type: 'button',
			className: ['blog-gallery-btn', 'blog-gallery-prev'],
			'aria-label': 'Previous slide',
		},
		[createArrowSvg('prev')],
	);
	const nextBtn = makeElement(
		'button',
		{
			type: 'button',
			className: ['blog-gallery-btn', 'blog-gallery-next'],
			'aria-label': 'Next slide',
		},
		[createArrowSvg('next')],
	);

	const viewport = makeElement('div', { className: ['blog-gallery-viewport'] }, [
		track,
		prevBtn,
		nextBtn,
	]);

	const footer = makeElement('figcaption', { className: ['blog-gallery-footer'] }, [
		makeElement('span', { className: ['blog-gallery-spacer'], 'aria-hidden': 'true' }),
		makeElement('span', { className: ['blog-gallery-caption'] }, firstCaption ? [makeText(firstCaption)] : []),
		makeElement('span', { className: ['blog-gallery-counter'] }, [makeText(`1/${total}`)]),
	]);

	return makeElement(
		'figure',
		{
			className: ['blog-gallery'],
			'data-gallery': '',
			tabIndex: 0,
			role: 'region',
			'aria-label': `Media gallery (${total} items)`,
		},
		[viewport, footer],
	);
}

function walk(node) {
	if (!node || !Array.isArray(node.children)) return;
	for (let i = 0; i < node.children.length; i++) {
		const child = node.children[i];
		const items = getParagraphMedia(child);
		if (items) {
			node.children[i] = items.length > 1 ? transformGallery(items) : transformSingleMedia(items[0]);
		} else {
			walk(child);
		}
	}
}

export default function rehypeImageGallery() {
	return (tree) => {
		walk(tree);
	};
}
