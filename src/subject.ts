import { define_subject } from "@opus-perpetuus/imperium-core-kit";
import pkg from "../package.json" with { type: "json" };
import { con_hojas } from "./page-leaves.ts";
import { MODULOS } from "./modules/index.ts";
import { seed_demo } from "./seed.ts";
import { CORONIUM_LOGO_ICON } from "./logo/coronium-logo.ts";

export const SUBJECT = define_subject({
  id: "SUBJECT-herramientas",
  name: "Herramientas",
  icon: CORONIUM_LOGO_ICON,
  version: pkg.version,
  image: `ghcr.io/opus-perpetuus/subject-herramientas:${pkg.version}`,
  compat: { nox: ">=13.83.0", kit: "^13.0.0" },
  requires: { core: "13.83.0", front: "13.83.0" },
  schema_version: 3,
  storage_files: true,
  // El registro de vehículos es la app Vehículos; aquí solo van los ajustes de reparto.
  dependsOn: ["subject-vehiculos"],
  menu_root: {
    id: "herramientas.root",
    label: "Herramientas",
    order: 0,
  },
  modules: con_hojas(MODULOS),
  seed: seed_demo,
});

export const KIRLET = SUBJECT;
