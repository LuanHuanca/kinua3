import Link from "next/link";
import { notFound } from "next/navigation";
import { Formulario } from "@/componentes/formulario";
import { marcarCharla } from "@/lib/acciones";
import { charlaPorQr } from "@/lib/juego";
import { exigirSesion } from "@/lib/sesion";
import { hora } from "@/lib/util";
export const metadata = { title: "Marcar charla" };
export default async function Charla({ params }: PageProps<"/q/[codigo]">) {
  const { codigo } = await params;
  await exigirSesion(`/q/${codigo}`);
  const ch = await charlaPorQr(codigo);
  if (!ch?.publicado) notFound();
  return (
    <main className="pagina media">
      <section className="pila"><p className="rotulo">{ch.evento} · {hora(ch.inicio)}</p><h1>{ch.titulo}</h1>{ch.ponente && <p>{ch.ponente}</p>}</section>
      <Formulario accion={marcarCharla} boton="Estoy en esta charla"><input type="hidden" name="codigo" value={ch.qr} /></Formulario>
      <p><Link href={`/eventos/${ch.evento_id}`}>Ver el evento y evaluar charlas</Link></p>
    </main>
  );
}
