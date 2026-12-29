import pg from "pg";
import type { Conexion, Motor, V } from "./db.ts";

// Conteos, medias y sí/no llegan como números, igual que en SQLite.
const LEER: Record<number, (t: string) => unknown> = { 16: (t) => (t === "t" ? 1 : 0), 20: Number, 1700: Number };
const types = { getTypeParser: (oid: number, formato?: "text" | "binary") => LEER[oid] ?? pg.types.getTypeParser(oid, formato) } as pg.CustomTypesConfig;

/** Cambia `?` y `?1` por `$1`, sin tocar los textos entre comillas. */
export function aPostgres(sql: string): string {
  let n = 0;
  return sql.replace(/'(?:[^']|'')*'|\?(\d*)/g, (t, i?: string) => (t[0] === "'" ? t : `$${i || ++n}`));
}
// PostgreSQL no admite el carácter nulo en los textos.
const limpiar = (p: V[]) => p.map((v) => (typeof v === "string" ? v.replaceAll("\0", "") : v));

const conexion = (c: pg.Pool | pg.PoolClient): Conexion => ({
  todas: async (sql, p) => (await c.query({ text: aPostgres(sql), values: limpiar(p), types })).rows,
  ejecutar: async (sql, p) => (await c.query({ text: aPostgres(sql), values: limpiar(p), types })).rowCount ?? 0,
});

/** La nube congela el proceso entre visitas y la conexión guardada puede estar muerta al volver. */
const caida = (e: unknown) => {
  const x = e as { code?: string; message?: string };
  return ["ECONNRESET", "EPIPE", "57P01", "08006", "08003"].includes(x.code ?? "") || /Connection terminated|not queryable/i.test(x.message ?? "");
};
async function insistir<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) { if (i >= 5 || !caida(e)) throw e; }
  }
}

export async function motorPostgres(url?: string): Promise<Motor> {
  const config: pg.PoolConfig = url
    ? { connectionString: url, max: 5 }
    : await (await import("@aws-amplifygen3/db-js")).createDatabaseConnector().pgConfig();
  // El permiso de una conexión dura una hora: se renuevan antes.
  const pool = new pg.Pool({ ...config, maxLifetimeSeconds: 3000 });
  pool.on("error", () => { /* se cayó una conexión en reposo: el grupo abre otra */ });
  const directa = conexion(pool);
  return {
    // Repetir una lectura no cambia nada; una escritura suelta no se repite, porque pudo llegar a guardarse.
    todas: (sql, p) => (/^\s*(SELECT|WITH)\b/i.test(sql) ? insistir(() => directa.todas(sql, p)) : directa.todas(sql, p)),
    ejecutar: directa.ejecutar,
    async tx(fn, llave) {
      const c = await insistir(async () => {
        const nueva = await pool.connect();
        try {
          await nueva.query("BEGIN");
          // Una transacción a la vez, como en SQLite: así no se gasta dos veces el mismo saldo.
          await (llave ? nueva.query("SELECT pg_advisory_xact_lock(5465, hashtext($1))", [llave]) : nueva.query("SELECT pg_advisory_xact_lock(5464)"));
          return nueva;
        } catch (e) {
          nueva.release(true);
          throw e;
        }
      });
      try {
        const r = await fn(conexion(c));
        await c.query("COMMIT");
        c.release();
        return r;
      } catch (e) {
        await c.query("ROLLBACK").then(() => c.release(), () => c.release(true));
        throw e;
      }
    },
    cerrar: () => pool.end(),
  };
}
