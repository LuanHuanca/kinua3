import Link from "next/link";
import { notFound } from "next/navigation";
import { Formulario } from "@/componentes/formulario";
import { Sorteo } from "@/componentes/sorteo";
import { marcarAusente } from "@/lib/acciones";
import { puede } from "@/lib/cuentas";
import { todas } from "@/lib/db";
import { evento, participantesSorteo, sorteosDe } from "@/lib/juego";
import { exigirEquipo } from "@/lib/sesion";
import { estiloTema } from "@/lib/tema";
import { idDe, nombreCorto } from "@/lib/util";
export const metadata = { title: "Sorteo" };
export default async function PaginaSorteo({ params }: PageProps<"/equipo/eventos/[id]/sorteo">) {
  const { p } = await exigirEquipo("organizar");
  const e = await evento(idDe((await params).id));
  if (!e || e.borrado || !await puede(p, e.comunidad_id, "organizar")) notFound();
  const gente = await participantesSorteo(e.id), hechos = await sorteosDe(e.id);
  const premios = await todas<{ nombre: string }>("SELECT nombre FROM articulos WHERE comunidad_id = ? AND borrado_en IS NULL ORDER BY nombre", e.comunidad_id);
  return (
    <main className="pagina media" style={estiloTema(e.color)}>
      <section className="pila"><p><Link href={`/equipo/eventos/${e.id}`}>← Volver al evento</Link></p><h1>Sorteo</h1><p>{e.titulo}</p><p><span className="chapa si">{gente.length} {gente.length === 1 ? "participa" : "participan"}</span></p></section>
      <Sorteo evento={e.id} visto={hechos.length} nombres={gente.slice(0, 80).map((g) => nombreCorto(g.nombre))} premios={premios.map((x) => x.nombre)} />
      <p className="tenue">Participa quien hizo check-in en este evento. El equipo organizador no entra y nadie gana dos veces. El premio no se descuenta del swag.</p>
      {hechos.length > 0 && <section className="pila"><h2>Resultados</h2><ul className="puestos">{hechos.map((s) => <li key={s.id} style={{ flexWrap: "wrap" }}><p className="crece"><b>{s.nombre}</b><br /><span className="tenue">{s.premio}</span></p>
        {s.ausente ? <span className="chapa">No estaba</span> : <Formulario accion={marcarAusente} boton="No está" tono="segundo" className="linea"><input type="hidden" name="sorteo" value={s.id} /></Formulario>}</li>)}</ul>
        <p className="tenue">Si alguien no está, márcalo y vuelve a sortear ese premio.</p></section>}
    </main>
  );
}
