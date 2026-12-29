import { AsyncLocalStorage } from "node:async_hooks";
import { join, resolve } from "node:path";

/* Dos motores con el mismo SQL: SQLite en un servidor propio y PostgreSQL en Amplify. */

export type V = string | number | null;
type Fila = Record<string, unknown>;
export type Conexion = {
  todas(sql: string, p: V[]): Promise<Fila[]>;
  ejecutar(sql: string, p: V[]): Promise<number>;
};
export type Motor = Conexion & { tx<T>(fn: (c: Conexion) => Promise<T>, llave?: string): Promise<T>; cerrar(): Promise<void> };

/** Lo fija la compilación para Amplify (`npm run build:amplify`). */
export const enNube = () => process.env.KINUA_NUBE === "1";
export const carpetaDatos = () => resolve(/* turbopackIgnore: true */ process.env.KINUA_DATOS || "./datos");
export const carpetaFotos = () => join(carpetaDatos(), "fotos");

const global_ = globalThis as unknown as { kinuaMotor?: Promise<Motor>; kinuaTx?: AsyncLocalStorage<Conexion> };
const enTx = (global_.kinuaTx ??= new AsyncLocalStorage<Conexion>());

async function abrir(): Promise<Motor> {
  const url = process.env.KINUA_PG;
  if (url || process.env.AMPLIFY_DATABASE_HOST) return (await import("./db-pg.ts")).motorPostgres(url);
  // En la nube el disco se borra: mejor fallar que perder datos en silencio.
  if (enNube()) throw new Error("Falta la base de datos: agrega el backend a la aplicación de Amplify y vuelve a desplegar.");
  return (await import("./db-sqlite.ts")).motorSqlite(process.env.KINUA_DATOS === ":memory:" ? ":memory:" : carpetaDatos());
}
function motor(): Promise<Motor> {
  return (global_.kinuaMotor ??= abrir().catch((e) => { global_.kinuaMotor = undefined; throw e; }));
}
const conexion = async (): Promise<Conexion> => enTx.getStore() ?? (await motor());

export const todas = async <T>(sql: string, ...p: V[]): Promise<T[]> => (await (await conexion()).todas(sql, p)) as T[];
export const una = async <T>(sql: string, ...p: V[]): Promise<T | undefined> => (await todas<T>(sql, ...p))[0];
export const ejecutar = async (sql: string, ...p: V[]) => ({ cambios: await (await conexion()).ejecutar(sql, p) });
/** Inserta una fila y devuelve su id. */
export const insertar = async (sql: string, ...p: V[]): Promise<number> => (await una<{ id: number }>(`${sql} RETURNING id`, ...p))!.id;

/** Todo o nada, y de una en una. Las llamadas anidadas se suman a la transacción de fuera.
    Con `llave`, en PostgreSQL solo espera a las de la misma llave: nada que toque saldos, topes o existencias debe usarla. */
export async function tx<T>(fn: () => Promise<T>, llave?: string): Promise<T> {
  if (enTx.getStore()) return fn();
  return (await motor()).tx((c) => enTx.run(c, fn), llave);
}
/** Para scripts y pruebas: sin esto, PostgreSQL mantiene vivo el proceso. */
export async function cerrar() {
  const m = global_.kinuaMotor;
  global_.kinuaMotor = undefined;
  await (await m)?.cerrar();
}

/** Lista de ids para `IN (…)`. Solo deja pasar enteros. */
export const lista = (ids: number[]) => ids.filter(Number.isSafeInteger).join(",") || "NULL";
