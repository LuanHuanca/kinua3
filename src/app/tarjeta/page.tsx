import Link from "next/link";
import { notFound } from "next/navigation";
import { svgDibujo } from "@/componentes/piezas";
import { Lienzo } from "@/componentes/lienzo";
import { GRUPO } from "@/lib/grupo";
import { exigirSesion, origen } from "@/lib/sesion";
import { misTarjetas, tarjeta } from "@/lib/tarjetas";
import { idDe } from "@/lib/util";
export const metadata = { title: "Tarjeta para compartir" };
export default async function PaginaTarjeta({ searchParams }: PageProps<"/tarjeta">) {
  const q = await searchParams, tipo = String(q.tipo ?? "anio"), id = idDe(q.id);
  const p = await exigirSesion(`/tarjeta?tipo=${encodeURIComponent(tipo)}&id=${id}`);
  const t = await tarjeta(p, tipo, id), otras = await misTarjetas(p.id);
  if (!t && tipo !== "ranking") notFound();
  const base = await origen();
  return (
    <main className="pagina media">
      <section className="pila"><h1>Tarjeta para compartir</h1><p>Para tus historias, LinkedIn o WhatsApp. La imagen se crea en tu teléfono y nadie la ve hasta que tú la envías.</p></section>
      {t ? <Lienzo key={`${tipo}-${id}`} t={t} svg={svgDibujo(t.icono, t.color)} grupo={GRUPO.nombre} lugar={GRUPO.lugar} enlace={base + t.ruta} />
        : <p className="caja">Todavía no apareces en el ranking de este año. Suma puntos y actívalo en <Link href="/perfil/editar">tu perfil</Link>. El equipo organizador no participa.</p>}
      <section className="pila"><h2>Otras tarjetas</h2><ul className="puestos">{otras.map(([href, texto]) => <li key={href}><Link className="crece" href={href}>{texto}</Link></li>)}</ul></section>
    </main>
  );
}
