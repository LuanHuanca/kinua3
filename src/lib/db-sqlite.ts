import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Conexion, Motor } from "./db.ts";
import { MIGRACIONES } from "./esquema.ts";

/** Un archivo y una sola conexión. Mientras una transacción está abierta, lo demás espera su turno. */
export function motorSqlite(carpeta: string): Motor {
  let ruta = ":memory:";
  if (carpeta !== ":memory:") {
    mkdirSync(join(carpeta, "fotos"), { recursive: true, mode: 0o700 });
    ruta = join(carpeta, "kinua.db");
  }
  const d = new DatabaseSync(ruta);
  d.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA synchronous = NORMAL;");
  migrar(d);

  const directa: Conexion = {
    // Se copia a un objeto normal: los de SQLite no tienen prototipo y React no los serializa.
    todas: async (sql, p) => d.prepare(sql).all(...p).map((f) => ({ ...f })),
    ejecutar: async (sql, p) => Number(d.prepare(sql).run(...p).changes),
  };
  let abiertas = 0;
  let cola: Promise<void> = Promise.resolve();
  const libre = async () => { while (abiertas) await cola; };
  return {
    todas: async (sql, p) => { await libre(); return directa.todas(sql, p); },
    ejecutar: async (sql, p) => { await libre(); return directa.ejecutar(sql, p); },
    async tx(fn) {
      const previa = cola;
      let soltar = () => {};
      cola = new Promise((r) => { soltar = r; });
      abiertas++;
      await previa;
      try {
        d.exec("BEGIN IMMEDIATE");
        try {
          const r = await fn(directa);
          d.exec("COMMIT");
          return r;
        } catch (e) {
          if (d.isTransaction) d.exec("ROLLBACK");
          throw e;
        }
      } finally {
        abiertas--;
        soltar();
      }
    },
    cerrar: async () => { await libre(); d.close(); },
  };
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
