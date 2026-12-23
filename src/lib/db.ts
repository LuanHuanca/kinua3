import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { MIGRACIONES } from "./esquema.ts";

export const carpetaDatos = () => resolve(/* turbopackIgnore: true */ process.env.KINUA_DATOS || "./datos");
export const carpetaFotos = () => join(carpetaDatos(), "fotos");

const global_ = globalThis as unknown as { kinuaDb?: DatabaseSync; kinuaTx?: number };

export function db(): DatabaseSync {
  if (global_.kinuaDb) return global_.kinuaDb;
  let ruta = ":memory:";
  if (process.env.KINUA_DATOS !== ":memory:") {
    mkdirSync(carpetaFotos(), { recursive: true, mode: 0o700 });
    ruta = join(carpetaDatos(), "kinua.db");
  }
  const d = new DatabaseSync(ruta);
  d.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA synchronous = NORMAL;");
  migrar(d);
  global_.kinuaDb = d;
  return d;
}

function migrar(d: DatabaseSync) {
  d.exec("BEGIN IMMEDIATE");
  try {
    const { user_version: v } = d.prepare("PRAGMA user_version").get() as { user_version: number };
    for (const sql of MIGRACIONES.slice(v)) d.exec(sql);
    d.exec(`PRAGMA user_version = ${MIGRACIONES.length}`);
    d.exec("COMMIT");
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

type V = SQLInputValue;
// Se copia a un objeto normal: los de SQLite no tienen prototipo y React no los serializa.
export const una = <T>(sql: string, ...p: V[]): T | undefined => {
  const f = db().prepare(sql).get(...p);
  return f ? ({ ...f } as T) : undefined;
};
export const todas = <T>(sql: string, ...p: V[]): T[] => db().prepare(sql).all(...p).map((f) => ({ ...f }) as T);
export const ejecutar = (sql: string, ...p: V[]) => {
  const r = db().prepare(sql).run(...p);
  return { id: Number(r.lastInsertRowid), cambios: Number(r.changes) };
};

/** Todo o nada. Las llamadas anidadas se suman a la transacción de fuera. */
export function tx<T>(fn: () => T): T {
  if (global_.kinuaTx) return fn();
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  global_.kinuaTx = 1;
  try {
    const r = fn();
    d.exec("COMMIT");
    return r;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  } finally {
    global_.kinuaTx = 0;
  }
}
