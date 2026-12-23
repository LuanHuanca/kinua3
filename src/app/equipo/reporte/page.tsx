import Link from "next/link";
import { Pestanas, Vacio } from "@/componentes/piezas";
import { todas } from "@/lib/db";
import { reporte } from "@/lib/juego";
import { exigirEquipo } from "@/lib/sesion";
import { horaLocal } from "@/lib/util";
export const metadata = { title: "Reporte anual" };
export default async function Reporte({ searchParams }: PageProps<"/equipo/reporte">) {
  const { comunidades } = await exigirEquipo("organizar");
  const q = await searchParams;
  const anio = /^20\d\d$/.test(String(q.anio)) ? String(q.anio) : horaLocal().slice(0, 4);
  const com = comunidades.find((c) => c.id === Number(q.comunidad)), orden = q.orden === "asistencia" ? "asistencia" : "xp";
  const ids = (com ? [com] : comunidades).map((c) => c.id), filas = reporte(ids, anio);
  if (orden === "asistencia") filas.sort((a, b) => b.eventos - a.eventos || b.charlas - a.charlas || b.xp - a.xp);
  const url = (o: Record<string, string>) => `/equipo/reporte?${new URLSearchParams({ anio, ...(com && { comunidad: String(com.id) }), orden, ...o })}`;
  const vinieron = filas.filter((f) => f.eventos), hace90 = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  const dejaron = vinieron.filter((f) => f.eventos >= 2 && f.ultima! < hace90);
  const eventos = todas<{ id: number; titulo: string; dia: string; n: number; nuevos: number }>(`SELECT e.id, e.titulo, substr(e.inicio,1,10) dia, count(x.persona_id) n,
    count(CASE WHEN NOT EXISTS (SELECT 1 FROM participaciones y JOIN eventos z ON z.id = y.evento_id WHERE y.persona_id = x.persona_id AND z.comunidad_id = e.comunidad_id AND z.inicio < e.inicio) AND x.persona_id IS NOT NULL THEN 1 END) nuevos
    FROM eventos e LEFT JOIN participaciones x ON x.evento_id = e.id WHERE e.comunidad_id IN (SELECT value FROM json_each(?)) AND substr(e.inicio,1,4) = ? GROUP BY e.id ORDER BY e.inicio`, JSON.stringify(ids), anio);
  const max = Math.max(1, ...eventos.map((e) => e.n));
  const este = Number(horaLocal().slice(0, 4));
  return (
    <main className="pagina ancha">
      <section className="pila"><p><Link href="/equipo">← Equipo</Link></p><h1>Reporte {anio}</h1></section>
      <Pestanas items={[este, este - 1].map((a) => [url({ anio: String(a) }), String(a)])} actual={url({})} />
      {comunidades.length > 1 && <Pestanas items={[[`/equipo/reporte?anio=${anio}&orden=${orden}`, "Todas"], ...comunidades.map((c): [string, string] => [`/equipo/reporte?anio=${anio}&comunidad=${c.id}&orden=${orden}`, c.nombre])]} actual={com ? url({}) : `/equipo/reporte?anio=${anio}&orden=${orden}`} />}
      <dl className="cifras"><div><dt>Personas</dt><dd>{vinieron.length}</dd></div><div><dt>Nuevas</dt><dd>{vinieron.filter((f) => f.nuevo).length}</dd></div><div><dt>Vuelven (2+)</dt><dd>{vinieron.filter((f) => f.eventos > 1).length}</dd></div></dl>
      <section className="pila"><h2>Asistencia por evento</h2>{eventos.length ? eventos.map((e) => <div key={e.id} className="pila" style={{ gap: ".3rem" }}><div className="fila entre"><Link href={`/equipo/eventos/${e.id}`}>{e.titulo}</Link><span className="tenue">{e.n} · {e.nuevos} nuevas</span></div><div className="avance"><i style={{ width: `${(e.n / max) * 100}%` }} /></div></div>) : <Vacio>Sin eventos este año.</Vacio>}</section>
      <section className="pila"><div className="fila entre"><h2>Personas</h2><a className="boton segundo" href={`/equipo/reporte/csv?anio=${anio}${com ? `&comunidad=${com.id}` : ""}`} download>Descargar para Excel</a></div>
        <Pestanas items={[[url({ orden: "xp" }), "Más participativas"], [url({ orden: "asistencia" }), "Más asistencia"]]} actual={url({})} />
        {filas.length ? <div className="tabla" tabIndex={0}><table><thead><tr><th>Nombre</th><th className="d">Eventos</th><th className="d">Charlas</th><th className="d">Retos</th><th className="d">XP</th><th>Última vez</th></tr></thead><tbody>{filas.map((f) => <tr key={f.id}><td><Link href={`/equipo/personas/${f.id}`}>{f.nombre}</Link></td><td className="d">{f.eventos}</td><td className="d">{f.charlas}</td><td className="d">{f.retos}</td><td className="d">{f.xp}</td><td>{f.ultima ?? "—"}</td></tr>)}</tbody></table></div> : <Vacio>Todavía no hay datos.</Vacio>}</section>
      {dejaron.length > 0 && <section className="pila"><h2>Dejaron de venir</h2><p className="tenue">Vinieron 2 veces o más y no aparecen hace 90 días.</p><p>{dejaron.map((f) => f.nombre).join(", ")}</p></section>}
    </main>
  );
}
