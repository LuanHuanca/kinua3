import Link from "next/link";
import { Muro } from "@/componentes/muro";
import { Vacio } from "@/componentes/piezas";
import { SubirFoto } from "@/componentes/subir-foto";
import { todas } from "@/lib/db";
import { estadoReto, muro, retosVisibles } from "@/lib/juego";
import { exigirSesion } from "@/lib/sesion";
import { idDe } from "@/lib/util";
export const metadata = { title: "Muro" };
export default async function PaginaMuro({ searchParams }: PageProps<"/muro">) {
  const p = await exigirSesion("/muro");
  const antes = idDe((await searchParams).antes) || undefined;
  const [lista, enviados, idas, visibles] = await Promise.all([
    muro(p.id, { antes }), todas<{ reto_id: number; estado: string }>("SELECT reto_id, estado FROM envios WHERE persona_id = ?", p.id),
    todas<{ e: number }>("SELECT evento_id e FROM participaciones WHERE persona_id = ?", p.id), antes ? [] : retosVisibles(),
  ]);
  const envios = new Map(enviados.map((x) => [x.reto_id, x.estado])), mios = new Set(idas.map((x) => x.e));
  const retos = visibles.filter((r) => r.tipo === "foto" && estadoReto(r) === "abierto" && !["aprobado", "pendiente"].includes(envios.get(r.id) ?? "") && (r.momento === "fuera" || mios.has(r.evento_id!)));
  return (
    <main className="pagina">
      <section className="pila"><h1>Muro</h1><p>Las fotos y enlaces de los retos que la comunidad va cumpliendo.</p></section>
      {!antes && <SubirFoto retos={retos} pendientes={[...envios.values()].filter((x) => x === "pendiente").length} />}
      {lista.length ? <Muro lista={lista} /> : <Vacio>Aquí aparecerán los retos cumplidos. ¡Puedes ser la primera persona!</Vacio>}
      {lista.length === 20 && <p><Link className="boton segundo" href={`/muro?antes=${lista.at(-1)!.id}`}>Ver anteriores</Link></p>}
    </main>
  );
}
