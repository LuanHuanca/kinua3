import { createHash, randomBytes, randomInt } from "node:crypto";

/** Un problema que se le puede contar tal cual a la persona. */
export class Aviso extends Error {}

export const ZONA = "America/La_Paz";

// Crear un formateador cuesta 30 veces más que usarlo, y una página los usa cientos de veces.
const relojes = new Map<string, Intl.DateTimeFormat>();
const LARGA = new Intl.DateTimeFormat("es-BO", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });
const MES = new Intl.DateTimeFormat("es-BO", { timeZone: "UTC", month: "short" });

/** «2027-03-14T18:30» en la hora del lugar. Se compara como texto. */
export function horaLocal(zona = ZONA, cuando = new Date()): string {
  let f = relojes.get(zona);
  if (!f) relojes.set(zona, f = new Intl.DateTimeFormat("sv-SE", { timeZone: zona, dateStyle: "short", timeStyle: "medium" }));
  return f.format(cuando).replace(" ", "T").slice(0, 16);
}

/** Suma minutos a una hora local. */
export function sumarMin(local: string, min: number): string {
  return new Date(Date.parse(local + "Z") + min * 60_000).toISOString().slice(0, 16);
}

/** El entero más grande que admiten las columnas de PostgreSQL. */
export const MAX_ENTERO = 2_147_483_647;
/** Un id que llega en la dirección. Lo que no lo sea vale 0, que no existe. */
export const idDe = (v: unknown) => { const n = Number(v); return Number.isInteger(n) && n > 0 && n <= MAX_ENTERO ? n : 0; };

export const ahoraISO = () => new Date().toISOString();
export const sha256 = (t: string | Buffer) => createHash("sha256").update(t).digest("hex");
export const token = () => randomBytes(32).toString("base64url");

// Sin 0/O, 1/I/L: se tienen que poder dictar.
const LETRAS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const codigo = (n: number) => Array.from({ length: n }, () => LETRAS[randomInt(LETRAS.length)]).join("");

export const normalizar = (t: string) =>
  t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

/** «Ana Quispe Mamani» → «Ana Q.»: lo justo para una pantalla que ve todo el mundo. */
export function nombreCorto(t: string): string {
  const [nombre = "", apellido] = t.trim().split(/\s+/);
  return apellido ? `${nombre} ${[...apellido][0]}.` : nombre;
}

export function fechaLarga(local: string): string {
  const d = new Date(local.length > 10 ? local + "Z" : local);
  return Number.isNaN(d.getTime()) ? "" : LARGA.format(d);
}
export const mesCorto = (local: string) => MES.format(new Date(local + "Z")).replace(".", "");
export const hora = (local: string) => local.slice(11, 16);

/** Una celda de CSV. Las que empiezan como fórmula se neutralizan para Excel. */
export function celda(v: unknown): string {
  let t = String(v ?? "");
  if (typeof v !== "number" && /^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return /[",\n\r;]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
}
