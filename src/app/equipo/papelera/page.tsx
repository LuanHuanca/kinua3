import Link from "next/link";
import { Formulario } from "@/componentes/formulario";
import { Vacio } from "@/componentes/piezas";
import { restaurar, type Tipo } from "@/lib/acciones";
import { lista, todas } from "@/lib/db";
import { exigirEquipo } from "@/lib/sesion";
import { fechaLarga } from "@/lib/util";
export const metadata = { title: "Papelera" };
const NOMBRES: Record<Tipo, string> = { comunidad: "Comunidad", evento: "Evento", charla: "Charla", reto: "Reto", articulo: "Swag", badge: "Badge" };
export default async function Papelera() {
  const { p, comunidades } = await exigirEquipo("organizar");
  const mias = `IN (${lista(comunidades.map((c) => c.id))})`;
  const cosas = await todas<{ tipo: Tipo; id: number; nombre: string; borrado_en: string }>([
    `SELECT 'evento' tipo, id, titulo nombre, borrado_en FROM eventos WHERE borrado_en IS NOT NULL AND comunidad_id ${mias}`,
    `SELECT 'charla', ch.id, ch.titulo, ch.borrado_en FROM charlas ch JOIN eventos e ON e.id = ch.evento_id WHERE ch.borrado_en IS NOT NULL AND e.comunidad_id ${mias}`,
    `SELECT 'reto', id, titulo, borrado_en FROM retos WHERE borrado_en IS NOT NULL AND comunidad_id ${mias}`,
    `SELECT 'articulo', id, nombre, borrado_en FROM articulos WHERE borrado_en IS NOT NULL AND comunidad_id ${mias}`,
    `SELECT 'badge', id, nombre, borrado_en FROM badges WHERE borrado_en IS NOT NULL AND (comunidad_id ${mias}${p.es_admin ? " OR comunidad_id IS NULL" : ""})`,
    ...(p.es_admin ? ["SELECT 'comunidad', id, nombre, borrado_en FROM comunidades WHERE borrado_en IS NOT NULL"] : []),
  ].join(" UNION ALL ") + " ORDER BY borrado_en DESC");
  return (
    <main className="pagina">
      <section className="pila"><p><Link href="/equipo">← Equipo</Link></p><h1>Papelera</h1><p>Lo borrado deja de verse, pero nadie pierde sus puntos ni sus badges. Para ver lo que había en una comunidad borrada, restáurala primero.</p></section>
      {cosas.length ? <ul className="puestos">{cosas.map((x) => <li key={`${x.tipo}-${x.id}`} style={{ flexWrap: "wrap" }}><p className="crece"><b>{x.nombre}</b><br /><span className="tenue">{NOMBRES[x.tipo]} · {fechaLarga(x.borrado_en.slice(0, 16))}</span></p>
        <Formulario accion={restaurar} boton="Restaurar" tono="segundo" className="linea"><input type="hidden" name="tipo" value={x.tipo} /><input type="hidden" name="id" value={x.id} /></Formulario></li>)}</ul> : <Vacio>No hay nada borrado.</Vacio>}
    </main>
  );
}
