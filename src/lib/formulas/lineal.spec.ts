import { describe, expect, test } from "bun:test";
import { calcular_valores, valores_resumen, type ContextoCalculo } from "./calculadora.ts";
import type { Registro, TablaSpec } from "./esquema.ts";
import { ambito_de, evaluar, type Ambito, type Resultado, type Valor } from "./motor.ts";

// #510: con `compartido` (una vista) `{k} == {actual:k}` usa índice y `{suma:x}` se calcula una vez.
// Sin `compartido` se recorre todo como siempre: los dos caminos deben dar exactamente lo mismo.

function rng(semilla: number) {
  return () => ((semilla = (semilla * 1103515245 + 12345) >>> 0) / 2 ** 32);
}

const CLAVES: Valor[] = [
  "Vino", "vino ", " VINO", "Pan", "", null, "5", "5.0", " 5 ", "5,0", 5, 5 + 1e-12, 5.000001,
  0.3, 0.1 + 0.2, "0.30000000000000004", 1e20, 1e20 + 1e5, -0, 0, "0", "abc", "Abc", "1e3", 1000, "x y",
];
const CANTIDADES: Valor[] = [1, 2.5, "3", "", null, "n/a", -4, 1e-9, "7,5"];

const elegir = <T,>(r: () => number, xs: T[]): T => xs[Math.floor(r() * xs.length)]!;

function tabla(r: () => number, n: number): Record<string, Valor>[] {
  return Array.from({ length: n }, (_, i) => ({
    producto: elegir(r, CLAVES), cantidad: elegir(r, CANTIDADES), estado: r() < 0.5 ? "pagado" : "pendiente", orden: i,
  }));
}

const FORMULAS = [
  'tabla_suma("Ventas", {cantidad}, {producto} = {actual:nombre})',
  'tabla_suma("Ventas", {cantidad}, {actual:nombre} == {producto})',
  'tabla_cuenta("Ventas", {producto} = {actual:nombre})',
  'tabla_promedio("Ventas", {cantidad}, {producto} = {actual:nombre} y {estado} = "pagado")',
  'tabla_minimo("Ventas", {cantidad}, {estado} = "pagado" y {producto} = {actual:nombre})',
  'tabla_maximo("Ventas", {cantidad} * 2, mayus({producto}) = mayus({actual:nombre}))',
  'tabla_buscar("Ventas", {orden}, {producto} = {actual:nombre})',
  'tabla_unir("Ventas", {orden}, {producto} = {actual:nombre}, " | ")',
  'tabla_suma("Ventas", {cantidad}, {producto} = {actual:nombre} o {estado} = "pagado")',
  'tabla_suma("Ventas", {cantidad}, {producto} != {actual:nombre})',
  'tabla_suma("Ventas", {cantidad}, {producto} = {actual:nombre} y {cantidad} > {actual:minimo})',
  'sumasi({cantidad}, {producto} = {actual:nombre})',
  'buscarsi({orden}, {producto} = {actual:nombre})',
];

function igual(a: Resultado, b: Resultado): boolean {
  if (a.ok !== b.ok) return false;
  if (!a.ok || !b.ok) return !a.ok && !b.ok && a.error === b.error;
  return Object.is(a.valor, b.valor);
}

describe("#510 fórmulas lineales", () => {
  test("índice de igualdad = recorrido completo (2 000 casos aleatorios)", () => {
    const r = rng(510);
    for (let caso = 0; caso < 40; caso++) {
      const ventas = tabla(r, 1 + Math.floor(r() * 60)).map((f) => ambito_de(f));
      const propias = ventas;
      const compartido = new Map<object, Valor>();
      for (const formula of FORMULAS) {
        for (let k = 0; k < 5; k++) {
          const registro = { nombre: elegir(r, CLAVES), minimo: elegir(r, CANTIDADES) };
          const base = ambito_de(registro, propias);
          const tabla_ = (nombre: string) => (nombre === "Ventas" ? { filas: ventas } : { error: "no" });
          const con: Ambito = { ...base, tabla: tabla_, compartido };
          const sin: Ambito = { ...base, tabla: tabla_ };
          const a = evaluar(formula, con);
          const b = evaluar(formula, sin);
          if (!igual(a, b)) throw new Error(`${formula} con ${JSON.stringify(registro)}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
        }
      }
    }
  });

  const spec = (extra: TablaSpec["campos"]): TablaSpec =>
    ({
      id: "t", name: "Ventas", constantes: [], resumenes: [{ clave: "s", etiqueta: "Suma", formula: "{suma:total}" }],
      campos: [
        { clave: "nombre", etiqueta: "Nombre", tipo: "texto" },
        { clave: "cantidad", etiqueta: "Cantidad", tipo: "numero" },
        { clave: "precio", etiqueta: "Precio", tipo: "dinero" },
        ...extra,
      ],
    }) as unknown as TablaSpec;

  function filas(n: number): Registro[] {
    const p = ["Vino", "Pan", "Cerveza", "Queso"];
    return Array.from({ length: n }, (_, i) => ({ id: `r${i}`, valores: { nombre: p[i % 4]!, cantidad: String((i * 7) % 50 + 1), precio: String(((i * 13) % 900) / 10 + 5) } })) as Registro[];
  }

  function recalcular(s: TablaSpec, regs: Registro[], contexto: ContextoCalculo) {
    return regs.map((f) => calcular_valores(s, f.valores, regs, contexto, f.id));
  }

  test("F2 ({suma:x} en cada fila) y F3 (tabla_suma por registro) dan lo mismo con y sin compartido", () => {
    const f2 = spec([{ clave: "pct", etiqueta: "%", tipo: "calculado", formula: "si({suma:cantidad} > 0, {cantidad} / {suma:cantidad} * 100, 0)" }] as never);
    const f3 = spec([{ clave: "vendido", etiqueta: "Vendido", tipo: "calculado", formula: 'tabla_suma("Otras", {cantidad}, {nombre} = {actual:nombre})' }] as never);
    const regs = filas(300);
    const otras = { spec: spec([]), filas: filas(500) };
    const externas = { por_nombre: (n: string) => (n === "Otras" ? otras : { error: "no" }), por_id: () => null } as unknown as ContextoCalculo["externas"];
    for (const s of [f2, f3]) {
      const con = recalcular(s, regs, { externas, compartido: new Map() });
      const sin = recalcular(s, regs, { externas });
      expect(con).toEqual(sin);
      expect(valores_resumen(s, regs, { externas })).toEqual(valores_resumen(s, regs, { externas, compartido: new Map() }));
    }
  });

  test("F3 con 10 000 × 10 000 filas ya no es cuadrático (< 5 s; antes 20 s)", () => {
    const f3 = spec([{ clave: "vendido", etiqueta: "Vendido", tipo: "calculado", formula: 'tabla_suma("Otras", {cantidad}, {nombre} = {actual:nombre})' }] as never);
    const regs = filas(10_000);
    const otras = { spec: spec([]), filas: filas(10_000) };
    const externas = { por_nombre: (n: string) => (n === "Otras" ? otras : { error: "no" }), por_id: () => null } as unknown as ContextoCalculo["externas"];
    const t0 = performance.now();
    const out = recalcular(f3, regs, { externas, compartido: new Map() });
    expect(performance.now() - t0).toBeLessThan(5000);
    expect(out[0]!.vendido).toBe(out[4]!.vendido);
  });
});
