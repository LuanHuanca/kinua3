import { Borrar, ElegirColor, ElegirComunidad, ElegirGlifo } from "@/componentes/equipo";
import { Formulario } from "@/componentes/formulario";
import { DibujoBadge } from "@/componentes/piezas";
import { crearBadge, guardarBadge } from "@/lib/acciones";
import { lista as ids, todas } from "@/lib/db";
import { hoy, type Badge } from "@/lib/juego";
import { fechaLarga } from "@/lib/util";
import { exigirEquipo } from "@/lib/sesion";
export const metadata = { title: "Badges" };
export default async function Badges({ searchParams }: PageProps<"/equipo/badges">) {
  const crear = !!(await searchParams).crear;
  const { p, comunidades } = await exigirEquipo("organizar");
  const lista = await todas<Badge & { n: number }>(`SELECT b.*, (SELECT count(*) FROM badges_persona WHERE badge_id = b.id) n FROM badges b WHERE borrado_en IS NULL AND (comunidad_id IS NULL OR comunidad_id IN (${ids(comunidades.map((c) => c.id))})) ORDER BY comunidad_id IS NULL, orden, id`);
  const dia = hoy();
  const Plazo = ({ v }: { v?: string | null }) => <label>Se puede ganar hasta (vacío: siempre)<input type="date" name="hasta" defaultValue={v ?? ""} /></label>;
  return (
    <main className="pagina">
      <section className="pila"><h1>Badges</h1><p>Los automáticos se entregan solos. Los tuyos se dan desde la ficha de cada persona.</p></section>
      <details className="caja" id="crear" key={String(crear)} open={crear}><summary>Crear badge</summary><Formulario accion={crearBadge} boton="Crear" limpiar><ElegirComunidad lista={comunidades} /><label>Nombre<input name="nombre" required maxLength={30} /></label><label>Por qué se gana<input name="descripcion" required maxLength={120} /></label><Plazo /><ElegirGlifo /><ElegirColor /></Formulario></details>
      <ul className="badges">{lista.map((b) => <li className="badge" key={b.id}><DibujoBadge icono={b.icono} color={b.color} /><b>{b.nombre}</b><small>{b.comunidad_id ? "Manual" : "Automático"} · {b.n}{b.hasta && ` · ${b.hasta < dia ? "terminó" : "hasta"} ${fechaLarga(b.hasta)}`}</small>
        {(!!b.comunidad_id || !!p.es_admin) && <><details><summary>Editar</summary><Formulario accion={guardarBadge} boton="Guardar"><input type="hidden" name="id" value={b.id} /><label>Nombre<input name="nombre" required maxLength={30} defaultValue={b.nombre} /></label><label>Por qué se gana<input name="descripcion" required maxLength={120} defaultValue={b.descripcion} /></label><Plazo v={b.hasta} /></Formulario></details><Borrar tipo="badge" id={b.id}>Nadie más podrá ganarlo. Quien ya lo tiene lo conserva.</Borrar></>}</li>)}</ul>
    </main>
  );
}
