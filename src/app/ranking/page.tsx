import Link from "next/link";
import { Avatar, Pestanas, Vacio } from "@/componentes/piezas";
import { todas } from "@/lib/db";
import { evento, ranking } from "@/lib/juego";
import { exigirSesion } from "@/lib/sesion";
import { horaLocal, idDe } from "@/lib/util";
export const metadata = { title: "Ranking" };
export default async function Ranking({ searchParams }: PageProps<"/ranking">) {
  const p = await exigirSesion("/ranking");
  const q = await searchParams;
  const e = await evento(idDe(q.evento)), ev = e?.publicado ? e : undefined;
  const comunidades = await todas<{ id: number; nombre: string }>("SELECT id, nombre FROM comunidades WHERE borrado_en IS NULL ORDER BY nombre");
  const com = ev ? undefined : comunidades.find((c) => c.id === Number(q.comunidad));
  const anio = horaLocal().slice(0, 4);
  const lista = await ranking({ anio, evento: ev?.id, comunidad: com?.id }, 10000);
  const mio = lista.find((x) => x.id === p.id);
  return (
    <main className="pagina media">
      <h1>Ranking</h1>
      <Pestanas items={[["/muro", "Retos cumplidos"], ["/ranking", "Ranking"]]} actual="/ranking" />
      {ev ? <p>{ev.titulo}. <Link href="/ranking">Ver el año</Link></p> :
        <Pestanas items={[["/ranking", `Todo ${anio}`], ...comunidades.map((c): [string, string] => [`/ranking?comunidad=${c.id}`, c.nombre])]} actual={com ? `/ranking?comunidad=${com.id}` : "/ranking"} />}
      {mio ? <p className="caja bloque">Vas en el puesto {mio.puesto}, con {mio.xp} puntos.</p> : !p.en_ranking && <p className="caja">No apareces en el ranking. <Link href="/perfil/editar">Cámbialo en tu perfil</Link>, con tu nombre o un alias.</p>}
      {lista.length ? <ol className="puestos">{lista.slice(0, 50).map((x) => (
        <li key={x.id} className={x.id === p.id ? "yo" : undefined}><span className="n">{x.puesto}</span><Avatar nombre={x.nombre} foto={x.foto} />
          <p className="crece">{x.slug ? <Link href={`/p/${x.slug}`}>{x.nombre}</Link> : <b>{x.nombre}</b>}<br /><span className="tenue">{x.eventos} {x.eventos === 1 ? "evento" : "eventos"}</span></p><b>{x.xp}</b></li>))}</ol> : <Vacio>Todavía no hay puntos aquí.</Vacio>}
      <p className="tenue">El equipo organizador no participa.</p>
    </main>
  );
}
