import type { Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import {
	AIRTABLE_BASE_ID,
	AIRTABLE_TABLE_ID,
	pilotLists,
	type PilotListDefinition,
} from '../lists/authorized-pilots';

const FIELDS = {
	name: 'Public Name',
	phone: 'Public Phone',
	email: 'Public Email',
	website: 'Public Website',
} as const;

export const pilotSchema = z.object({
	list: z.enum(pilotLists.map((l) => l.id) as [string, ...string[]]),
	name: z.string().min(1),
	phone: z.string().optional(),
	email: z.email().optional(),
	website: z.url().optional(),
});

const airtableResponse = z.object({
	records: z.array(z.object({ id: z.string(), fields: z.record(z.string(), z.unknown()) })),
	offset: z.string().optional(),
});

/** Tolerant normalizers for the optional public fields. Each returns undefined when the value is unusable. */
const cleanPhone = (raw: string) => {
	const value = raw.replace(/^tel:/i, '').replace(/\s+/g, ' ').trim();
	return /\d/.test(value) ? value : undefined;
};

const cleanEmail = (raw: string) => {
	const value = raw.replace(/^mailto:/i, '').replace(/[\s<>]/g, '').toLowerCase();
	return z.email().safeParse(value).success ? value : undefined;
};

/** Accepts bare domains ("www.Example.com"), protocol-relative URLs and missing "https://"; lowercases scheme and host. */
const cleanWebsite = (raw: string) => {
	const value = raw.replace(/[\s<>]/g, '');
	const withScheme = value.startsWith('//')
		? `https:${value}`
		: /^[a-z][a-z\d+.-]*:\/\//i.test(value)
			? value
			: `https://${value}`;
	try {
		const url = new URL(withScheme);
		if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) return undefined;
		return url.href; // URL already lowercases scheme and host
	} catch {
		return undefined;
	}
};

/** Airtable formula string literal. */
const str = (value: string) => JSON.stringify(value);

/**
 * True when a multiple-select or rollup field contains `value` as a whole item.
 * In formulas Airtable may expose such fields as a single "A, B, C" string rather than an array,
 * so both ", " and the ARRAYJOIN separator are normalized to "|" before matching.
 */
const contains = (field: string, value: string) =>
	`FIND(${str(`|${value}|`)}, "|" & SUBSTITUTE(ARRAYJOIN({${field}}, "|"), ", ", "|") & "|")`;

function formulaFor(list: PilotListDefinition): string {
	const conditions = [contains('Ratings', list.rating), '{Public}'];
	if (list.clubMember) conditions.push('{Club Member}');
	if (list.membershipTypes?.length) {
		conditions.push(`OR(${list.membershipTypes.map((t) => contains('Membership Type', t)).join(', ')})`);
	}
	if (list.paid) conditions.push(`{Membership Status} = ${str('Pagado')}`);
	return `AND(${conditions.join(', ')})`;
}

async function fetchList(token: string, list: PilotListDefinition) {
	const records: z.infer<typeof airtableResponse>['records'] = [];
	let offset: string | undefined;
	do {
		const params = new URLSearchParams({ filterByFormula: formulaFor(list) });
		for (const field of Object.values(FIELDS)) params.append('fields[]', field);
		if (offset) params.set('offset', offset);

		const res = await fetch(`https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_ID}?${params}`, {
			headers: { Authorization: `Bearer ${token}` },
		});
		if (!res.ok) throw new Error(`Airtable ${res.status} for list "${list.id}": ${await res.text()}`);

		const page = airtableResponse.parse(await res.json());
		records.push(...page.records);
		offset = page.offset;
	} while (offset);
	return records;
}

/** Loads the Authorized Pilots lists from Airtable. Only matching, public records are fetched. */
export function airtablePilotsLoader(): Loader {
	return {
		name: 'airtable-pilots',
		load: async ({ store, logger, parseData }) => {
			const token = process.env.AIRTABLE_TOKEN ?? import.meta.env.AIRTABLE_TOKEN;
			if (!token) {
				const message = 'AIRTABLE_TOKEN is not set; the Authorized Pilots lists will be empty.';
				if (process.env.CI) throw new Error(message);
				logger.warn(message);
				store.clear();
				return;
			}

			const results = await Promise.all(pilotLists.map(async (list) => ({ list, records: await fetchList(token, list) })));

			store.clear();
			for (const { list, records } of results) {
				for (const record of records) {
					const id = `${list.id}/${record.id}`;
					const f = record.fields;
					const text = (field: string) => (typeof f[field] === 'string' ? f[field].trim() : '');
					if (!text(FIELDS.name)) {
						logger.warn(`${list.id}: skipping Public record ${record.id} with no "${FIELDS.name}"`);
						continue;
					}
					/** Optional field: empty stays undefined; unusable values are dropped with a warning instead of failing the build. */
					const optional = (field: string, raw: string, clean: (raw: string) => string | undefined) => {
						if (!raw) return undefined;
						const value = clean(raw);
						if (value) return value;
						logger.warn(`${list.id}: ignoring invalid "${field}" on record ${record.id}: ${JSON.stringify(raw)}`);
						return undefined;
					};
					const data = await parseData({
						id,
						data: {
							list: list.id,
							name: text(FIELDS.name).replace(/\s+/g, ' '),
							phone: optional(FIELDS.phone, text(FIELDS.phone), cleanPhone),
							email: optional(FIELDS.email, text(FIELDS.email), cleanEmail),
							website: optional(FIELDS.website, text(FIELDS.website), cleanWebsite),
						},
					});
					store.set({ id, data });
				}
				logger.info(`${list.id}: ${store.values().filter((e) => e.data.list === list.id).length}`);
			}
		},
	};
}
