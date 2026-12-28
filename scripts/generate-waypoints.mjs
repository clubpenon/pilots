// Regenerates every waypoints format from waypoints.gpx, dated today.
//
//   node scripts/generate-waypoints.mjs [--from <file.gpx>] [--date YYYY-MM-DD] [--out <dir>]
//
// Input:   resources/downloads/waypoints/waypoints.gpx (or --from). It is the only file edited by hand (Viking,
//          a text editor…) and it is never published. Per waypoint: name = short code, cmt = short text (what an
//          instrument shows), desc = long description (for people), ele, lat, lon.
//          Texts go out like this: formats with a single text field (CompeGPS, GEO, UTM) get the short text (cmt, or desc
//          when there is no cmt); the GPX keeps both; the KML gets the long text; the CUP has Name = short text,
//          Description = long description. See resources/downloads/waypoints/README.md.
// Output:  waypoints_<date>.<ext> in the same folder, replacing the previous dated set:
//            GPSBabel (the installed `gpsbabel`)  → gpx, GoogleEarth.kml, cup
//            this script (formats GPSBabel cannot write: it dropped CompeGPS in 2021 and never had GpsDump GEO / UTM)
//                                                  → CompeGPS.wpt, wpt (same content), FS.wpt (GpsDump GEO), utm
//          The links and the "current version" line in the Downloads pages (EN + ES) are updated too.
// --out    writes the set to <dir> instead and touches nothing else.
//
// The script-written formats reproduce, byte for byte, the files previously published.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const ROOT = resolve(import.meta.dirname, '..');
const CUP_STYLE = join(ROOT, 'scripts', 'gpsbabel', 'cup.style');
const WAYPOINTS_DIR = join(ROOT, 'resources', 'downloads', 'waypoints');
const PAGES = ['en', 'es'].map((lang) => join(ROOT, 'src', 'content', 'docs', lang, 'resources', 'downloads.md'));
const DATED_FILE = /^waypoints_(\d{4}-\d{2}-\d{2})\.(.+)$/;

// ---------------------------------------------------------------------------------------------------------------------
// Reading the GPX

const xmlEncode = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const xmlDecode = (text) =>
	text
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&apos;/g, "'")
		.replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
		.replace(/&amp;/g, '&');
function parseGpx(xml) {
	const waypoints = [];
	for (const [, attrs, body] of xml.matchAll(/<wpt\s+([^>]*)>([\s\S]*?)<\/wpt>/g)) {
		const attr = (name) => new RegExp(`\\b${name}="([^"]*)"`).exec(attrs)?.[1];
		const tag = (name) => {
			const match = new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(body);
			return match ? xmlDecode(match[1].trim()) : undefined;
		};
		const name = tag('name');
		const lat = Number(attr('lat'));
		const lon = Number(attr('lon'));
		const ele = Number(tag('ele') ?? 0);
		if (!name || !Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(ele)) {
			throw new Error(`Invalid waypoint in the GPX (needs name, lat, lon, ele): ${body.trim().slice(0, 120)}`);
		}
		// The short text: what the single-text-field formats carry.
		const comment = tag('cmt') ?? tag('desc') ?? name;
		// The device formats are comma/quote-delimited Latin-1 text: reject what would corrupt them.
		if (/[,"\r\n]/.test(name)) {
			throw new Error(`Waypoint "${name}": names cannot contain commas, double quotes or line breaks.`);
		}
		if (/[,"\r\n]/.test(comment)) {
			throw new Error(`Waypoint "${name}": the short text (cmt) cannot contain commas, double quotes or line breaks: ${comment}`);
		}
		if (/[^\u0000-\u00FF]/.test(name + comment)) {
			throw new Error(`Waypoint "${name}": only Latin-1 characters are supported (no emoji or non-Western letters).`);
		}
		// The long description (GPX, KML, CUP). Same rule: the CUP is comma-separated and GPSBabel would silently drop
		// commas and double quotes there, so refuse them everywhere rather than let the formats diverge.
		const long = tag('desc') ?? comment;
		if (/[,"\r\n]/.test(long)) {
			throw new Error(`Waypoint "${name}": the long description (desc) cannot contain commas, double quotes or line breaks: ${long}`);
		}
		waypoints.push({ name, comment, long, lat, lon, ele });
	}
	if (waypoints.length === 0) throw new Error('The GPX has no waypoints.');
	const names = waypoints.map((w) => w.name);
	const duplicate = names.find((n, i) => names.indexOf(n) !== i);
	if (duplicate) throw new Error(`Duplicate waypoint name in the GPX: ${duplicate}`);
	return waypoints;
}

// ---------------------------------------------------------------------------------------------------------------------
// Coordinate helpers

const hemi = (value, positive, negative) => (value < 0 ? negative : positive);
const pad = (n, width = 2) => String(n).padStart(width, '0');

/** Splits |degrees| into whole degrees and the rest scaled by `unit` (60 = minutes, 3600 = seconds) rounded to `decimals`. */
function split(value, unit, decimals) {
	const factor = 10 ** decimals;
	const total = Math.round(Math.abs(value) * unit * factor); // in units of 1/factor of the last unit
	const perDegree = unit * factor;
	return { degrees: Math.floor(total / perDegree), rest: total % perDegree };
}

/** "19 02 33.60" style: degrees minutes seconds with 2 decimals (degrees not padded). */
function dms(value) {
	const { degrees, rest } = split(value, 3600, 2);
	const seconds = rest % 6000;
	const minutes = Math.floor(rest / 6000);
	return `${degrees} ${pad(minutes)} ${pad(Math.floor(seconds / 100))}.${pad(seconds % 100)}`;
}

/** WGS84 → UTM (Krüger series, accurate to well under a millimetre), truncated to whole metres like the original files. Ignores the Norway/Svalbard zone exceptions. */
function utm(lat, lon) {
	const a = 6378137;
	const f = 1 / 298.257223563;
	const k0 = 0.9996;
	const n = f / (2 - f);
	const A = (a / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64);
	const alpha = [
		n / 2 - (2 / 3) * n ** 2 + (5 / 16) * n ** 3,
		(13 / 48) * n ** 2 - (3 / 5) * n ** 3,
		(61 / 240) * n ** 3,
	];
	const zone = Math.floor((lon + 180) / 6) + 1;
	const lambda = ((lon - ((zone - 1) * 6 - 180 + 3)) * Math.PI) / 180;
	const phi = (lat * Math.PI) / 180;
	const e = Math.sqrt(f * (2 - f));
	const t = Math.sinh(Math.atanh(Math.sin(phi)) - e * Math.atanh(e * Math.sin(phi)));
	const xi = Math.atan2(t, Math.cos(lambda));
	const eta = Math.atanh(Math.sin(lambda) / Math.sqrt(1 + t * t));
	let easting = eta;
	let northing = xi;
	alpha.forEach((coefficient, index) => {
		const j = index + 1;
		easting += coefficient * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
		northing += coefficient * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
	});
	const band = 'CDEFGHJKLMNPQRSTUVWX'[Math.min(19, Math.max(0, Math.floor((lat + 80) / 8)))];
	return {
		zone: `${zone}${band}`,
		easting: Math.floor(500000 + k0 * A * easting),
		northing: Math.floor(k0 * A * northing + (lat < 0 ? 10000000 : 0)),
	};
}

// ---------------------------------------------------------------------------------------------------------------------
// Writers: each returns the file content (string, or Buffer when not UTF-8)

/** CompeGPS .wpt: ISO-8859-1, "º" (0xBA) after the coordinates, dummy date. */
function writeCompeGps(waypoints) {
	const lines = waypoints.map(
		(w) =>
			`W  ${w.name} A ${Math.abs(w.lat).toFixed(10)}º${hemi(w.lat, 'N', 'S')} ${Math.abs(w.lon).toFixed(10)}º${hemi(w.lon, 'E', 'W')} 27-MAR-62 00:00:00 ${w.ele.toFixed(6)} ${w.comment}`,
	);
	return Buffer.from(['G  WGS 84', 'U  1', ...lines].join('\n') + '\n', 'latin1');
}

function writeFs(waypoints) {
	const lines = waypoints.map((w) => {
		const lat = `${hemi(w.lat, 'N', 'S')} ${dms(w.lat)}`;
		const lon = `${hemi(w.lon, 'E', 'W')} ${dms(w.lon)}`;
		return `${w.name.padEnd(10)}${lat}    ${lon.padEnd(14)}   ${String(Math.round(w.ele)).padEnd(4)}  ${w.comment}`;
	});
	return ['$FormatGEO', ...lines].join('\n');
}

function writeUtm(waypoints) {
	const lines = waypoints.map((w) => {
		const { zone, easting, northing } = utm(w.lat, w.lon);
		return `${w.name.padEnd(10)}${zone.padEnd(6)}${pad(easting, 7)}   ${pad(northing, 7)}   ${String(Math.round(w.ele)).padEnd(4)}  ${w.comment}`;
	});
	return ['$FormatUTM', ...lines].join('\n');
}

/** Formats written by this script: extension → content. The plain .wpt has the same content as .CompeGPS.wpt. */
function scriptFormats(waypoints) {
	const compeGps = writeCompeGps(waypoints);
	return {
		'CompeGPS.wpt': compeGps,
		wpt: compeGps,
		'FS.wpt': writeFs(waypoints),
		utm: writeUtm(waypoints),
	};
}

/**
 * Formats written by GPSBabel: extension → `-o` argument and which GPX it converts from:
 *   source: the real file (the GPX keeps both texts as they are);
 *   short:  desc = cmt = the short text (single-text-field formats: GPSBabel writes one of the two into that field);
 *   long:   desc = cmt = the long description (KML: it is shown to the user, so give it the fuller text);
 *   cup:    cmt = the short text, desc = the long description (the CUP has Name and Description columns).
 */
const GPSBABEL_FORMATS = {
	gpx: { format: 'gpx', input: 'source' },
	'GoogleEarth.kml': { format: 'kml', input: 'long' },
	cup: { format: `xcsv,style=${CUP_STYLE}`, input: 'cup' },
};

/** A minimal GPX for GPSBabel in which cmt is the short text and desc is the short or the long one. */
function normalizedGpx(waypoints, { cmt = (w) => w.comment, desc = (w) => w.comment } = {}) {
	const wpts = waypoints
		.map(
			(w) => `<wpt lat="${w.lat}" lon="${w.lon}">
  <ele>${w.ele}</ele>
  <name>${xmlEncode(w.name)}</name>
  <cmt>${xmlEncode(cmt(w))}</cmt>
  <desc>${xmlEncode(desc(w))}</desc>
</wpt>
`,
		)
		.join('');
	return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.0" creator="Club Penon" xmlns="http://www.topografix.com/GPX/1/0">\n${wpts}</gpx>\n`;
}

function runGpsbabel(source, outputFormat, target) {
	const result = spawnSync('gpsbabel', ['-i', 'gpx', '-f', source, '-o', outputFormat, '-F', target], { encoding: 'utf8' });
	if (result.error) {
		const hint = result.error.code === 'ENOENT' ? ' (is gpsbabel installed?)' : '';
		throw new Error(`gpsbabel failed to start${hint}: ${result.error.message}`);
	}
	if (result.status !== 0) throw new Error(`gpsbabel -o ${outputFormat} exited with ${result.status}:\n${result.stderr || result.stdout}`);
}

// ---------------------------------------------------------------------------------------------------------------------
// Main

const { values } = parseArgs({
	options: {
		from: { type: 'string' },
		date: { type: 'string' },
		out: { type: 'string' },
	},
});

const today = new Date();
const date = values.date ?? `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`--date must be YYYY-MM-DD, got "${date}"`);

const existing = readdirSync(WAYPOINTS_DIR).filter((name) => DATED_FILE.test(name));
const source = values.from ? resolve(values.from) : join(WAYPOINTS_DIR, 'waypoints.gpx');
if (!existsSync(source)) throw new Error(`Source GPX not found: ${source}`);

const waypoints = parseGpx(readFileSync(source, 'utf8'));
const scriptFiles = Object.entries(scriptFormats(waypoints)).map(([extension, content]) => [`waypoints_${date}.${extension}`, content]);
const gpsbabelFiles = Object.keys(GPSBABEL_FORMATS).map((extension) => `waypoints_${date}.${extension}`);
const fresh = new Set([...scriptFiles.map(([name]) => name), ...gpsbabelFiles]);

const outDir = values.out ? resolve(values.out) : WAYPOINTS_DIR;
mkdirSync(outDir, { recursive: true });
const tempDir = mkdtempSync(join(tmpdir(), 'waypoints-'));
try {
	const inputs = { source, short: join(tempDir, 'short.gpx'), long: join(tempDir, 'long.gpx'), cup: join(tempDir, 'cup.gpx') };
	writeFileSync(inputs.short, normalizedGpx(waypoints));
	writeFileSync(inputs.long, normalizedGpx(waypoints, { cmt: (w) => w.long, desc: (w) => w.long }));
	writeFileSync(inputs.cup, normalizedGpx(waypoints, { cmt: (w) => w.comment, desc: (w) => w.long }));
	for (const [extension, { format, input }] of Object.entries(GPSBABEL_FORMATS)) {
		runGpsbabel(inputs[input], format, join(outDir, `waypoints_${date}.${extension}`));
	}
} finally {
	rmSync(tempDir, { recursive: true, force: true });
}
for (const [name, content] of scriptFiles) writeFileSync(join(outDir, name), content);
console.log(`[waypoints] ${waypoints.length} waypoints → ${fresh.size} files in ${outDir.startsWith(ROOT) ? outDir.slice(ROOT.length + 1) : outDir}`);

if (!values.out) {
	// Drop the previous set (whatever its date) now that the new one is written.
	for (const name of existing) if (!fresh.has(name)) rmSync(join(WAYPOINTS_DIR, name));

	// Point the Downloads pages at the new set.
	for (const page of PAGES) {
		if (!existsSync(page)) continue;
		const before = readFileSync(page, 'utf8');
		// Only the Waypoints section: the other sections (e.g. Airspace) have their own versions.
		const start = before.indexOf('## Waypoints');
		if (start === -1) continue;
		const after =
			before.slice(0, start) +
			before
				.slice(start)
				.replace(/waypoints_\d{4}-\d{2}-\d{2}/g, `waypoints_${date}`)
				.replace(/((?:Current version|Versión actual): )\d{4}-\d{2}-\d{2}/g, `$1${date}`);
		if (after !== before) {
			writeFileSync(page, after);
			console.log(`[waypoints] updated ${page.slice(ROOT.length + 1)}`);
		}
	}
}
