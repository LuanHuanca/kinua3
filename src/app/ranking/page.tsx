import Link from "next/link";
import { Avatar, Pestanas, Vacio } from "@/componentes/piezas";
import { Podio } from "@/componentes/podio";
import { todas } from "@/lib/db";
import { evento, ranking } from "@/lib/juego";
import { exigirSesion } from "@/lib/sesion";
import { horaLocal, idDe } from "@/lib/util";
export const metadata = { title: "Ranking" };
export default async function Ranking({ searchParams }: PageProps<"/ranking">) {
  const p = await exigirSesion("/ranking");
  const q = await searchParams;
  const [e, comunidades] = await Promise.all([evento(idDe(q.evento)), todas<{ id: number; nombre: string }>("SELECT id, nombre FROM comunidades WHERE borrado_en IS NULL ORDER BY nombre")]);
  const ev = e?.publicado ? e : undefined;
  const com = ev ? undefined : comunidades.find((c) => c.id === Number(q.comunidad));
  const ahora = horaLocal(), anio = ahora.slice(0, 4), mes = !ev && q.ver === "mes";
  const url = (o: { mes?: boolean; comunidad?: number }) => { const s = new URLSearchParams({ ...(o.mes && { ver: "mes" }), ...(o.comunidad && { comunidad: String(o.comunidad) }) }).toString(); return `/ranking${s && `?${s}`}`; };
  const lista = await ranking({ anio, mes: mes ? ahora.slice(0, 7) : undefined, evento: ev?.id, comunidad: com?.id }, 10000);
  const i = lista.findIndex((x) => x.id === p.id), mio = lista[i], arriba = mio && lista.findLast((x) => x.xp > mio.xp);
  return (
    <main className="pagina media">
      <h1>Ranking</h1>
      {ev ? <p>{ev.titulo}. <Link href="/ranking">Ver el año</Link></p> : <div className="pila">
        <Pestanas items={[[url({ comunidad: com?.id }), `Año ${anio}`], [url({ mes: true, comunidad: com?.id }), "Este mes"]]} actual={url({ mes, comunidad: com?.id })} />
        {comunidades.length > 1 && <Pestanas items={[[url({ mes }), "Todas las comunidades"], ...comunidades.map((c): [string, string] => [url({ mes, comunidad: c.id }), c.nombre])]} actual={url({ mes, comunidad: com?.id })} />}</div>}
      {mio ? <p className="caja bloque">Vas en el puesto <b>{mio.puesto}</b>, con {mio.xp} puntos. {arriba ? `Te faltan ${arriba.xp - mio.xp + 1} para pasar a ${arriba.nombre}.` : "¡Vas en primer lugar!"}{!ev && !mes && !com && <> <Link href="/tarjeta?tipo=ranking">Compartir mi puesto</Link></>}</p>
        : !p.en_ranking && <p className="caja">No apareces en el ranking. <Link href="/perfil/editar">Cámbialo en tu perfil</Link>, con tu nombre o un alias.</p>}
      {lista.length ? <Podio key={url({ mes, comunidad: com?.id })} lista={lista.slice(0, 5)} yo={p.id} /> : <Vacio>{mes ? "Este mes todavía nadie sumó puntos." : "Todavía no hay puntos aquí."}</Vacio>}
      {lista.length > 5 && <ol className="puestos" start={6}>{lista.slice(5, 50).map((x, n) => (
        <li key={n} className={x.id === p.id ? "yo" : undefined}><span className="n">{x.puesto}</span><Avatar nombre={x.nombre} foto={x.foto} />
          <div className="crece pila" style={{ gap: ".35rem" }}><p>{x.slug ? <Link href={`/p/${x.slug}`}>{x.nombre}</Link> : <b>{x.nombre}</b>} <span className="tenue">· {x.eventos} {x.eventos === 1 ? "evento" : "eventos"}</span></p>
            <div className="avance" aria-hidden="true"><i style={{ width: `${(x.xp / lista[0]!.xp) * 100}%` }} /></div></div><b>{x.xp}</b></li>))}</ol>}
      <p className="tenue">El equipo organizador no participa.</p>
    </main>
  );
}
