import Link from "next/link";
import { notFound } from "next/navigation";
import { FormReto } from "@/componentes/equipo";
import { puede } from "@/lib/cuentas";
import { eventosDeComunidad, reto } from "@/lib/juego";
import { exigirEquipo } from "@/lib/sesion";
export default async function EditarReto({ params }: PageProps<"/equipo/retos/[id]">) {
  const { p, comunidades } = await exigirEquipo("organizar");
  const r = reto(Number((await params).id) || 0);
  if (!r || !puede(p, r.comunidad_id, "organizar")) notFound();
  return <main className="pagina"><section className="pila"><p><Link href="/equipo/retos">← Retos</Link></p><h1>Editar reto</h1><p className="tenue">Para cerrarlo ya, pon en «Cierra» una hora pasada.</p></section><FormReto r={r} comunidades={comunidades} eventos={eventosDeComunidad(r.comunidad_id)} /></main>;
}
