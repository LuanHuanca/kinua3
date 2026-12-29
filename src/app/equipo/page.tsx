import Link from "next/link";
import { Dibujo, TarjetaEvento, Vacio } from "@/componentes/piezas";
import { FormEvento } from "@/componentes/equipo";
import { comunidadesDe } from "@/lib/cuentas";
import { lista, una } from "@/lib/db";
import { eventosDeComunidad } from "@/lib/juego";
import { exigirEquipo } from "@/lib/sesion";
export const metadata = { title: "Equipo" };
export default async function Equipo({ searchParams }: PageProps<"/equipo">) {
  const crear = (await searchParams).crear === "evento";
  const { p, comunidades } = await exigirEquipo();
  const organiza = await comunidadesDe(p, "organizar");
  const pendientes = (await una<{ n: number }>(`SELECT count(*) n FROM envios x JOIN retos r ON r.id = x.reto_id WHERE x.estado='pendiente' AND r.comunidad_id IN (${lista(organiza.map((c) => c.id))})`))!.n;
  const eventos = (await Promise.all(comunidades.map((c) => eventosDeComunidad(c.id)))).flat().sort((a, b) => b.inicio.localeCompare(a.inicio));
  return (
    <main className="pagina">
      <h1>Panel del equipo</h1>
      {organiza.length > 0 && <section className="pila"><h2>Crear</h2><nav className="atajos" aria-label="Crear">
        {([["/equipo?crear=evento#crear", "Evento", "teleferico", "naranja"], ["/equipo/retos?crear=1#crear", "Reto", "chakana", "morado"], ["/equipo/badges?crear=1#crear", "Badge", "saltena", "rosa"], ["/equipo/swag?crear=1#crear", "Swag", "sombrero", "verde"]] as const).map(([h, t, g, c]) =>
          <Link key={t} href={h} className="caja"><Dibujo g={g} c={c} /><b>{t}</b></Link>)}</nav></section>}
      {pendientes > 0 && <Link href="/equipo/revision" className="caja bloque"><h3>{pendientes} {pendientes === 1 ? "envío" : "envíos"} por revisar</h3><p>Al aprobarlos, cada persona suma sus puntos.</p></Link>}
      {!comunidades.length && <section className="caja"><h2>Falta una comunidad</h2><p>Los eventos y los retos pertenecen a una comunidad.</p><div className="fila"><Link className="boton" href="/equipo/comunidades">Crear comunidad</Link></div></section>}
      <section className="pila"><h2>Eventos</h2>
        {organiza.length > 0 && <details className="caja" id="crear" key={String(crear)} open={crear}><summary>Crear evento</summary><FormEvento comunidades={organiza} /></details>}
        {eventos.length ? <div className="dos">{eventos.map((e) => <TarjetaEvento key={e.id} e={e} href={organiza.some((c) => c.id === e.comunidad_id) ? `/equipo/eventos/${e.id}` : `/equipo/eventos/${e.id}/puerta`} />)}</div> : <Vacio>Todavía no hay eventos.</Vacio>}</section>
    </main>
  );
}
