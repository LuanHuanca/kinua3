import { anotar, comunidadesDe } from "@/lib/cuentas";
import { reporte } from "@/lib/juego";
import { yo } from "@/lib/sesion";
import { celda, horaLocal } from "@/lib/util";
export async function GET(req: Request) {
  const p = await yo();
  const todas = p ? await comunidadesDe(p, "organizar") : [];
  if (!p || !todas.length) return new Response("Sin permiso", { status: 403 });
  const q = new URL(req.url).searchParams, anio = /^20\d\d$/.test(q.get("anio") ?? "") ? q.get("anio")! : horaLocal().slice(0, 4);
  const pedida = Number(q.get("comunidad")), ids = todas.filter((c) => !pedida || c.id === pedida).map((c) => c.id);
  const filas = (await reporte(ids, anio)).map((f) => [f.nombre, f.correo, f.eventos, f.charlas, f.retos, f.xp, f.primera, f.ultima, f.nuevo ? "sí" : "no"]);
  await anotar(p.id, "descarga reporte", anio);
  const csv = [["Nombre", "Correo", "Eventos", "Charlas", "Retos", "XP", "Primera vez", "Última vez", "Nueva este año"], ...filas].map((f) => f.map(celda).join(",")).join("\r\n");
  // La marca inicial hace que Excel lea bien las tildes.
  return new Response("\uFEFF" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="kinua-${anio}.csv"`, "Cache-Control": "private, no-store" } });
}
