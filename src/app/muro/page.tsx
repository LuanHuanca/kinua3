import Link from "next/link";
import { Muro } from "@/componentes/muro";
import { Pestanas, Vacio } from "@/componentes/piezas";
import { muro } from "@/lib/juego";
import { exigirSesion } from "@/lib/sesion";
import { idDe } from "@/lib/util";
export const metadata = { title: "Muro" };
export default async function PaginaMuro({ searchParams }: PageProps<"/muro">) {
  const p = await exigirSesion("/muro");
  const antes = idDe((await searchParams).antes) || undefined;
  const lista = await muro(p.id, { antes });
  return (
    <main className="pagina ancha">
      <h1>Muro</h1>
      <Pestanas items={[["/muro", "Retos cumplidos"], ["/ranking", "Ranking"]]} actual="/muro" />
      {lista.length ? <Muro lista={lista} /> : <Vacio>Aquí aparecerán los retos cumplidos. ¡Puedes ser la primera persona!</Vacio>}
      {lista.length === 20 && <p><Link className="boton segundo" href={`/muro?antes=${lista.at(-1)!.id}`}>Ver anteriores</Link></p>}
    </main>
  );
}
