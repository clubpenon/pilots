// @ts-check

/** Sätteri hast plugin: open links to other sites (http/https) and to the downloadable files in a new tab. */
export const externalLinks = {
	name: 'external-links',
	element: {
		filter: ['a'],
		visit(node, ctx) {
			const href = node.properties?.href;
			if (typeof href !== 'string') return;
			if (!/^https?:\/\//i.test(href) && !href.startsWith('/resources/downloads/')) return;
			ctx.setProperty(node, 'target', '_blank');
			ctx.setProperty(node, 'rel', ['noopener']);
		},
	},
};
