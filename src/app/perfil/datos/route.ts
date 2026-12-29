import { todas } from "@/lib/db";
import { yo } from "@/lib/sesion";
export async function GET() {
  const p = await yo();
  if (!p) return new Response("Sin sesión", { status: 401 });
  const datos = {
    cuenta: p,
    eventos: await todas("SELECT e.titulo, e.inicio, x.papel, x.checkin_en FROM participaciones x JOIN eventos e ON e.id = x.evento_id WHERE x.persona_id = ?", p.id),
    charlas: await todas("SELECT c.titulo, a.en FROM asistencias_charla a JOIN charlas c ON c.id = a.charla_id WHERE a.persona_id = ?", p.id),
    evaluaciones: await todas("SELECT c.titulo, v.nota, v.comentario, v.en FROM evaluaciones v JOIN charlas c ON c.id = v.charla_id WHERE v.persona_id = ?", p.id),
    retos: await todas("SELECT r.titulo, x.texto, x.enlace, x.foto, x.compartir, x.estado, x.motivo, x.creado_en FROM envios x JOIN retos r ON r.id = x.reto_id WHERE x.persona_id = ?", p.id),
    puntos: await todas("SELECT dia, motivo, xp, saldo FROM movimientos WHERE persona_id = ?", p.id),
    sorteos: await todas("SELECT e.titulo, s.premio, s.ausente, s.en FROM sorteos s JOIN eventos e ON e.id = s.evento_id WHERE s.persona_id = ?", p.id),
    badges: await todas("SELECT b.nombre, x.en FROM badges_persona x JOIN badges b ON b.id = x.badge_id WHERE x.persona_id = ?", p.id),
  };
  return new Response(JSON.stringify(datos, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="mis-datos-kinua.json"', "Cache-Control": "private, no-store" } });
}
