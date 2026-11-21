// Writes presets/templates.json: every template with its formats, input schema (JSON Schema) and example
// configs. The Tibeb app builds its Create forms from this file.  Run: npm run templates
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {z} from 'zod';
import * as schemas from '../src/schemas';

const script = readFileSync('scripts/render.mjs', 'utf8');
const formats: Record<string, string[]> = {};
for (const m of script.matchAll(/^\t(\w+): \[([^\]]+)\],$/gm)) formats[m[1]] = m[2].split(',').map((s) => s.trim().replace(/'/g, ''));

const examples: Record<string, {file: string; name: string; format: string; alpha: boolean; props: unknown}[]> = {};
for (const f of readdirSync('examples').filter((x) => x.endsWith('.json')).sort()) {
	const cfg = JSON.parse(readFileSync(join('examples', f), 'utf8'));
	(examples[cfg.template] ??= []).push({file: f, name: cfg.name ?? f.replace(/\.json$/, ''), format: cfg.format, alpha: Boolean(cfg.alpha), props: cfg.props});
}

const out = [];
for (const [exportName, schema] of Object.entries(schemas)) {
	const id = exportName.replace(/Schema$/, '').replace(/^./, (c) => c.toUpperCase());
	if (!formats[id] || !(schema instanceof z.ZodType)) continue;
	let inputs: unknown = null;
	try {
		inputs = z.toJSONSchema(schema, {unrepresentable: 'any'});
	} catch (e) {
		console.warn(`${id}: schema not exported (${(e as Error).message})`);
	}
	out.push({id, formats: formats[id], inputs, examples: examples[id] ?? []});
}
writeFileSync('presets/templates.json', JSON.stringify({generated: new Date().toISOString().slice(0, 10), templates: out}, null, 1));
console.log(`presets/templates.json: ${out.length} templates, ${out.reduce((a, t) => a + t.examples.length, 0)} examples`);
