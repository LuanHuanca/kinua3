import { notFound } from "next/navigation";
import { Qr } from "@/componentes/piezas";
import { puede } from "@/lib/cuentas";
import { una } from "@/lib/db";
import { evento, type Charla } from "@/lib/juego";
import { exigirEquipo, origen } from "@/lib/sesion";
import { estiloTema } from "@/lib/tema";
import { idDe } from "@/lib/util";
export default async function Proyectar({ params }: PageProps<"/equipo/charlas/[id]">) {
  const { p } = await exigirEquipo();
  const ch = await una<Charla>("SELECT * FROM charlas WHERE id = ? AND borrado_en IS NULL", idDe((await params).id));
  const e = ch && await evento(ch.evento_id);
  if (!ch || !e || !await puede(p, e.comunidad_id, "atender")) notFound();
  return <main className="proyectar" style={estiloTema(e.color)}><h1>{ch.titulo}</h1><Qr texto={`${await origen()}/q/${ch.qr}`} /><p className="codigo">{ch.qr}</p><p>Escanea con la cámara y suma 20 puntos</p></main>;
}
