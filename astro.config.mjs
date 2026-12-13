// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { satteri } from '@astrojs/markdown-satteri';
import { externalLinks } from './src/plugins/external-links.mjs';

// https://astro.build/config
export default defineConfig({
	site: 'https://pilots.clubpenon.org',
	redirects: { '/': '/en/' },
	markdown: {
		processor: satteri({ hastPlugins: [externalLinks] }),
	},
	integrations: [
		starlight({
			title: 'Club Peñón',
			defaultLocale: 'en',
			locales: {
				en: { label: 'English', lang: 'en' },
				es: { label: 'Español', lang: 'es' },
			},
			logo: {
				light: './src/assets/el-penon-rectangle-no-margins.png',
				dark: './src/assets/el-penon-rectangle-no-margins-dark.png',
				alt: 'El Peñón — Club de Vuelo Libre',
				replacesTitle: true,
			},
			routeMiddleware: './src/routeData.ts',
			customCss: ['./src/styles/custom.css'],
			sidebar: [
				{ slug: 'index', label: 'Home', translations: { es: 'Inicio' } },
				{
					label: 'Rules',
					translations: { es: 'Reglas' },
					items: [{ autogenerate: { directory: 'rules' } }],
				},
				{
					label: 'Emergencies',
					translations: { es: 'Emergencias' },
					items: [{ autogenerate: { directory: 'emergencies' } }],
				},
				{
					label: 'Lists',
					translations: { es: 'Listas' },
					items: [{ autogenerate: { directory: 'lists' } }],
				},
				{
					label: 'Site info',
					translations: { es: 'Información del sitio' },
					items: [{ autogenerate: { directory: 'site-info' } }],
				},
				{
					label: 'Resources',
					translations: { es: 'Recursos' },
					items: [{ autogenerate: { directory: 'resources' } }],
				},
			],
		}),
	],
});
