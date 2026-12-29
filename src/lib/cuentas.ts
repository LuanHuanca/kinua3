import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { ejecutar, insertar, todas, tx, una } from "./db.ts";
import type { DeGoogle } from "./google.ts";
import { Aviso, ahoraISO, codigo, normalizar, sha256, token } from "./util.ts";

export type Persona = {
  id: number; correo: string; nombre: string; ocupacion: string; enlaces: string; foto: string | null;
  slug: string; qr: string; es_admin: number; publico: number; en_ranking: number; alias: string; creado_en: string; ciudad: string; nacimiento: string | null;
};
export const CAMPOS = "p.id,p.correo,p.nombre,p.ocupacion,p.enlaces,p.foto,p.slug,p.qr,p.es_admin,p.publico,p.en_ranking,p.alias,p.creado_en,p.ciudad,p.nacimiento";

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
  if (Math.random() < 0.05) await ejecutar("DELETE FROM intentos WHERE en < ?", ahora - DIA);
  await tx(async () => {
    const n = (await una<{ n: number }>("SELECT count(*) n FROM intentos WHERE clave = ? AND en > ?", clave, ahora - minutos * 60_000))!.n;
    if (n >= max) throw new Aviso("Demasiados intentos. Espera unos minutos y vuelve a probar.");
    await ejecutar("INSERT INTO intentos VALUES (?, ?)", clave, ahora);
  }, clave);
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

export async function crearPersona(d: { correo: string; nombre: string; clave: string | null; ranking?: boolean; ejemplo?: boolean; verificado?: boolean; google?: string }): Promise<number> {
  const correo = limpiarCorreo(d.correo);
  const nombre = limpiarNombre(d.nombre);
  const base = normalizar(nombre).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "persona";
  return tx(async () => {
    if (await una("SELECT 1 FROM personas WHERE correo = ?", correo)) throw new Aviso("Ese correo ya tiene cuenta. Entra con tu contraseña.");
    return insertar(
      "INSERT INTO personas (correo,nombre,clave,slug,qr,en_ranking,ejemplo,creado_en,verificado,google) VALUES (?,?,?,?,?,?,?,?,?,?)",
      correo, nombre, d.clave, `${base}-${codigo(5).toLowerCase()}`, codigo(8), d.ranking ? 1 : 0, d.ejemplo ? 1 : 0, ahoraISO(), d.verificado || d.ejemplo ? 1 : 0, d.google ?? null,
    );
  });
}

export async function comprobarClave(correoCrudo: string, clave: string): Promise<{ id: number; correo: string; verificado: number }> {
  const correo = correoCrudo.trim().toLowerCase().slice(0, 200);
  await limitar(`entrar:${correo}`, 10, 15);
  const p = await una<{ id: number; clave: string | null; verificado: number }>("SELECT id, clave, verificado FROM personas WHERE correo = ?", correo);
  if (!(await coincide(clave, p?.clave))) throw new Aviso("El correo o la contraseña no coinciden.");
  await ejecutar("DELETE FROM intentos WHERE clave = ?", `entrar:${correo}`);
  return { id: p!.id, correo, verificado: p!.verificado };
}

/* ── Código por correo: sirve para crear la cuenta, verificarla o recuperar la contraseña ── */

const MIN = 60_000, huella = (t: string, codigo: string) => sha256(`${t}:${codigo}`);
/** El token se queda en el navegador que pidió el código: sin él, el código no sirve. */
export async function crearCodigo(correoCrudo: string): Promise<{ token: string; correo: string; codigo: string }> {
  const correo = limpiarCorreo(correoCrudo);
  if (!/^[\x21-\x7e]+$/.test(correo)) throw new Aviso("Revisa el correo: tiene letras que no se admiten.");
  await limitar(`codigo:${correo}`, 5, 60);
  await limitar(`codigo-dia:${correo}`, 10, 1440);
  await limitar("codigo", 2000, 60);
  const t = token(), numero = String(randomInt(1_000_000)).padStart(6, "0");
  await ejecutar("DELETE FROM codigos WHERE vence < ?", Date.now());
  await ejecutar("INSERT INTO codigos (hash,correo,codigo,vence) VALUES (?,?,?,?)", sha256(t), correo, huella(t, numero), Date.now() + 15 * MIN);
  return { token: t, correo, codigo: numero };
}
export const verTramite = (t: string) =>
  una<{ correo: string; confirmado: number; nombre: string | null }>(
    "SELECT k.correo, k.confirmado, p.nombre FROM codigos k LEFT JOIN personas p ON p.correo = k.correo WHERE k.hash = ? AND k.vence > ?", sha256(t), Date.now());
export async function confirmarCodigo(t: string, numero: string) {
  // El intento se cuenta antes de mirar si acierta, para que no se puedan probar muchos a la vez.
  const { cambios } = await ejecutar("UPDATE codigos SET intentos = intentos + 1 WHERE hash = ? AND vence > ? AND intentos < 5", sha256(t), Date.now());
  if (!cambios) throw new Aviso("El código venció o tuvo demasiados intentos. Pide otro.");
  if (!(await ejecutar("UPDATE codigos SET confirmado = 1, vence = ? WHERE hash = ? AND codigo = ?", Date.now() + 30 * MIN, sha256(t), huella(t, numero.replace(/\D/g, "")))).cambios)
    throw new Aviso("Ese no es el código. Revisa el último correo.");
}
/** Con el correo confirmado: crea la cuenta o, si ya existía, cambia su contraseña. */
export async function completarTramite(t: string, nombre: string, clave: string): Promise<number> {
  // Se mira antes de cifrar, que es costoso, y otra vez dentro.
  if (!(await verTramite(t))?.confirmado) throw new Aviso("Pasó mucho tiempo. Pide otro código.");
  const hash = await cifrar(clave);
  return tx(async () => {
    const k = await verTramite(t);
    if (!k?.confirmado) throw new Aviso("Pasó mucho tiempo. Pide otro código.");
    const p = await una<{ id: number }>("SELECT id FROM personas WHERE correo = ?", k.correo);
    const id = p?.id ?? await crearPersona({ correo: k.correo, nombre, clave: hash, verificado: true });
    if (p) {
      await cerrarTodo(id);
      await ejecutar("UPDATE personas SET clave = ?, verificado = 1 WHERE id = ?", hash, id);
    }
    await ejecutar("DELETE FROM codigos WHERE correo = ?", k.correo);
    return id;
  });
}
async function cerrarTodo(id: number) {
  await ejecutar("DELETE FROM accesos WHERE persona_id = ?", id);
  await ejecutar("DELETE FROM sesiones WHERE persona_id = ?", id);
}
export async function entrarConGoogle(g: DeGoogle): Promise<number> {
  return tx(async () => {
    const ya = await una<{ id: number }>("SELECT id FROM personas WHERE google = ?", g.sub);
    if (ya) return ya.id;
    const p = await una<{ id: number; verificado: number; google: string | null }>("SELECT id, verificado, google FROM personas WHERE correo = ?", g.correo);
    if (!p) {
      const n = g.nombre.trim().slice(0, 80);
      return crearPersona({ correo: g.correo, nombre: n.length > 1 ? n : `Persona ${g.correo[0]}`, clave: null, verificado: true, google: g.sub });
    }
    if (!g.seguro || p.google) throw new Aviso("Ese correo ya tiene cuenta. Entra con tu contraseña o pide un código.");
    // Si nadie había verificado ese correo, su contraseña pudo ponerla otra persona: se anula.
    if (!p.verificado) {
      await cerrarTodo(p.id);
      await ejecutar("UPDATE personas SET clave = NULL WHERE id = ?", p.id);
    }
    await ejecutar("UPDATE personas SET google = ?, verificado = 1 WHERE id = ?", g.sub, p.id);
    return p.id;
  });
}
/** Lo que falta para el badge de perfil completo. */
export const faltaEnPerfil = (p: Persona) =>
  ([["foto", p.foto], ["a qué te dedicas", p.ocupacion], ["departamento", p.ciudad], ["fecha de nacimiento", p.nacimiento]] as const).filter(([, v]) => !v).map(([k]) => k);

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
  if (!await verAcceso(t)) throw new Aviso("El enlace ya se usó o venció. Pide otro al equipo.");
  const hash = await cifrar(clave);
  return tx(async () => {
    const p = await verAcceso(t);
    if (!p) throw new Aviso("El enlace ya se usó o venció. Pide otro al equipo.");
    // El enlace lo entrega un administrador en mano: vale como verificación.
    await ejecutar("UPDATE personas SET clave = ?, verificado = 1 WHERE id = ?", hash, p.id);
    await cerrarTodo(p.id);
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
