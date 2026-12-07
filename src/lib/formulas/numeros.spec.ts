import { describe, expect, test } from "bun:test";
import { claves_referenciadas, parsear_agregado, referencias, texto_a_numero } from "./motor.ts";

/** El camino general de siempre (antes del atajo de #510). */
function texto_a_numero_general(raw: string): number | null {
  const t = raw.trim().replace(/,/g, ".");
  return /^[+-]?(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/.test(t) ? Number(t) : null;
}

function rng(seed: number) {
  return () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
}

describe("texto_a_numero con atajo (#510)", () => {
  test("casos de borde iguales al camino general", () => {
    for (const s of ["", " ", "0", "-0", "+0", "007", "5.", ".5", "-.5", "+.5", ".", "-", "+", "-.", "1.2.3", "1,5", " 12 ", "12\n", "1e5", "1E-3", "١٢", "Infinity", "NaN", "0x10", "1_000", "--1", "+-1", "12a", "\u00a012"])
      expect(Object.is(texto_a_numero(s), texto_a_numero_general(s))).toBe(true);
  });

  test("20 000 textos aleatorios iguales al camino general", () => {
    const r = rng(510);
    const pool = "0123456789.,+-eE \t\u00a0a";
    for (let k = 0; k < 20000; k++) {
      let s = "";
      for (let i = 0, n = Math.floor(r() * 9); i < n; i++) s += pool[Math.floor(r() * pool.length)];
      expect(Object.is(texto_a_numero(s), texto_a_numero_general(s))).toBe(true);
    }
  });
});

describe("lecturas memorizadas (#510)", () => {
  test("claves_referenciadas da lo mismo que referencias().propias, también la segunda vez", () => {
    for (const f of ["{a} + {suma:b}", 'tabla_suma("T", {x}, {y} == {actual:z})', "{cliente.tel} & sumasi({m}, {e} == 1)", ""]) {
      const esperado = [...referencias(f).propias].sort();
      expect([...claves_referenciadas(f)].sort()).toEqual(esperado);
      expect([...claves_referenciadas(f)].sort()).toEqual(esperado);
    }
  });

  test("parsear_agregado memorizado y congelado", () => {
    expect(parsear_agregado(" Suma : total ")).toEqual({ tipo: "suma", campo: "total" });
    expect(parsear_agregado(" Suma : total ")).toBe(parsear_agregado(" Suma : total "));
    expect(Object.isFrozen(parsear_agregado("cuenta:x"))).toBe(true);
    expect(parsear_agregado("actual:x")).toBeNull();
    expect(parsear_agregado("suma:")).toBeNull();
  });
});
