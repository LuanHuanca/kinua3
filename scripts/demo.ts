// Carga datos inventados. Se borran desde Equipo > Comunidades.
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
const { cerrar } = await import("../src/lib/db.ts");
const { cargarEjemplos } = await import("../src/lib/ejemplos.ts");
const { Aviso } = await import("../src/lib/util.ts");
try {
  await cargarEjemplos();
  console.log("Datos de ejemplo listos.");
} catch (e) {
  if (!(e instanceof Aviso)) throw e;
  console.error(e.message);
  process.exitCode = 1;
}
await cerrar();
