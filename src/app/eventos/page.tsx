import Link from "next/link";
import { Pestanas, TarjetaEvento, Vacio } from "@/componentes/piezas";
import { todas } from "@/lib/db";
import { GRUPO } from "@/lib/grupo";
import { eventosPublicados } from "@/lib/juego";
import { yo } from "@/lib/sesion";
import { horaLocal } from "@/lib/util";
export const metadata = { title: "Eventos" };
export default async function Eventos({ searchParams }: PageProps<"/eventos">) {
  const pasados = (await searchParams).ver === "pasados";
  const p = await yo();
  const mios = new Set(p ? (await todas<{ e: number }>("SELECT evento_id e FROM participaciones WHERE persona_id = ?", p.id)).map((x) => x.e) : []);
  const ahora = horaLocal();
  const lista = (await eventosPublicados()).filter((e) => (e.fin < ahora) === pasados);
  if (!pasados) lista.reverse();
  return (
    <main className="pagina">
      <h1>Eventos</h1>
      <Pestanas items={[["/eventos", "Próximos"], ["/eventos?ver=pasados", "Pasados"]]} actual={pasados ? "/eventos?ver=pasados" : "/eventos"} />
      {lista.length ? <div className="dos">{lista.map((e) => <TarjetaEvento key={e.id} e={e} extra={mios.has(e.id) ? "Asististe" : undefined} />)}</div> : <Vacio>{pasados ? "No hay eventos aquí todavía." : <>Todavía no hay fecha nueva. Mira los <Link href="/eventos?ver=pasados">eventos pasados</Link> o síguenos en <a href={GRUPO.enlace} target="_blank" rel="noreferrer">Meetup</a>.</>}</Vacio>}
    </main>
  );
}
