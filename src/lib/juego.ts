import { randomInt } from "node:crypto";
import { ejecutar, insertar, lista, todas, tx, una } from "./db.ts";
import { anotar, limitar } from "./cuentas.ts";
import { Aviso, ahoraISO, horaLocal, normalizar, sumarMin } from "./util.ts";

export const PUNTOS = { checkin: 50, charla: 20, evaluacion: 10, voluntario: 80, speaker: 100 } as const;
/** Topes de los retos: asistir siempre tiene que valer más. */
export const TOPE_EVENTO = 60;
export const TOPE_FUERA_MES = 40;

export const NIVELES = [
  { nombre: "Semilla", xp: 0 }, { nombre: "Brote", xp: 200 }, { nombre: "Planta", xp: 600 },
  { nombre: "Panoja", xp: 1200 }, { nombre: "Cosecha", xp: 2000 },
] as const;
export function nivelDe(xp: number) {
  const i = NIVELES.findLastIndex((n) => xp >= n.xp);
  const actual = NIVELES[Math.max(0, i)]!;
  const siguiente = NIVELES[Math.max(0, i) + 1];
  const avance = siguiente ? Math.round(((xp - actual.xp) / (siguiente.xp - actual.xp)) * 100) : 100;
  return { nombre: actual.nombre, siguiente, avance: Math.max(0, avance) };
}

export type Evento = {
  id: number; comunidad_id: number; titulo: string; descripcion: string; lugar: string; enlace: string;
  inicio: string; fin: string; color: string; publicado: number; comunidad: string; zona: string; borrado: number;
};
const SQL_EVENTO = `SELECT e.*, c.nombre comunidad, c.zona, (e.borrado_en IS NOT NULL OR c.borrado_en IS NOT NULL) borrado
  FROM eventos e JOIN comunidades c ON c.id = e.comunidad_id`;
export const evento = (id: number) => una<Evento>(`${SQL_EVENTO} WHERE e.id = ?`, id);
export const eventosPublicados = () => todas<Evento>(`${SQL_EVENTO} WHERE e.publicado = 1 AND e.borrado_en IS NULL AND c.borrado_en IS NULL ORDER BY e.inicio DESC`);
export const eventosDeComunidad = (id: number) => todas<Evento>(`${SQL_EVENTO} WHERE e.comunidad_id = ? AND e.borrado_en IS NULL ORDER BY e.inicio DESC`, id);

/** El check-in abre 3 horas antes y cierra 2 después. */
export function enCurso(e: Pick<Evento, "inicio" | "fin" | "zona">, ahora = horaLocal(e.zona)) {
  return ahora >= sumarMin(e.inicio, -180) && ahora <= sumarMin(e.fin, 120);
}

export type Charla = { id: number; evento_id: number; titulo: string; ponente: string; inicio: string; fin: string; qr: string };
export type Reto = {
  id: number; comunidad_id: number; evento_id: number | null; titulo: string; descripcion: string;
  tipo: "foto" | "enlace" | "codigo" | "pregunta"; respuesta: string; puntos: number; momento: "evento" | "fuera";
  abre: string; cierra: string; comunidad: string; zona: string; evento: string | null; publicado: number | null; borrado: number;
};
const SQL_RETO = `SELECT r.*, c.nombre comunidad, c.zona, e.titulo evento, e.publicado,
  (r.borrado_en IS NOT NULL OR c.borrado_en IS NOT NULL OR e.borrado_en IS NOT NULL) borrado FROM retos r
  JOIN comunidades c ON c.id = r.comunidad_id LEFT JOIN eventos e ON e.id = r.evento_id`;
export const reto = (id: number) => una<Reto>(`${SQL_RETO} WHERE r.id = ?`, id);
/** Incluye los borrados, para que cada persona siga viendo los que hizo. */
export const retosVisibles = () =>
  todas<Reto>(`${SQL_RETO} WHERE r.evento_id IS NULL OR e.publicado = 1 ORDER BY r.cierra`);
export const retosDeComunidad = (id: number) => todas<Reto>(`${SQL_RETO} WHERE r.comunidad_id = ? AND r.borrado_en IS NULL ORDER BY r.cierra DESC`, id);
export function estadoReto(r: Pick<Reto, "abre" | "cierra" | "zona"> & { borrado?: number }, ahora = horaLocal(r.zona)) {
  return r.borrado ? "cerrado" : ahora < r.abre ? "pronto" : ahora > r.cierra ? "cerrado" : "abierto";
}

/* ── Libro de puntos ── */

type Premio = {
  persona: number; comunidad: number; evento?: number | null; accion: string; referencia: string | number;
  puntos: number; motivo: string; por?: number | null; zona: string;
};
/** Suma puntos una sola vez por acción y referencia. Devuelve lo sumado (0 si ya estaba). */
export async function premiar(p: Premio): Promise<number> {
  const { cambios } = await ejecutar(
    `INSERT INTO movimientos (persona_id,comunidad_id,evento_id,accion,referencia,xp,saldo,motivo,dia,creado_por,creado_en)
     VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT (persona_id,accion,referencia) DO NOTHING`,
    p.persona, p.comunidad, p.evento ?? null, p.accion, String(p.referencia), p.puntos, p.puntos, p.motivo,
    horaLocal(p.zona).slice(0, 10), p.por ?? null, ahoraISO());
  return cambios ? p.puntos : 0;
}

export const saldoEn = async (persona: number, comunidad: number) =>
  (await una<{ s: number }>("SELECT coalesce(sum(saldo),0) s FROM movimientos WHERE persona_id = ? AND comunidad_id = ?", persona, comunidad))!.s;
export const saldos = (persona: number) =>
  todas<{ id: number; nombre: string; saldo: number }>(
    `SELECT c.id, c.nombre, sum(m.saldo) saldo FROM movimientos m JOIN comunidades c ON c.id = m.comunidad_id
     WHERE m.persona_id = ? GROUP BY c.id ORDER BY saldo DESC`, persona);
export const xpDelAnio = async (persona: number, anio: string) =>
  (await una<{ s: number }>("SELECT coalesce(sum(xp),0) s FROM movimientos WHERE persona_id = ? AND dia BETWEEN ? AND ?", persona, `${anio}-01-01`, `${anio}-12-31`))!.s;

/** Si la persona ya pasó por la comunidad. Sin esto, dar un punto serviría para ver el correo de cualquiera. */
export const conocida = async (persona: number, comunidad: number) =>
  !!await una("SELECT 1 FROM participaciones x JOIN eventos e ON e.id = x.evento_id WHERE x.persona_id = ?1 AND e.comunidad_id = ?2 UNION ALL SELECT 1 FROM movimientos WHERE persona_id = ?1 AND comunidad_id = ?2 LIMIT 1", persona, comunidad);

/* ── Asistencia ── */

export type Resultado = { nuevo: boolean; puntos: number; badges: string[] };

async function premiarPapel(persona: number, e: Evento, papel: string, por: number | null): Promise<number> {
  if (papel !== "voluntario" && papel !== "speaker") return 0;
  return await premiar({
    persona, comunidad: e.comunidad_id, evento: e.id, accion: papel, referencia: e.id, puntos: PUNTOS[papel],
    motivo: `${papel === "speaker" ? "Speaker" : "Voluntario"} en ${e.titulo}`, por, zona: e.zona,
  });
}

/** Check-in hecho por el equipo. `forzar` permite registrar a mano fuera de horario. */
export async function hacerCheckin(persona: number, eventoId: number, por: number | null, o: { papel?: string; forzar?: boolean } = {}): Promise<Resultado> {
  return tx(async () => {
    const e = await evento(eventoId);
    if (!e || e.borrado) throw new Aviso("Ese evento no existe.");
    if (!o.forzar && !enCurso(e)) throw new Aviso("El check-in abre 3 horas antes del evento y cierra 2 horas después.");
    if (o.forzar && horaLocal(e.zona) < sumarMin(e.inicio, -180)) throw new Aviso("Ese evento todavía no empezó.");
    const papel = o.papel ?? "asistente";
    const { cambios } = await ejecutar(
      "INSERT INTO participaciones VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING", persona, eventoId, papel, ahoraISO(), por);
    if (!cambios) return { nuevo: false, puntos: 0, badges: [] };
    let puntos = await premiar({
      persona, comunidad: e.comunidad_id, evento: e.id, accion: "checkin", referencia: e.id,
      puntos: PUNTOS.checkin, motivo: `Asististe a ${e.titulo}`, por, zona: e.zona,
    });
    puntos += await premiarPapel(persona, e, papel, por);
    return { nuevo: true, puntos, badges: await evaluarBadges(persona) };
  });
}

export async function cambiarPapel(persona: number, eventoId: number, papel: "asistente" | "voluntario" | "speaker", por: number) {
  await tx(async () => {
    const e = await evento(eventoId);
    const { cambios } = await ejecutar("UPDATE participaciones SET papel = ? WHERE persona_id = ? AND evento_id = ?", papel, persona, eventoId);
    if (!e || !cambios) throw new Aviso("Esa persona todavía no hizo check-in.");
    // Si el papel anterior ya se pagó por error, se compensa y se puede volver a dar.
    for (const m of await todas<{ id: number; accion: string; xp: number }>(
      `SELECT id, accion, xp FROM movimientos WHERE persona_id = ? AND evento_id = ? AND accion IN ('voluntario','speaker') AND accion <> ? AND referencia = ?`,
      persona, eventoId, papel, String(eventoId))) {
      await premiar({ persona, comunidad: e.comunidad_id, evento: e.id, accion: "correccion", referencia: m.id, puntos: -m.xp, motivo: "Corrección de papel en el evento", por, zona: e.zona });
      await ejecutar("UPDATE movimientos SET referencia = ? WHERE id = ?", `${eventoId}#${m.id}`, m.id);
    }
    await premiarPapel(persona, e, papel, por);
    await evaluarBadges(persona);
  });
}

export async function charlaPorQr(qr: string) {
  return una<Charla & { evento: string; publicado: number }>(
    `SELECT ch.*, e.titulo evento, e.publicado FROM charlas ch JOIN eventos e ON e.id = ch.evento_id JOIN comunidades c ON c.id = e.comunidad_id
     WHERE ch.qr = ? AND ch.borrado_en IS NULL AND e.borrado_en IS NULL AND c.borrado_en IS NULL`, qr.trim().toUpperCase());
}

/** El QR de una charla vale desde 10 minutos antes hasta 15 después. */
export async function asistirCharla(persona: number, qr: string, ahora?: string): Promise<Resultado & { charla: Charla }> {
  await limitar(`qr:${persona}`, 30, 10);
  return tx(async () => {
    const ch = await charlaPorQr(qr);
    if (!ch || !ch.publicado) throw new Aviso("Ese código no existe. Revisa las letras.");
    const e = (await evento(ch.evento_id))!;
    const t = ahora ?? horaLocal(e.zona);
    const ya = await una("SELECT 1 FROM asistencias_charla WHERE persona_id = ? AND charla_id = ?", persona, ch.id);
    if (ya) return { nuevo: false, puntos: 0, badges: [], charla: ch };
    if (!await una("SELECT 1 FROM participaciones WHERE persona_id = ? AND evento_id = ?", persona, e.id))
      throw new Aviso("Primero haz tu check-in: muestra tu QR al equipo en la puerta.");
    if (t < sumarMin(ch.inicio, -10)) throw new Aviso("Esta charla todavía no empieza.");
    if (t > sumarMin(ch.fin, 15)) throw new Aviso("El código de esta charla ya venció.");
    await ejecutar("INSERT INTO asistencias_charla VALUES (?,?,?)", persona, ch.id, ahoraISO());
    const puntos = await premiar({
      persona, comunidad: e.comunidad_id, evento: e.id, accion: "charla", referencia: ch.id,
      puntos: PUNTOS.charla, motivo: `Charla: ${ch.titulo}`, zona: e.zona,
    });
    // Ningún badge depende de las charlas. Llave propia: toda la sala escanea a la vez.
    return { nuevo: true, puntos, badges: [], charla: ch };
  }, `persona:${persona}`);
}

export async function evaluarCharla(persona: number, charlaId: number, nota: number, comentario: string): Promise<Resultado> {
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) throw new Aviso("Elige de 1 a 5 estrellas.");
  return tx(async () => {
    const ch = await una<Charla>("SELECT * FROM charlas WHERE id = ?", charlaId);
    if (!ch || !await una("SELECT 1 FROM asistencias_charla WHERE persona_id = ? AND charla_id = ?", persona, charlaId))
      throw new Aviso("Solo puedes evaluar charlas a las que asististe.");
    const e = (await evento(ch.evento_id))!;
    await ejecutar(`INSERT INTO evaluaciones VALUES (?,?,?,?,?)
      ON CONFLICT (persona_id,charla_id) DO UPDATE SET nota = excluded.nota, comentario = excluded.comentario`,
      persona, charlaId, nota, comentario.trim().slice(0, 500), ahoraISO());
    const puntos = await premiar({
      persona, comunidad: e.comunidad_id, evento: e.id, accion: "evaluacion", referencia: ch.id,
      puntos: PUNTOS.evaluacion, motivo: `Evaluaste: ${ch.titulo}`, zona: e.zona,
    });
    return { nuevo: puntos > 0, puntos, badges: await evaluarBadges(persona) };
  });
}

/* ── Retos ── */

export type Envio = {
  id: number; persona_id: number; reto_id: number; texto: string; enlace: string; foto: string | null; foto_hash: string | null;
  compartir: number; estado: "pendiente" | "aprobado" | "rechazado"; motivo: string; creado_en: string; revisado_en: string | null;
};
export const envioDe = (persona: number, retoId: number) => una<Envio>("SELECT * FROM envios WHERE persona_id = ? AND reto_id = ?", persona, retoId);

/** Comprueba que se pueda enviar, antes de procesar una foto. */
export async function revisarEnvioPosible(persona: number, r: Reto) {
  if (r.evento_id && !r.publicado) throw new Aviso("Ese reto no existe.");
  if (estadoReto(r) !== "abierto") throw new Aviso("Este reto no está abierto.");
  if (r.momento === "evento" && !await una("SELECT 1 FROM participaciones WHERE persona_id = ? AND evento_id = ?", persona, r.evento_id))
    throw new Aviso("Este reto es para quienes hicieron check-in en el evento.");
  const previo = await envioDe(persona, r.id);
  if (previo?.estado === "aprobado") throw new Aviso("Ya completaste este reto.");
  if (previo?.estado === "pendiente") throw new Aviso("Ya lo enviaste. El equipo lo está revisando.");
  return previo;
}

export async function enviarReto(persona: number, retoId: number, d: { texto?: string; enlace?: string; foto?: string; hash?: string; compartir?: boolean }): Promise<Resultado & { estado: string }> {
  const r = await reto(retoId);
  if (!r) throw new Aviso("Ese reto no existe.");
  const automatico = r.tipo === "codigo" || r.tipo === "pregunta";
  // Fuera de la transacción de abajo: un fallo también tiene que contar.
  if (automatico) {
    await revisarEnvioPosible(persona, r);
    await limitar(`reto:${persona}:${r.id}`, 5, 60);
  }
  return tx(async () => {
    const previo = await revisarEnvioPosible(persona, r);
    const texto = (d.texto ?? "").trim().slice(0, 1000);
    if (automatico && normalizar(texto) !== normalizar(r.respuesta)) throw new Aviso("No es la respuesta. Tienes 5 intentos por hora.");
    if (r.tipo === "foto" && !d.foto) throw new Aviso("Elige una foto.");
    let enlace = "";
    if (r.tipo === "enlace") {
      enlace = urlSegura(d.enlace ?? "");
      if (!enlace) throw new Aviso("Pega un enlace completo, que empiece con https://");
    }
    if (previo) await ejecutar("DELETE FROM envios WHERE id = ?", previo.id);
    // Los automáticos no van al muro: publicarían la respuesta.
    const id = await insertar(
      "INSERT INTO envios (persona_id,reto_id,texto,enlace,foto,foto_hash,compartir,estado,creado_en) VALUES (?,?,?,?,?,?,?,'pendiente',?)",
      persona, r.id, automatico ? "" : texto, enlace, d.foto ?? null, d.hash ?? null, !automatico && d.compartir ? 1 : 0, ahoraISO());
    if (!automatico) return { nuevo: true, puntos: 0, badges: [] as string[], estado: "pendiente" };
    return { ...await aprobar(id, null), estado: "aprobado" };
  });
}

async function aprobar(envioId: number, por: number | null): Promise<Resultado> {
  const x = (await una<Envio>("SELECT * FROM envios WHERE id = ?", envioId))!;
  const r = (await reto(x.reto_id))!;
  const { cambios } = await ejecutar("UPDATE envios SET estado='aprobado', motivo='', revisor_id=?, revisado_en=? WHERE id=? AND estado='pendiente'", por, ahoraISO(), envioId);
  if (!cambios) throw new Aviso("Ese envío ya fue revisado.");
  const fuera = r.momento === "fuera";
  const mes = horaLocal(r.zona).slice(0, 7);
  const usados = fuera
    ? (await una<{ s: number }>("SELECT coalesce(sum(xp),0) s FROM movimientos WHERE persona_id=? AND accion='reto_fuera' AND substr(dia,1,7)=?", x.persona_id, mes))!.s
    : (await una<{ s: number }>("SELECT coalesce(sum(xp),0) s FROM movimientos WHERE persona_id=? AND accion='reto' AND evento_id=?", x.persona_id, r.evento_id))!.s;
  const puntos = await premiar({
    persona: x.persona_id, comunidad: r.comunidad_id, evento: r.evento_id, accion: fuera ? "reto_fuera" : "reto", referencia: r.id,
    puntos: Math.max(0, Math.min(r.puntos, (fuera ? TOPE_FUERA_MES : TOPE_EVENTO) - usados)), motivo: `Reto: ${r.titulo}`, por, zona: r.zona,
  });
  return { nuevo: true, puntos, badges: await evaluarBadges(x.persona_id) };
}

export async function revisar(envioId: number, por: number, aprobado: boolean, motivo = ""): Promise<Resultado> {
  return tx(async () => {
    if ((await una<Envio>("SELECT * FROM envios WHERE id = ?", envioId))?.persona_id === por) throw new Aviso("No puedes revisar tu propio envío.");
    if (aprobado) return await aprobar(envioId, por);
    const m = motivo.trim().slice(0, 300);
    if (!m) throw new Aviso("Escribe el motivo, para que la persona sepa qué corregir.");
    const { cambios } = await ejecutar("UPDATE envios SET estado='rechazado', motivo=?, revisor_id=?, revisado_en=? WHERE id=? AND estado='pendiente'", m, por, ahoraISO(), envioId);
    if (!cambios) throw new Aviso("Ese envío ya fue revisado.");
    return { nuevo: true, puntos: 0, badges: [] };
  });
}

export function urlSegura(t: string): string {
  try {
    const u = new URL(t.trim());
    return (u.protocol === "https:" || u.protocol === "http:") && !u.username && u.href.length <= 500 ? u.href : "";
  } catch {
    return "";
  }
}

/* ── Swag ── */

export async function canjear(persona: number, articuloId: number, por: number): Promise<{ articulo: string; queda: number }> {
  return tx(async () => {
    const a = await una<{ id: number; comunidad_id: number; nombre: string; costo: number; existencias: number; zona: string }>(
      "SELECT a.*, c.zona FROM articulos a JOIN comunidades c ON c.id = a.comunidad_id WHERE a.id = ? AND a.borrado_en IS NULL AND c.borrado_en IS NULL", articuloId);
    if (!a) throw new Aviso("Ese artículo no existe.");
    if (persona === por) throw new Aviso("Otra persona del equipo tiene que entregarte el swag.");
    if (a.existencias < 1) throw new Aviso(`Ya no queda: ${a.nombre}.`);
    const saldo = await saldoEn(persona, a.comunidad_id);
    if (saldo < a.costo) throw new Aviso(`Le faltan ${a.costo - saldo} puntos para ${a.nombre}.`);
    await ejecutar("UPDATE articulos SET existencias = existencias - 1 WHERE id = ?", a.id);
    const id = await insertar("INSERT INTO canjes (persona_id,articulo_id,costo,entregado_por,en) VALUES (?,?,?,?,?)", persona, a.id, a.costo, por, ahoraISO());
    await ejecutar(
      "INSERT INTO movimientos (persona_id,comunidad_id,accion,referencia,xp,saldo,motivo,dia,creado_por,creado_en) VALUES (?,?,'canje',?,0,?,?,?,?,?)",
      persona, a.comunidad_id, String(id), -a.costo, `Canje: ${a.nombre}`, horaLocal(a.zona).slice(0, 10), por, ahoraISO());
    return { articulo: a.nombre, queda: saldo - a.costo };
  });
}

/* ── Badges ── */

export type Badge = { id: number; clave: string; nombre: string; descripcion: string; icono: string; color: string; comunidad_id: number | null; hasta: string | null; en?: string | null };
/** Se puede ganar hoy: ni borrado ni fuera de plazo. Lleva la fecha de hoy como dato. */
export const VIGENTE = "b.borrado_en IS NULL AND (b.hasta IS NULL OR b.hasta >= ?)";
export const hoy = () => horaLocal().slice(0, 10);

/** La racha más larga de eventos seguidos en una misma comunidad. */
async function racha(persona: number): Promise<number> {
  const filas = await todas<{ c: number; fue: number }>(
    `SELECT e.comunidad_id c, p.persona_id IS NOT NULL fue FROM eventos e
     LEFT JOIN participaciones p ON p.evento_id = e.id AND p.persona_id = ?
     WHERE e.publicado = 1 AND EXISTS (SELECT 1 FROM participaciones x WHERE x.evento_id = e.id)
     ORDER BY e.comunidad_id, e.inicio`, persona);
  let mejor = 0, n = 0, c = -1;
  for (const f of filas) {
    if (f.c !== c) { c = f.c; n = 0; }
    n = f.fue ? n + 1 : 0;
    mejor = Math.max(mejor, n);
  }
  return mejor;
}

/** Las claves de los badges automáticos que le corresponden. */
async function logrosDe(persona: number): Promise<string[]> {
  const n = (await una<Record<"perfil" | "eventos" | "comunidades" | "evals" | "fotos" | "fuera" | "speaker" | "voluntario", number>>(
    `SELECT
      CASE WHEN p.foto IS NOT NULL AND p.ocupacion <> '' AND p.ciudad <> '' AND p.nacimiento IS NOT NULL THEN 1 ELSE 0 END perfil,
      (SELECT count(*) FROM participaciones WHERE persona_id = p.id) eventos,
      (SELECT count(DISTINCT e.comunidad_id) FROM participaciones x JOIN eventos e ON e.id = x.evento_id WHERE x.persona_id = p.id) comunidades,
      (SELECT count(*) FROM evaluaciones WHERE persona_id = p.id) evals,
      (SELECT count(*) FROM envios WHERE persona_id = p.id AND estado='aprobado' AND foto IS NOT NULL) fotos,
      (SELECT count(*) FROM envios x JOIN retos r ON r.id = x.reto_id WHERE x.persona_id = p.id AND x.estado='aprobado' AND r.momento='fuera') fuera,
      (SELECT count(*) FROM participaciones WHERE persona_id = p.id AND papel='speaker') speaker,
      (SELECT count(*) FROM participaciones WHERE persona_id = p.id AND papel='voluntario') voluntario
     FROM personas p WHERE p.id = ?`, persona))!;
  const logros: Record<string, boolean> = {
    "perfil-completo": !!n.perfil, "primera-vez": n.eventos >= 1, constante: n.eventos >= 3 && await racha(persona) >= 3, "cinco-eventos": n.eventos >= 5,
    "diez-eventos": n.eventos >= 10, explorador: n.comunidades >= 2, "buen-oido": n.evals >= 10, reportero: n.fotos >= 5,
    "mas-alla": n.fuera >= 3, speaker: n.speaker >= 1, "manos-a-la-obra": n.voluntario >= 1,
  };
  return Object.keys(logros).filter((k) => logros[k]);
}
const huecos = (x: string[]) => x.map(() => "?").join(",");
/** Da los badges automáticos que falten. Devuelve los nombres de los nuevos. */
export async function evaluarBadges(persona: number): Promise<string[]> {
  const claves = await logrosDe(persona);
  if (!claves.length) return [];
  const nuevos = await todas<{ badge_id: number }>(
    `INSERT INTO badges_persona SELECT CAST(? AS INTEGER), b.id, NULL, ? FROM badges b WHERE b.clave IN (${huecos(claves)}) AND ${VIGENTE} ON CONFLICT DO NOTHING RETURNING badge_id`,
    persona, ahoraISO(), ...claves, hoy());
  if (!nuevos.length) return [];
  return (await todas<{ nombre: string }>(`SELECT nombre FROM badges WHERE id IN (${lista(nuevos.map((x) => x.badge_id))}) ORDER BY orden, id`)).map((x) => x.nombre);
}
/** Al borrar los ejemplos: quita solo los automáticos que ya no le corresponden y respeta la fecha de los demás. */
export async function repasarBadges(persona: number) {
  const claves = await logrosDe(persona);
  await ejecutar(`DELETE FROM badges_persona WHERE persona_id = ? AND dado_por IS NULL AND badge_id IN (SELECT id FROM badges WHERE comunidad_id IS NULL AND clave NOT IN (${huecos(claves) || "''"}))`, persona, ...claves);
}

/** Los ganados primero, aunque ya no se den; de los pendientes, solo los automáticos vigentes. */
export const badgesDe = (persona: number) =>
  todas<Badge>(
    `SELECT b.*, bp.en FROM badges b LEFT JOIN badges_persona bp ON bp.badge_id = b.id AND bp.persona_id = ?
     WHERE bp.en IS NOT NULL OR (b.comunidad_id IS NULL AND ${VIGENTE}) ORDER BY bp.en IS NULL, b.orden, b.id`, persona, hoy());

export async function darBadge(persona: number, badgeId: number, por: number) {
  if (!await una(`SELECT 1 FROM badges b WHERE b.id = ? AND ${VIGENTE}`, badgeId, hoy())) throw new Aviso("Ese badge ya no se entrega.");
  const { cambios } = await ejecutar("INSERT INTO badges_persona VALUES (?,?,?,?) ON CONFLICT DO NOTHING", persona, badgeId, por, ahoraISO());
  if (!cambios) throw new Aviso("Esa persona ya tiene este badge.");
  await anotar(por, "badge", `persona ${persona}, badge ${badgeId}`);
}

/* ── Ranking y muro ── */

const SIN_EQUIPO = "p.es_admin = 0 AND NOT EXISTS (SELECT 1 FROM membresias m WHERE m.persona_id = p.id AND m.rol = 'organizador')";

export type Puesto = { id: number; nombre: string; slug: string | null; foto: string | null; xp: number; eventos: number; puesto: number };
/** Solo quien aceptó aparecer. Con alias no se muestra ni la foto ni el perfil. */
export async function ranking(f: { anio: string; mes?: string; comunidad?: number; evento?: number }, limite = 100): Promise<Puesto[]> {
  return todas<Puesto>(
    `SELECT p.id, CASE WHEN p.alias <> '' THEN p.alias ELSE p.nombre END nombre,
       CASE WHEN p.alias = '' AND p.publico = 1 THEN p.slug END slug, CASE WHEN p.alias = '' THEN p.foto END foto,
       sum(m.xp) xp, count(CASE WHEN m.accion = 'checkin' THEN 1 END) eventos,
       rank() OVER (ORDER BY sum(m.xp) DESC) puesto
     FROM movimientos m JOIN personas p ON p.id = m.persona_id
     WHERE p.en_ranking = 1 AND ${SIN_EQUIPO} AND (CAST(?1 AS INTEGER) IS NOT NULL OR m.dia BETWEEN ?2 AND ?3)
       AND (CAST(?1 AS INTEGER) IS NULL OR m.evento_id = CAST(?1 AS INTEGER)) AND (CAST(?4 AS INTEGER) IS NULL OR m.comunidad_id = CAST(?4 AS INTEGER))
     GROUP BY p.id HAVING sum(m.xp) > 0 ORDER BY xp DESC, eventos DESC, nombre LIMIT ?5`,
    f.evento ?? null, f.mes ? `${f.mes}-01` : `${f.anio}-01-01`, f.mes ? `${f.mes}-31` : `${f.anio}-12-31`, f.comunidad ?? null, limite);
}

/* ── Sorteos ── */

/** Quien hizo check-in, sin el equipo organizador ni quien ya salió en este evento. */
export const participantesSorteo = (eventoId: number) => todas<{ id: number; nombre: string }>(
  `SELECT p.id, p.nombre FROM participaciones x JOIN personas p ON p.id = x.persona_id
   WHERE x.evento_id = ?1 AND ${SIN_EQUIPO} AND NOT EXISTS (SELECT 1 FROM sorteos s WHERE s.evento_id = ?1 AND s.persona_id = p.id) ORDER BY p.id`, eventoId);
export const sorteosDe = (eventoId: number) => todas<{ id: number; nombre: string; premio: string; ausente: number }>(
  "SELECT s.id, p.nombre, s.premio, s.ausente FROM sorteos s JOIN personas p ON p.id = s.persona_id WHERE s.evento_id = ? ORDER BY s.id DESC", eventoId);

/** `visto`: cuántos sorteos mostraba la pantalla. Si ya hubo otro, no se sortea dos veces por un doble toque. */
export async function sortear(eventoId: number, premio: string, visto: number, por: number): Promise<{ nombre: string; premio: string }> {
  return tx(async () => {
    if ((await sorteosDe(eventoId)).length !== visto) throw new Aviso("Ya se hizo otro sorteo. Mira los resultados y vuelve a intentar.");
    const gente = await participantesSorteo(eventoId);
    if (!gente.length) throw new Aviso("No queda nadie para sortear.");
    const g = gente[randomInt(gente.length)]!;
    await ejecutar("INSERT INTO sorteos (evento_id,persona_id,premio,hecho_por,en) VALUES (?,?,?,?,?)", eventoId, g.id, premio, por, ahoraISO());
    await anotar(por, "sorteo", `evento ${eventoId}, persona ${g.id}: ${premio}`);
    return { nombre: g.nombre, premio };
  });
}

export type Publicacion = {
  id: number; texto: string; enlace: string; foto: string | null; revisado_en: string; persona: string; persona_id: number; slug: string | null; avatar: string | null;
  reto: string; reto_id: number; comunidad: string; aplausos: number; mio: number;
};
export async function muro(yo: number, o: { reto?: number; antes?: number } = {}, limite = 20): Promise<Publicacion[]> {
  return todas<Publicacion>(
    `SELECT x.id, x.texto, x.enlace, x.foto, x.revisado_en, p.nombre persona, p.id persona_id, CASE WHEN p.publico = 1 THEN p.slug END slug, p.foto avatar,
       r.titulo reto, r.id reto_id, c.nombre comunidad,
       (SELECT count(*) FROM aplausos WHERE envio_id = x.id) aplausos,
       EXISTS (SELECT 1 FROM aplausos WHERE envio_id = x.id AND persona_id = ?1) mio
     FROM envios x JOIN personas p ON p.id = x.persona_id JOIN retos r ON r.id = x.reto_id JOIN comunidades c ON c.id = r.comunidad_id LEFT JOIN eventos e ON e.id = r.evento_id
     WHERE x.estado = 'aprobado' AND x.compartir = 1 AND r.borrado_en IS NULL AND c.borrado_en IS NULL AND e.borrado_en IS NULL AND (CAST(?2 AS INTEGER) IS NULL OR r.id = CAST(?2 AS INTEGER)) AND (CAST(?3 AS INTEGER) IS NULL OR x.id < CAST(?3 AS INTEGER))
     ORDER BY x.id DESC LIMIT ?4`, yo, o.reto ?? null, o.antes ?? null, limite);
}

/* ── Reporte ── */

export type FilaReporte = { id: number; nombre: string; correo: string; eventos: number; charlas: number; retos: number; xp: number; primera: string | null; ultima: string | null; nuevo: number };
export async function reporte(comunidades: number[], anio: string): Promise<FilaReporte[]> {
  const ids = lista(comunidades);
  return todas<FilaReporte>(
    `WITH m AS (SELECT * FROM movimientos WHERE comunidad_id IN (${ids}) AND dia BETWEEN ?1 AND ?2),
     f AS (SELECT x.persona_id, e.inicio FROM participaciones x JOIN eventos e ON e.id = x.evento_id
           WHERE e.comunidad_id IN (${ids})),
     r AS (SELECT p.id, p.nombre, p.correo,
       (SELECT count(*) FROM f WHERE persona_id = p.id AND substr(inicio,1,4) = ?3) eventos,
       count(CASE WHEN m.accion='charla' THEN 1 END) charlas, count(CASE WHEN m.accion IN ('reto','reto_fuera') THEN 1 END) retos,
       coalesce(sum(m.xp),0) xp,
       (SELECT substr(min(inicio),1,10) FROM f WHERE persona_id = p.id) primera,
       (SELECT substr(max(inicio),1,10) FROM f WHERE persona_id = p.id AND substr(inicio,1,4) <= ?3) ultima,
       (SELECT CASE WHEN substr(min(inicio),1,4) = ?3 THEN 1 ELSE 0 END FROM f WHERE persona_id = p.id) nuevo, count(m.id) movs
     FROM personas p LEFT JOIN m ON m.persona_id = p.id
     GROUP BY p.id)
     SELECT id, nombre, correo, eventos, charlas, retos, xp, primera, ultima, nuevo FROM r
     WHERE movs > 0 OR eventos > 0 ORDER BY xp DESC, eventos DESC, nombre`,
    `${anio}-01-01`, `${anio}-12-31`, anio);
}
