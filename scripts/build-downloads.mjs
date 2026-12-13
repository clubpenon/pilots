// Builds the files served under /resources/downloads/: PDFs (and the emergency card image) generated from .docx
// sources, and plain files (waypoints, airspace) copied as they are.
//
//   resources/downloads/<kind>/<name>.<lang>.docx  →  public/resources/downloads/<kind>/<name>.<lang>.pdf
//   emergency cards only                           →  public/resources/downloads/<kind>/<name>.<lang>.png
//
// The folders mirror the site menu (Resources → Downloads → one folder per kind of download).
// Plain files carry their version in the file name: <kind>_<YYYY-MM-DD>.<ext>. The output folder is kept in sync
// with the source folder, so a renamed or replaced file never lingers.
// Requires LibreOffice (soffice) and poppler-utils (pdfinfo, pdftoppm).
// With --strict (used by `npm run build`) a missing source file fails the build; otherwise it is only a warning.

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dirname, '..');
const SOURCE_DIR = join(ROOT, 'resources', 'downloads');
const OUTPUT_DIR = join(ROOT, 'public', 'resources', 'downloads');

/** One entry per kind of download: its folder, the documents in it, and whether each also becomes a PNG. */
const KINDS = [
	{ dir: 'waiver-and-registry', names: ['waiver', 'pilot-registry'], image: false },
	{ dir: 'emergency-cards', names: ['emergency-card'], image: true },
];
/** Kinds that are copied as they are (no conversion). */
const PLAIN_KINDS = ['waypoints', 'airspace'];
/** Only files named <kind>_<YYYY-MM-DD>.<ext> are published; anything else in the folder (waypoints.gpx, editor leftovers) is not. */
const publishedFiles = (dir) =>
	readdirSync(join(SOURCE_DIR, dir)).filter((name) => new RegExp(`^${dir}_\\d{4}-\\d{2}-\\d{2}\\..+$`).test(name));
const LANGS = ['en', 'es'];
const IMAGE_DPI = '200';

const strict = process.argv.includes('--strict');
const relative = (path) => path.slice(ROOT.length + 1);

function run(command, args) {
	const result = spawnSync(command, args, { encoding: 'utf8' });
	if (result.error) {
		const hint = result.error.code === 'ENOENT' ? ` (is ${command} installed?)` : '';
		throw new Error(`${command} failed to start${hint}: ${result.error.message}`);
	}
	if (result.status !== 0) {
		throw new Error(`${command} ${args.join(' ')} exited with ${result.status}:\n${result.stderr || result.stdout}`);
	}
	return result.stdout;
}

/** True when `target` is missing or older than `source`. */
function isStale(source, target) {
	return !existsSync(target) || statSync(target).mtimeMs < statSync(source).mtimeMs;
}

const missing = [];
const jobs = [];

for (const { dir, names, image } of KINDS) {
	const sourceDir = join(SOURCE_DIR, dir);
	const outputDir = join(OUTPUT_DIR, dir);
	for (const name of names) {
		for (const lang of LANGS) {
			const base = `${name}.${lang}`;
			const docx = join(sourceDir, `${base}.docx`);
			if (!existsSync(docx)) {
				missing.push(relative(docx));
				continue;
			}
			jobs.push({ docx, outputDir, pdf: join(outputDir, `${base}.pdf`), png: image ? join(outputDir, `${base}.png`) : null });
		}
	}
}

const plainFiles = [];
for (const dir of PLAIN_KINDS) {
	const sourceDir = join(SOURCE_DIR, dir);
	const names = existsSync(sourceDir) ? publishedFiles(dir) : [];
	if (names.length === 0) missing.push(`${relative(sourceDir)}/ (no files)`);
	for (const name of names) plainFiles.push({ source: join(sourceDir, name), target: join(OUTPUT_DIR, dir, name) });
}

if (missing.length > 0) {
	const message = `Missing source files:\n  ${missing.join('\n  ')}`;
	if (strict) {
		console.error(`[downloads] ${message}`);
		process.exit(1);
	}
	console.warn(`[downloads] ${message}\n[downloads] Their download links will be broken.`);
}

// LibreOffice writes into one output folder per call, so convert each kind's stale documents together.
const staleByOutputDir = new Map();
for (const { docx, outputDir, pdf } of jobs) {
	if (!isStale(docx, pdf)) continue;
	staleByOutputDir.set(outputDir, [...(staleByOutputDir.get(outputDir) ?? []), docx]);
}

if (staleByOutputDir.size > 0) {
	// A private LibreOffice profile: without it, conversion silently does nothing while LibreOffice is open elsewhere.
	const profile = mkdtempSync(join(tmpdir(), 'lo-profile-'));
	try {
		for (const [outputDir, docxFiles] of staleByOutputDir) {
			mkdirSync(outputDir, { recursive: true });
			run('soffice', [
				`-env:UserInstallation=${pathToFileURL(profile).href}`,
				'--headless',
				'--convert-to',
				'pdf',
				'--outdir',
				outputDir,
				...docxFiles,
			]);
		}
	} finally {
		rmSync(profile, { recursive: true, force: true });
	}
	for (const { docx, pdf } of jobs) {
		if (![...staleByOutputDir.values()].some((files) => files.includes(docx))) continue;
		if (isStale(docx, pdf)) throw new Error(`soffice did not produce ${pdf}`);
		console.log(`[downloads] ${relative(pdf)}`);
	}
}

for (const { pdf, png } of jobs) {
	if (!png || !isStale(pdf, png)) continue;
	const pages = Number(/^Pages:\s+(\d+)/m.exec(run('pdfinfo', [pdf]))?.[1]);
	if (pages !== 1) {
		throw new Error(`${pdf} has ${pages} pages; the emergency card must be a single page to become one image.`);
	}
	// -singlefile writes <prefix>.png instead of <prefix>-1.png.
	run('pdftoppm', ['-png', '-r', IMAGE_DPI, '-singlefile', pdf, png.replace(/\.png$/, '')]);
	console.log(`[downloads] ${relative(png)}`);
}

for (const dir of PLAIN_KINDS) {
	const sourceDir = join(SOURCE_DIR, dir);
	const outputDir = join(OUTPUT_DIR, dir);
	if (!existsSync(sourceDir)) continue;
	mkdirSync(outputDir, { recursive: true });
	const current = new Set(publishedFiles(dir));
	for (const name of readdirSync(outputDir)) {
		if (!current.has(name)) rmSync(join(outputDir, name), { force: true });
	}
}
for (const { source, target } of plainFiles) {
	if (!isStale(source, target)) continue;
	copyFileSync(source, target);
	console.log(`[downloads] ${relative(target)}`);
}
