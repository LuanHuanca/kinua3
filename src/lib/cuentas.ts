import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { ejecutar, insertar, todas, tx, una } from "./db.ts";
import { Aviso, ahoraISO, codigo, normalizar, sha256, token } from "./util.ts";

export type Persona = {
  id: number; correo: string; nombre: string; ocupacion: string; enlaces: string; foto: string | null;
  slug: string; qr: string; es_admin: number; publico: number; en_ranking: number; alias: string; creado_en: string;
};
export const CAMPOS = "p.id,p.correo,p.nombre,p.ocupacion,p.enlaces,p.foto,p.slug,p.qr,p.es_admin,p.publico,p.en_ranking,p.alias,p.creado_en";

const DIA = 86_400_000;
const derivar = (clave: string, sal: Buffer) =>
  new Promise<Buffer>((ok, mal) => scrypt(clave, sal, 32, { N: 32768, r: 8, p: 1, maxmem: 64 << 20 }, (e, k) => (e ? mal(e) : ok(k))));

export async function cifrar(clave: string): Promise<string> {
  if (clave.length < 8) throw new Aviso("La contraseña necesita al menos 8 caracteres.");
  if (clave.length > 200) throw new Aviso("La contraseña es demasiado larga.");
  const sal = randomBytes(16);
  return `${sal.toString("base64")}:${(await derivar(clave, sal)).toString("base64")}`;
}

async function coincide(clave: string, guardada: string | null | undefined): Promise<boolean> {
  // Sin cuenta se calcula igual, para que el tiempo no delate qué correos existen.
  const [sal, hash] = (guardada ?? `${"A".repeat(22)}==:${"A".repeat(43)}=`).split(":");
  const k = await derivar(clave.slice(0, 200), Buffer.from(sal!, "base64"));
  return timingSafeEqual(k, Buffer.from(hash!, "base64")) && !!guardada;
}

/** Falla si ya hubo `max` intentos en la ventana; si no, apunta este. */
export async function limitar(clave: string, max: number, minutos: number) {
  const ahora = Date.now();
  await tx(async () => {
    await ejecutar("DELETE FROM intentos WHERE en < ?", ahora - DIA);
    const n = (await una<{ n: number }>("SELECT count(*) n FROM intentos WHERE clave = ? AND en > ?", clave, ahora - minutos * 60_000))!.n;
    if (n >= max) throw new Aviso("Demasiados intentos. Espera unos minutos y vuelve a probar.");
    await ejecutar("INSERT INTO intentos VALUES (?, ?)", clave, ahora);
  });
}

export function limpiarCorreo(c: string): string {
  const correo = c.trim().toLowerCase();
  if (correo.length > 200 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(correo)) throw new Aviso("Revisa el correo: no parece completo.");
  return correo;
}
export function limpiarNombre(n: string): string {
  const nombre = n.replace(/\s+/g, " ").trim();
  if (nombre.length < 2 || nombre.length > 80) throw new Aviso("Escribe tu nombre (entre 2 y 80 letras).");
  return nombre;
}

export async function crearPersona(d: { correo: string; nombre: string; clave: string | null; ranking?: boolean; ejemplo?: boolean }): Promise<number> {
  const correo = limpiarCorreo(d.correo);
  const nombre = limpiarNombre(d.nombre);
  const base = normalizar(nombre).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "persona";
  return tx(async () => {
    if (await una("SELECT 1 FROM personas WHERE correo = ?", correo)) throw new Aviso("Ese correo ya tiene cuenta. Entra con tu contraseña.");
    return insertar(
      "INSERT INTO personas (correo,nombre,clave,slug,qr,en_ranking,ejemplo,creado_en) VALUES (?,?,?,?,?,?,?,?)",
      correo, nombre, d.clave, `${base}-${codigo(5).toLowerCase()}`, codigo(8), d.ranking ? 1 : 0, d.ejemplo ? 1 : 0, ahoraISO(),
    );
  });
}

export async function comprobarClave(correoCrudo: string, clave: string): Promise<number> {
  const correo = correoCrudo.trim().toLowerCase().slice(0, 200);
  await limitar(`entrar:${correo}`, 10, 15);
  const p = await una<{ id: number; clave: string | null }>("SELECT id, clave FROM personas WHERE correo = ?", correo);
  if (!(await coincide(clave, p?.clave))) throw new Aviso("El correo o la contraseña no coinciden.");
  await ejecutar("DELETE FROM intentos WHERE clave = ?", `entrar:${correo}`);
  return p!.id;
}

export const DIAS_SESION = 60;
export async function abrirSesion(personaId: number): Promise<string> {
  const t = token();
  await ejecutar("DELETE FROM sesiones WHERE vence < ?", Date.now());
  await ejecutar("INSERT INTO sesiones VALUES (?,?,?)", sha256(t), personaId, Date.now() + DIAS_SESION * DIA);
  return t;
}
export const personaDeSesion = (t: string) =>
  una<Persona>(`SELECT ${CAMPOS} FROM sesiones s JOIN personas p ON p.id = s.persona_id WHERE s.hash = ? AND s.vence > ?`, sha256(t), Date.now());
export const cerrarSesion = (t: string) => ejecutar("DELETE FROM sesiones WHERE hash = ?", sha256(t));

/** Enlace de un solo uso para elegir contraseña. Vale 48 horas. */
export async function crearAcceso(personaId: number): Promise<string> {
  const t = token();
  await ejecutar("DELETE FROM accesos WHERE persona_id = ? OR vence < ?", personaId, Date.now());
  await ejecutar("INSERT INTO accesos VALUES (?,?,?)", sha256(t), personaId, Date.now() + 2 * DIA);
  return t;
}
export const verAcceso = (t: string) =>
  una<{ id: number; nombre: string }>("SELECT p.id, p.nombre FROM accesos a JOIN personas p ON p.id = a.persona_id WHERE a.hash = ? AND a.vence > ?", sha256(t), Date.now());
export async function usarAcceso(t: string, clave: string): Promise<number> {
  const hash = await cifrar(clave);
  return tx(async () => {
    const p = await verAcceso(t);
    if (!p) throw new Aviso("El enlace ya se usó o venció. Pide otro al equipo.");
    await ejecutar("UPDATE personas SET clave = ? WHERE id = ?", hash, p.id);
    await ejecutar("DELETE FROM accesos WHERE persona_id = ?", p.id);
    await ejecutar("DELETE FROM sesiones WHERE persona_id = ?", p.id);
    return p.id;
  });
}

/* Permisos */
export type Nivel = "organizar" | "atender";
export type Comunidad = { id: number; nombre: string; tipo: "user_group" | "student_group"; ciudad: string; pais: string; zona: string; ejemplo: number };

export async function comunidadesDe(p: Pick<Persona, "id" | "es_admin">, nivel: Nivel): Promise<Comunidad[]> {
  if (p.es_admin) return todas<Comunidad>("SELECT * FROM comunidades WHERE borrado_en IS NULL ORDER BY nombre");
  return todas<Comunidad>(
    `SELECT c.* FROM comunidades c JOIN membresias m ON m.comunidad_id = c.id
     WHERE m.persona_id = ? AND c.borrado_en IS NULL AND (m.rol = 'organizador' OR ? = 'atender') ORDER BY c.nombre`, p.id, nivel);
}
export const puede = async (p: Pick<Persona, "id" | "es_admin">, comunidadId: number, nivel: Nivel) =>
  (await comunidadesDe(p, nivel)).some((c) => c.id === comunidadId);
export async function exigir(p: Pick<Persona, "id" | "es_admin">, comunidadId: number, nivel: Nivel) {
  if (!await puede(p, comunidadId, nivel)) throw new Aviso("No tienes permiso para hacer esto en esa comunidad.");
}
export const anotar = (personaId: number | null, accion: string, detalle: string) =>
  ejecutar("INSERT INTO auditoria (persona_id,accion,detalle,en) VALUES (?,?,?,?)", personaId, accion, detalle, ahoraISO());
