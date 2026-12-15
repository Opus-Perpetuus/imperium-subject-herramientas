# Logo de la app (Coronium)

Generado desde los glifos Coronium del monorepo
(`codice-progressio/imperium-SIC-ayuntamiento-zapotlanejo`, rama `dev-yael`,
`modular/kit/src/icons/coronium-logo-glyphs.json`). No se redibuja aquí.

- `coronium-logo.source.json`: copia exacta de los dos glifos de esta app y el commit de origen.
- `<slug>-logo.svg` (sin contenedor) y `<slug>-logo-contenedor.svg`.
- `png/`: 32, 64, 192 y 512 px de cada variante (rsvg-convert).
- `src/logo/coronium-logo.ts`: ícono del manifiesto (`icon.paths`), usado en `src/subject.ts`.

Regenerar:

```bash
bun run logo:coronium --sync ../imperium-SIC-ayuntamiento-zapotlanejo/modular/kit/src/icons/coronium-logo-glyphs.json --commit <sha>
bun run logo:coronium          # regenera SVG, PNG y el módulo
bun run manifest:emit          # manifest.json con el ícono nuevo
bun run logo:coronium --check  # verifica que todo esté al día
```

Los tokens de tema se fijan en los archivos estáticos (#7d9cf8 → #68b0ea → #54c4db);
dentro de Imperium el logo se pinta con `<coronium-logo app="<slug>">` y los tokens del tema.
