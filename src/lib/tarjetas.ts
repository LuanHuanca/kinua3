import { type Persona } from "./cuentas.ts";
import { todas, una } from "./db.ts";
import { GRUPO } from "./grupo.ts";
import { evento, nivelDe, ranking, xpDelAnio } from "./juego.ts";
import { fechaLarga, hora, horaLocal } from "./util.ts";

/** Lo que dice una tarjeta para compartir. Todo sale de la base: nadie arma una con un logro que no tiene. */
export type Tarjeta = { rotulo: string; titulo: string; detalle: string; nombre: string; foto: string | null; icono: string; color: string; ruta: string };

const PAPEL: Record<string, string> = { asistente: "Estuve en", speaker: "Di una charla en", voluntario: "Hice voluntariado en" };
const cuantos = (n: number, uno: string) => `${n} ${uno}${n === 1 ? "" : "s"}`;

export async function tarjeta(p: Persona, tipo: string, id: number): Promise<Tarjeta | undefined> {
  const mia = { nombre: p.nombre, foto: p.foto, ruta: "/" }, anio = horaLocal().slice(0, 4);
  if (tipo === "evento" || tipo === "invitacion") {
    const e = await evento(id);
    if (!e?.publicado) return;
    const base = { ...mia, titulo: e.titulo, color: e.color, ruta: `/eventos/${e.id}` };
    if (tipo === "invitacion")
      return e.borrado || e.fin < horaLocal(e.zona) ? undefined
        : { ...base, rotulo: "Nos vemos en", icono: "teleferico", detalle: [`${fechaLarga(e.inicio)}, ${hora(e.inicio)}`, e.lugar.split(",")[0]].filter(Boolean).join(" · ") };
    const x = await una<{ papel: string }>("SELECT papel FROM participaciones WHERE persona_id = ? AND evento_id = ?", p.id, id);
    return x && { ...base, rotulo: PAPEL[x.papel]!, icono: "illimani", detalle: fechaLarga(e.inicio) };
  }
  if (tipo === "badge") {
    const b = await una<{ nombre: string; descripcion: string; icono: string; color: string }>(
      "SELECT b.nombre, b.descripcion, b.icono, b.color FROM badges b JOIN badges_persona x ON x.badge_id = b.id WHERE x.persona_id = ? AND b.id = ?", p.id, id);
    return b && { ...mia, rotulo: "Gané el badge", titulo: b.nombre, detalle: b.descripcion, icono: b.icono, color: b.color };
  }
  if (tipo === "sorteo") {
    const s = await una<{ premio: string; titulo: string }>("SELECT s.premio, e.titulo FROM sorteos s JOIN eventos e ON e.id = s.evento_id WHERE s.id = ? AND s.persona_id = ? AND s.ausente = 0", id, p.id);
    return s && { ...mia, rotulo: "Gané en el sorteo", titulo: s.premio, detalle: s.titulo, icono: "sombrero", color: "rosa" };
  }
  if (tipo === "ranking") {
    // El nombre y la foto son los del ranking: quien usa alias no se delata.
    const yo = (await ranking({ anio }, 10000)).find((x) => x.id === p.id);
    return yo && { nombre: yo.nombre, foto: yo.foto, ruta: "/", rotulo: `Ranking ${anio}`, titulo: `Voy en el puesto ${yo.puesto}`, detalle: `${yo.xp} XP · ${cuantos(yo.eventos, "evento")}`, icono: "illimani", color: "naranja" };
  }
  if (tipo === "anio") {
    const xp = await xpDelAnio(p.id, anio);
    const n = (await una<{ eventos: number; badges: number }>(
      `SELECT (SELECT count(*) FROM participaciones x JOIN eventos e ON e.id = x.evento_id WHERE x.persona_id = ?1 AND substr(e.inicio,1,4) = ?2) eventos,
        (SELECT count(*) FROM badges_persona WHERE persona_id = ?1) badges`, p.id, anio))!;
    return { ...mia, rotulo: `Mi ${anio}`, titulo: `Un año con ${GRUPO.nombre}`, detalle: `${cuantos(n.eventos, "evento")} · ${xp} XP · ${cuantos(n.badges, "badge")} · Nivel ${nivelDe(xp).nombre}`, icono: "chakana", color: "morado" };
  }
}

/** Las demás tarjetas que puede hacer esta persona: [dirección, texto]. */
export async function misTarjetas(persona: number): Promise<[string, string][]> {
  const eventos = await todas<{ id: number; titulo: string }>("SELECT e.id, e.titulo FROM participaciones x JOIN eventos e ON e.id = x.evento_id WHERE x.persona_id = ? AND e.publicado = 1 ORDER BY e.inicio DESC LIMIT 12", persona);
  const badges = await todas<{ id: number; nombre: string }>("SELECT b.id, b.nombre FROM badges_persona x JOIN badges b ON b.id = x.badge_id WHERE x.persona_id = ? ORDER BY x.en DESC LIMIT 12", persona);
  const premios = await todas<{ id: number; premio: string }>("SELECT id, premio FROM sorteos WHERE persona_id = ? AND ausente = 0 ORDER BY id DESC LIMIT 6", persona);
  const url = (tipo: string, id: number) => `/tarjeta?tipo=${tipo}&id=${id}`;
  return [["/tarjeta", "Mi año"], ["/tarjeta?tipo=ranking", "Mi puesto"],
    ...premios.map((x): [string, string] => [url("sorteo", x.id), `Sorteo: ${x.premio}`]),
    ...badges.map((x): [string, string] => [url("badge", x.id), `Badge: ${x.nombre}`]),
    ...eventos.map((x): [string, string] => [url("evento", x.id), x.titulo])];
}
