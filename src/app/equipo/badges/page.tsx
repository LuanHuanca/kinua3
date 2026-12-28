import Link from "next/link";
import { ElegirColor, ElegirComunidad, ElegirGlifo } from "@/componentes/equipo";
import { Formulario } from "@/componentes/formulario";
import { DibujoBadge } from "@/componentes/piezas";
import { crearBadge } from "@/lib/acciones";
import { lista as ids, todas } from "@/lib/db";
import type { Badge } from "@/lib/juego";
import { exigirEquipo } from "@/lib/sesion";
export const metadata = { title: "Badges" };
export default async function Badges() {
  const { comunidades } = await exigirEquipo("organizar");
  const lista = await todas<Badge & { n: number }>(`SELECT b.*, (SELECT count(*) FROM badges_persona WHERE badge_id = b.id) n FROM badges b WHERE comunidad_id IS NULL OR comunidad_id IN (${ids(comunidades.map((c) => c.id))}) ORDER BY comunidad_id IS NULL, orden, id`);
  return (
    <main className="pagina">
      <section className="pila"><p><Link href="/equipo">← Equipo</Link></p><h1>Badges</h1><p>Los automáticos se entregan solos. Los tuyos se dan desde la ficha de cada persona.</p></section>
      <details className="caja"><summary>Crear badge</summary><Formulario accion={crearBadge} boton="Crear" limpiar><ElegirComunidad lista={comunidades} /><label>Nombre<input name="nombre" required maxLength={30} /></label><label>Por qué se gana<input name="descripcion" required maxLength={120} /></label><ElegirGlifo /><ElegirColor /></Formulario></details>
      <ul className="badges">{lista.map((b) => <li className="badge" key={b.id}><DibujoBadge icono={b.icono} color={b.color} /><b>{b.nombre}</b><small>{b.comunidad_id ? "Manual" : "Automático"} · {b.n}</small></li>)}</ul>
    </main>
  );
}
