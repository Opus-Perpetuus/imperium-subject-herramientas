// #500 — el logo de la app sale de los glifos Coronium (no redibujado).
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CORONIUM_LOGO_ICON, CORONIUM_LOGO_SLUG } from './coronium-logo.ts';

const ROOT = join(import.meta.dir, '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

describe('logo Coronium (#500)', () => {
	const source = JSON.parse(read('assets/logo/coronium-logo.source.json'));

	test('el ícono del manifiesto son los paths del glifo sin contenedor', () => {
		const ds = [...String(source.sin_contenedor).matchAll(/\bd="([^"]+)"/g)].map((m) => m[1]);
		expect(CORONIUM_LOGO_SLUG).toBe(source.slug);
		expect(CORONIUM_LOGO_ICON.paths.map((p) => p.d)).toEqual(ds);
		expect(ds.length).toBeGreaterThan(0);
	});

	test('manifest.json publica el ícono Coronium', () => {
		const manifest = JSON.parse(read('manifest.json'));
		expect(manifest.icon).toEqual(JSON.parse(JSON.stringify(CORONIUM_LOGO_ICON)));
	});

	test('los SVG llevan el glifo exacto (con y sin contenedor)', () => {
		expect(read(`assets/logo/${source.slug}-logo.svg`)).toContain(source.sin_contenedor);
		expect(read(`assets/logo/${source.slug}-logo-contenedor.svg`)).toContain(source.con_contenedor);
	});
});
