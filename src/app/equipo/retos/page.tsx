import Link from "next/link";
import { FormReto } from "@/componentes/equipo";
import { Vacio } from "@/componentes/piezas";
import { estadoReto, eventosDeComunidad, retosDeComunidad } from "@/lib/juego";
import { exigirEquipo } from "@/lib/sesion";
export const metadata = { title: "Retos del equipo" };
export default async function RetosEquipo({ searchParams }: PageProps<"/equipo/retos">) {
  const crear = !!(await searchParams).crear;
  const { comunidades } = await exigirEquipo("organizar");
  const retos = (await Promise.all(comunidades.map((c) => retosDeComunidad(c.id)))).flat();
  const eventos = (await Promise.all(comunidades.map((c) => eventosDeComunidad(c.id)))).flat();
  return (
    <main className="pagina">
      <section className="pila"><h1>Retos</h1></section>
      {comunidades.length > 0 && <details className="caja" id="crear" key={String(crear)} open={crear || !retos.length}><summary>Crear reto</summary><FormReto comunidades={comunidades} eventos={eventos} /></details>}
      {retos.length ? <div className="dos">{retos.map((r) => <Link className="caja" key={r.id} href={`/equipo/retos/${r.id}`}><p className="rotulo">{r.momento === "fuera" ? "Desde casa" : r.evento}</p><h3>{r.titulo}</h3><p><span className={`chapa ${estadoReto(r) === "abierto" ? "bien" : ""}`}>{estadoReto(r)}</span> <span className="tenue">+{r.puntos} · {r.comunidad}</span></p></Link>)}</div> : <Vacio>Todavía no hay retos.</Vacio>}
    </main>
  );
}
