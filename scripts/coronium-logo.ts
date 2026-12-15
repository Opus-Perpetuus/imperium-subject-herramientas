#!/usr/bin/env bun
/**
 * Logo Coronium de la app (#500). Generado, nunca redibujado.
 *
 * Fuente única: los glifos de `modular/kit/src/icons/coronium-logo-glyphs.json`
 * del monorepo codice-progressio/imperium-SIC-ayuntamiento-zapotlanejo (rama
 * dev-yael). Una copia exacta de los dos glifos de esta app (con y sin
 * contenedor) vive en `assets/logo/coronium-logo.source.json`.
 *
 * Envoltura igual que `coronium_logo_svg()` del kit (viewBox 64, degradado de
 * 3 paradas, fill-rule evenodd); en archivos estáticos los tokens de tema se
 * fijan a los valores por omisión (#7d9cf8 → #68b0ea → #54c4db), igual que
 * subject-logo-geometry.mjs.
 *
 *   bun run logo:coronium                         # regenera todo desde source.json
 *   bun run logo:coronium --check                 # falla si algo está desactualizado
 *   bun run logo:coronium --sync <glyphs.json> [--commit <sha>]
 *                                                 # refresca source.json desde el monorepo
 *
 * Salidas: assets/logo/<slug>-logo{,-contenedor}.svg,
 * assets/logo/png/<slug>-logo{,-contenedor}-{32,64,192,512}.png (rsvg-convert)
 * y src/logo/coronium-logo.ts (ícono del manifiesto: icon.paths).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dir, '..');
const SOURCE = join(ROOT, 'assets/logo/coronium-logo.source.json');
const PNG_SIZES = [32, 64, 192, 512];
const STOPS = ['#7d9cf8', '#68b0ea', '#54c4db'];

type Variant = 'con_contenedor' | 'sin_contenedor';
interface Source {
	slug: string;
	label: string;
	origen: { repo: string; rama: string; archivo: string; commit: string };
	con_contenedor: string;
	sin_contenedor: string;
}

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(n);
const opt = (n: string) => {
	const i = args.indexOf(n);
	return i >= 0 ? args[i + 1] : undefined;
};

function technical_slug(): string {
	const m = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8'));
	return String(m.technicalId ?? '').replace(/^subject-/, '');
}

if (flag('--sync')) {
	const file = opt('--sync');
	if (!file) throw new Error('--sync <ruta a coronium-logo-glyphs.json>');
	const glyphs = JSON.parse(readFileSync(file, 'utf8')) as Record<Variant, Record<string, string>>;
	const slug = opt('--slug') ?? technical_slug();
	const con = glyphs.con_contenedor?.[slug];
	const sin = glyphs.sin_contenedor?.[slug];
	if (!con || !sin) throw new Error(`sin glifo Coronium para «${slug}» en ${file}`);
	const prev: Partial<Source> = existsSync(SOURCE) ? JSON.parse(readFileSync(SOURCE, 'utf8')) : {};
	const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8'));
	const src: Source = {
		slug,
		label: prev.label ?? String(manifest.name ?? slug),
		origen: {
			repo: 'codice-progressio/imperium-SIC-ayuntamiento-zapotlanejo',
			rama: 'dev-yael',
			archivo: 'modular/kit/src/icons/coronium-logo-glyphs.json',
			commit: opt('--commit') ?? prev.origen?.commit ?? 'desconocido',
		},
		con_contenedor: con,
		sin_contenedor: sin,
	};
	mkdirSync(dirname(SOURCE), { recursive: true });
	writeFileSync(SOURCE, JSON.stringify(src, null, '\t') + '\n');
	console.log(`source.json ← ${slug} (${src.origen.commit})`);
}

const src = JSON.parse(readFileSync(SOURCE, 'utf8')) as Source;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function svg(variant: Variant): string {
	const id = `coronium-logo-grad-${src.slug}`;
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${esc(src.label)}" data-app="${esc(src.slug)}" data-variant="${variant.replace('_', '-')}">` +
		`<title>${esc(src.label)}</title>` +
		`<defs><linearGradient id="${id}" x1="32" y1="4" x2="32" y2="60" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${STOPS[0]}"/><stop offset="0.45" stop-color="${STOPS[1]}"/><stop offset="1" stop-color="${STOPS[2]}"/></linearGradient></defs>` +
		`<g fill="url(#${id})" fill-rule="evenodd">${src[variant]}</g></svg>\n`
	);
}

function paths(glyph: string): string[] {
	const out = [...glyph.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map((m) => m[1]);
	if (out.length === 0 || /<(?!path\b|\/)/.test(glyph.replace(/<path\b[^>]*\/>/g, ''))) {
		throw new Error(`glifo ${src.slug}: solo se admiten <path d>`);
	}
	return out;
}

function module_ts(): string {
	const icon = { label: src.label, paths: paths(src.sin_contenedor).map((d) => ({ d, paint: 'fill' as const })) };
	return (
		`// GENERADO por scripts/coronium-logo.ts (#500) — no editar a mano.\n` +
		`// Fuente: ${src.origen.repo}@${src.origen.commit} ${src.origen.archivo} («${src.slug}», sin contenedor).\n` +
		`export const CORONIUM_LOGO_SLUG = ${JSON.stringify(src.slug)};\n\n` +
		`export const CORONIUM_LOGO_ICON: { label: string; paths: Array<{ d: string; paint: 'fill' }> } = ${JSON.stringify(icon, null, '\t')};\n`
	);
}

const outputs: Array<[string, string]> = [
	[`assets/logo/${src.slug}-logo.svg`, svg('sin_contenedor')],
	[`assets/logo/${src.slug}-logo-contenedor.svg`, svg('con_contenedor')],
	['src/logo/coronium-logo.ts', module_ts()],
];

const stale: string[] = [];
for (const [rel, body] of outputs) {
	const abs = join(ROOT, rel);
	const cur = existsSync(abs) ? readFileSync(abs, 'utf8') : null;
	if (cur === body) continue;
	if (flag('--check')) stale.push(rel);
	else {
		mkdirSync(dirname(abs), { recursive: true });
		writeFileSync(abs, body);
		console.log(`escrito ${rel}`);
	}
}

for (const suffix of ['', '-contenedor']) {
	for (const size of PNG_SIZES) {
		const rel = `assets/logo/png/${src.slug}-logo${suffix}-${size}.png`;
		const abs = join(ROOT, rel);
		const svg_abs = join(ROOT, `assets/logo/${src.slug}-logo${suffix}.svg`);
		if (flag('--check')) {
			if (!existsSync(abs)) stale.push(rel);
			continue;
		}
		mkdirSync(dirname(abs), { recursive: true });
		const r = spawnSync('rsvg-convert', ['-w', String(size), '-h', String(size), '-o', abs, svg_abs]);
		if (r.status !== 0) throw new Error(`rsvg-convert falló para ${rel}: ${r.stderr}`);
	}
}

if (flag('--check')) {
	if (stale.length) {
		console.error(`logo Coronium desactualizado: ${stale.join(', ')} — corre: bun run logo:coronium`);
		process.exit(1);
	}
	console.log(`logo Coronium al día (${src.slug} @ ${src.origen.commit})`);
}
