import Link from "next/link";
import { notFound } from "next/navigation";
import { Formulario } from "@/componentes/formulario";
import { TarjetaReto, Vacio } from "@/componentes/piezas";
import { evaluar } from "@/lib/acciones";
import { todas, una } from "@/lib/db";
import { evento, retosVisibles, type Charla } from "@/lib/juego";
import { yo } from "@/lib/sesion";
import { estiloTema } from "@/lib/tema";
import { fechaLarga, hora, horaLocal, idDe } from "@/lib/util";

export default async function PaginaEvento({ params }: PageProps<"/eventos/[id]">) {
  const id = idDe((await params).id), [e, p] = await Promise.all([evento(id), yo()]);
  if (!e?.publicado) notFound();
  const pasado = e.fin < horaLocal(e.zona);
  const yoId = p?.id ?? 0;
  const [presente, premios, visibles, enviados, charlas] = await Promise.all([
    una<{ papel: string }>("SELECT papel FROM participaciones WHERE persona_id = ? AND evento_id = ?", yoId, e.id),
    todas<{ id: number; premio: string }>("SELECT id, premio FROM sorteos WHERE evento_id = ? AND persona_id = ? AND ausente = 0", e.id, yoId),
    p ? retosVisibles() : [], todas<{ reto_id: number; estado: string }>("SELECT reto_id, estado FROM envios WHERE persona_id = ?", yoId),
    todas<Charla & { fui: number; nota: number | null; comentario: string | null }>(
    `SELECT ch.*, a.persona_id IS NOT NULL fui, v.nota, v.comentario FROM charlas ch
     LEFT JOIN asistencias_charla a ON a.charla_id = ch.id AND a.persona_id = ?1
     LEFT JOIN evaluaciones v ON v.charla_id = ch.id AND v.persona_id = ?1 WHERE ch.evento_id = ?2 AND (ch.borrado_en IS NULL OR a.persona_id IS NOT NULL) ORDER BY ch.inicio`, yoId, e.id),
  ]);
  if (e.borrado && !presente) notFound();
  const retos = visibles.filter((r) => r.evento_id === e.id && !r.borrado);
  const estados = new Map(enviados.map((x) => [x.reto_id, x.estado]));
  return (
    <main className="pagina" style={estiloTema(e.color)}>
      <section className="pila">
        <p className="rotulo">{e.comunidad}</p>
        <h1>{e.titulo}</h1>
        <p>{fechaLarga(e.inicio)}, de {hora(e.inicio)} a {hora(e.fin)}{e.lugar && <><br />{e.lugar}</>}</p>
        {e.descripcion && <p className="pre">{e.descripcion}</p>}
        <div className="fila">
          {presente && <span className="chapa bien">Asististe{presente.papel !== "asistente" && ` como ${presente.papel}`}</span>}
          {e.enlace && <a className="boton" href={e.enlace} target="_blank" rel="noreferrer">{pasado ? "Ver la publicación" : "Inscribirme"}</a>}
          {p && <Link className="boton segundo" href={`/ranking?evento=${e.id}`}>Ranking del evento</Link>}
          {p && (presente || !pasado) && <Link className="boton segundo" href={`/tarjeta?tipo=${presente ? "evento" : "invitacion"}&id=${e.id}`}>{presente ? "Compartir que estuve" : "Invitar a alguien"}</Link>}
        </div>
      </section>
      {premios.map((x) => <p className="caja bloque" key={x.id}>¡Ganaste en el sorteo: <b>{x.premio}</b>! Pídeselo al equipo. <Link href={`/tarjeta?tipo=sorteo&id=${x.id}`}>Compartir</Link></p>)}
      {(charlas.length > 0 || !pasado) && <section className="pila"><h2>Charlas</h2>
        {!charlas.length && <Vacio>La agenda se publicará pronto.</Vacio>}
        <div className="dos">{charlas.map((ch) => (
          <article className="caja" key={ch.id}>
            <p className="rotulo">{hora(ch.inicio)} – {hora(ch.fin)}</p><h3>{ch.titulo}</h3>{ch.ponente && <p className="tenue">{ch.ponente}</p>}
            {ch.fui ? (
              <details><summary>{ch.nota ? `Tu nota: ${ch.nota} de 5` : "Evaluar y ganar 10 puntos"}</summary>
                <Formulario accion={evaluar} boton="Enviar opinión">
                  <input type="hidden" name="charla" value={ch.id} />
                  <fieldset className="notas"><legend>1 es mala, 5 es excelente</legend>{[1, 2, 3, 4, 5].map((n) => <label key={n}><input type="radio" name="nota" value={n} required defaultChecked={ch.nota === n} /><span>{n}</span></label>)}</fieldset>
                  <label>Comentario (opcional)<textarea name="comentario" maxLength={500} defaultValue={ch.comentario ?? ""} /></label>
                </Formulario></details>
            ) : null}
          </article>
        ))}</div>
      </section>}
      {p && retos.length > 0 && <section className="pila"><h2>Retos</h2><div className="dos">{retos.map((r) => <TarjetaReto key={r.id} r={r} estado={estados.get(r.id)} />)}</div></section>}
    </main>
  );
}
