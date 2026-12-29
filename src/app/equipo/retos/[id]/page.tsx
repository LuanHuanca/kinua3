import Link from "next/link";
import { notFound } from "next/navigation";
import { Borrar, FormReto } from "@/componentes/equipo";
import { puede } from "@/lib/cuentas";
import { eventosDeComunidad, reto } from "@/lib/juego";
import { exigirEquipo } from "@/lib/sesion";
import { idDe } from "@/lib/util";
export default async function EditarReto({ params }: PageProps<"/equipo/retos/[id]">) {
  const { p, comunidades } = await exigirEquipo("organizar");
  const r = await reto(idDe((await params).id));
  if (!r || r.borrado || !await puede(p, r.comunidad_id, "organizar")) notFound();
  return <main className="pagina media"><section className="pila"><p><Link href="/equipo/retos">← Retos</Link></p><h1>Editar reto</h1><p className="tenue">Para cerrarlo ya, pon en «Cierra» una hora pasada.</p></section><FormReto r={r} comunidades={comunidades} eventos={await eventosDeComunidad(r.comunidad_id)} /><section className="caja"><Borrar tipo="reto" id={r.id}>Nadie más podrá verlo ni enviarlo. Quien ya lo hizo conserva sus puntos.</Borrar></section></main>;
}
