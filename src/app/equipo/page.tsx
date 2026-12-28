import Link from "next/link";
import { TarjetaEvento, Vacio } from "@/componentes/piezas";
import { FormEvento } from "@/componentes/equipo";
import { cambiarVista } from "@/lib/acciones";
import { comunidadesDe } from "@/lib/cuentas";
import { lista, una } from "@/lib/db";
import { eventosDeComunidad } from "@/lib/juego";
import { exigirEquipo } from "@/lib/sesion";
export const metadata = { title: "Equipo" };
export default async function Equipo() {
  const { p, comunidades } = await exigirEquipo();
  const organiza = await comunidadesDe(p, "organizar");
  const pendientes = (await una<{ n: number }>(`SELECT count(*) n FROM envios x JOIN retos r ON r.id = x.reto_id WHERE x.estado='pendiente' AND r.comunidad_id IN (${lista(organiza.map((c) => c.id))})`))!.n;
  const eventos = (await Promise.all(comunidades.map((c) => eventosDeComunidad(c.id)))).flat().sort((a, b) => b.inicio.localeCompare(a.inicio));
  return (
    <main className="pagina ancha">
      <div className="fila entre"><h1>Equipo</h1><form action={cambiarVista}><input type="hidden" name="vista" value="usuario" /><button className="segundo">Ver como usuario</button></form></div>
      {organiza.length > 0 && <nav className="dos" aria-label="Panel">
        {([["/equipo/revision", "Revisión", pendientes ? `${pendientes} por revisar` : "Todo al día"], ["/equipo/retos", "Retos", "Crear y cerrar"], ["/equipo/swag", "Swag", "Costo y cantidad"], ["/equipo/badges", "Badges", "Crear los tuyos"], ["/equipo/reporte", "Reporte anual", "Quién asiste y participa"], ["/equipo/comunidades", "Comunidades", "Equipo y roles"], ["/equipo/papelera", "Papelera", "Restaurar lo borrado"]] as const).map(([h, t, d]) =>
          <Link key={h} href={h} className={`caja ${h === "/equipo/revision" && pendientes ? "bloque" : ""}`}><h3>{t}</h3><p className="tenue">{d}</p></Link>)}</nav>}
      <section className="pila"><h2>Eventos</h2>
        {organiza.length > 0 && <details className="caja"><summary>Crear evento</summary><FormEvento comunidades={organiza} /></details>}
        {eventos.length ? <div className="dos">{eventos.map((e) => <TarjetaEvento key={e.id} e={e} href={organiza.some((c) => c.id === e.comunidad_id) ? `/equipo/eventos/${e.id}` : `/equipo/eventos/${e.id}/puerta`} />)}</div> : <Vacio>{comunidades.length ? "Crea el primer evento." : "Primero crea una comunidad."}</Vacio>}</section>
    </main>
  );
}
