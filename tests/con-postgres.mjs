// Ejecuta una orden con una base PostgreSQL nueva y vacía, y la borra al terminar.
// Uso: KINUA_PG_PRUEBAS=postgres://usuario@127.0.0.1:5432/postgres npm run test:pg
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import pg from "pg";

const servidor = process.env.KINUA_PG_PRUEBAS, orden = process.argv.slice(2);
if (!servidor || !orden.length) { console.error("Falta KINUA_PG_PRUEBAS con la dirección de un PostgreSQL de pruebas."); process.exit(1); }
const nombre = `kinua_prueba_${randomBytes(4).toString("hex")}`, url = new URL(servidor);
url.pathname = `/${nombre}`;
const en = async (dir, ...sql) => {
  const c = new pg.Client({ connectionString: dir });
  await c.connect();
  try { for (const s of sql) await c.query(s); } finally { await c.end(); }
};
let codigo = 1;
await en(servidor, `CREATE DATABASE ${nombre}`);
try {
  await en(url.href, ...readdirSync("migrations").filter((f) => f.endsWith(".sql") && !f.endsWith("_admin_inicial.sql")).sort().map((f) => readFileSync(`migrations/${f}`, "utf8")));
  const h = spawn(process.execPath, orden, { stdio: "inherit", env: { ...process.env, KINUA_PG: url.href } });
  codigo = await new Promise((r) => h.once("exit", (c) => r(c ?? 1)));
} finally {
  await en(servidor, `DROP DATABASE IF EXISTS ${nombre} WITH (FORCE)`);
}
process.exit(codigo);
