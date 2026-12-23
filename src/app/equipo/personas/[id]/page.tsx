import Link from "next/link";
import { notFound } from "next/navigation";
import { ElegirComunidad } from "@/componentes/equipo";
import { Formulario } from "@/componentes/formulario";
import { Avatar } from "@/componentes/piezas";
import { ajustar, enlaceDeAcceso, otorgarBadge } from "@/lib/acciones";
import { todas, una } from "@/lib/db";
import { exigirEquipo } from "@/lib/sesion";
import { fechaLarga } from "@/lib/util";
export const metadata = { title: "Persona" };
export default async function PersonaEquipo({ params }: PageProps<"/equipo/personas/[id]">) {
  const { p, comunidades } = await exigirEquipo("organizar");
  const id = Number((await params).id) || 0, ids = JSON.stringify(comunidades.map((c) => c.id));
  const x = una<{ id: number; nombre: string; correo: string; foto: string | null; ocupacion: string }>("SELECT id, nombre, correo, foto, ocupacion FROM personas WHERE id = ?", id);
  const eventos = todas<{ id: number; titulo: string; inicio: string; papel: string; charlas: number }>("SELECT e.id, e.titulo, e.inicio, x.papel, (SELECT count(*) FROM asistencias_charla a JOIN charlas c ON c.id = a.charla_id WHERE a.persona_id = x.persona_id AND c.evento_id = e.id) charlas FROM participaciones x JOIN eventos e ON e.id = x.evento_id WHERE x.persona_id = ? AND e.comunidad_id IN (SELECT value FROM json_each(?)) ORDER BY e.inicio DESC", id, ids);
  const mov = todas<{ id: number; motivo: string; xp: number; saldo: number; dia: string }>("SELECT id, motivo, xp, saldo, dia FROM movimientos WHERE persona_id = ? AND comunidad_id IN (SELECT value FROM json_each(?)) ORDER BY id DESC LIMIT 50", id, ids);
  // Cada organizador ve solo a quien pasó por sus comunidades.
  if (!x || (!p.es_admin && !eventos.length && !mov.length)) notFound();
  const badges = todas<{ id: number; nombre: string }>("SELECT id, nombre FROM badges b WHERE comunidad_id IN (SELECT value FROM json_each(?)) AND NOT EXISTS (SELECT 1 FROM badges_persona WHERE badge_id = b.id AND persona_id = ?)", ids, id);
  return (
    <main className="pagina">
      <p><Link href="/equipo/reporte">← Reporte</Link></p>
      <section className="fila"><Avatar nombre={x.nombre} foto={x.foto} lado={72} /><div className="crece"><h1>{x.nombre}</h1><p className="tenue">{x.correo}{x.ocupacion && ` · ${x.ocupacion}`}</p></div></section>
      <section className="pila"><h2>Eventos ({eventos.length})</h2><ul className="puestos">{eventos.map((e) => <li key={e.id}><p className="crece"><Link href={`/equipo/eventos/${e.id}`}>{e.titulo}</Link><br /><span className="tenue">{fechaLarga(e.inicio)} · {e.papel} · {e.charlas} charlas</span></p></li>)}</ul></section>
      {badges.length > 0 && <section className="caja"><h3>Dar un badge</h3><Formulario accion={otorgarBadge} boton="Dar badge"><input type="hidden" name="persona" value={id} /><label>Badge<select name="badge">{badges.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}</select></label></Formulario></section>}
      <details className="caja"><summary>Ajustar puntos</summary><Formulario accion={ajustar} boton="Ajustar" limpiar><input type="hidden" name="persona" value={id} /><ElegirComunidad lista={comunidades} /><label>Puntos (negativo para restar)<input type="number" name="puntos" min={-200} max={200} required /></label><label>Motivo, lo verá la persona<input name="motivo" required maxLength={120} /></label></Formulario></details>
      {!!p.es_admin && <details className="caja"><summary>Olvidó su contraseña</summary><Formulario accion={enlaceDeAcceso} boton="Crear enlace de acceso"><input type="hidden" name="persona" value={id} /></Formulario></details>}
      <section className="pila"><h2>Movimientos</h2><ul className="puestos">{mov.map((m) => <li key={m.id}><p className="crece">{m.motivo}<br /><span className="tenue">{m.dia}</span></p><b>{m.saldo > 0 && "+"}{m.saldo}</b></li>)}</ul></section>
    </main>
  );
}
