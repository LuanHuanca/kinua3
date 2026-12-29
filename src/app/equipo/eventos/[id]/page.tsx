import Link from "next/link";
import { notFound } from "next/navigation";
import { Borrar, FormEvento } from "@/componentes/equipo";
import { Formulario } from "@/componentes/formulario";
import { Vacio } from "@/componentes/piezas";
import { guardarCharla, papel } from "@/lib/acciones";
import { puede } from "@/lib/cuentas";
import { todas } from "@/lib/db";
import { evento, type Charla } from "@/lib/juego";
import { exigirEquipo } from "@/lib/sesion";
import { hora, idDe } from "@/lib/util";

export default async function EventoEquipo({ params }: PageProps<"/equipo/eventos/[id]">) {
  const { p } = await exigirEquipo("organizar");
  const e = await evento(idDe((await params).id));
  if (!e || !await puede(p, e.comunidad_id, "organizar")) notFound();
  const charlas = await todas<Charla & { fueron: number; nota: number | null }>("SELECT ch.*, (SELECT count(*) FROM asistencias_charla WHERE charla_id = ch.id) fueron, (SELECT round(avg(nota),1) FROM evaluaciones WHERE charla_id = ch.id) nota FROM charlas ch WHERE evento_id = ? AND borrado_en IS NULL ORDER BY inicio", e.id);
  const opiniones = Map.groupBy(await todas<{ charla_id: number; nota: number; comentario: string }>("SELECT v.charla_id, v.nota, v.comentario FROM evaluaciones v JOIN charlas c ON c.id = v.charla_id WHERE c.evento_id = ? AND v.comentario <> '' ORDER BY random()", e.id), (x) => x.charla_id);
  const gente = await todas<{ id: number; nombre: string; papel: string }>("SELECT p.id, p.nombre, x.papel FROM participaciones x JOIN personas p ON p.id = x.persona_id WHERE x.evento_id = ? ORDER BY p.nombre", e.id);
  const Campos = ({ ch }: { ch?: Charla }) => <><input type="hidden" name="evento" value={e.id} />{ch && <input type="hidden" name="id" value={ch.id} />}
    <label>Título<input name="titulo" required maxLength={150} defaultValue={ch?.titulo} /></label><label>Ponente<input name="ponente" maxLength={120} defaultValue={ch?.ponente} /></label>
    <div className="dos"><label>Empieza<input type="time" name="inicio" required defaultValue={ch && hora(ch.inicio)} /></label><label>Termina<input type="time" name="fin" required defaultValue={ch && hora(ch.fin)} /></label></div></>;
  return (
    <main className="pagina media">
      <section className="pila"><h1>{e.titulo}</h1><p className="tenue">{e.comunidad} · {e.borrado ? "En la papelera" : e.publicado ? "Publicado" : "Borrador"}</p>
        {!!e.borrado && <p className="aviso mal">Está borrado: solo lo ve quien asistió. Para cambiar algo, restáuralo desde la <Link href="/equipo/papelera">papelera</Link>.</p>}
        <div className="fila">{!e.borrado && <><Link className="boton" href={`/equipo/eventos/${e.id}/puerta`}>Abrir la puerta</Link><Link className="boton segundo" href={`/equipo/eventos/${e.id}/sorteo`}>Sorteo</Link></>}{!!e.publicado && <Link className="boton segundo" href={`/eventos/${e.id}`}>Ver como asistente</Link>}</div></section>
      <details className="caja"><summary>Editar datos</summary><FormEvento e={e} /></details>
      {!e.borrado && <section className="caja"><Borrar tipo="evento" id={e.id}>Deja de verse, con sus charlas y retos. Quien asistió conserva su sello y sus puntos.</Borrar></section>}
      <section className="pila"><h2>Charlas</h2>
        {charlas.map((ch) => <article className="caja" key={ch.id}><p className="rotulo">{hora(ch.inicio)} – {hora(ch.fin)} · código {ch.qr}</p><h3>{ch.titulo}</h3><p className="tenue">{ch.ponente && `${ch.ponente} · `}{ch.fueron} asistentes{ch.nota && ` · nota ${ch.nota}`}</p>
          <div className="fila"><Link className="boton" href={`/equipo/charlas/${ch.id}`}>Proyectar QR</Link></div>
          {opiniones.has(ch.id) && <details><summary>Comentarios ({opiniones.get(ch.id)!.length})</summary><ul className="pila">{opiniones.get(ch.id)!.map((o, i) => <li key={i}><b>{o.nota}/5</b> {o.comentario}</li>)}</ul></details>}
          <details><summary>Editar</summary><Formulario accion={guardarCharla} boton="Guardar"><Campos ch={ch} /></Formulario></details><Borrar tipo="charla" id={ch.id}>Sale de la agenda y su código deja de servir. Quien asistió conserva sus puntos.</Borrar></article>)}
        <details className="caja"><summary>Agregar charla</summary><Formulario accion={guardarCharla} boton="Agregar" limpiar><Campos /></Formulario></details></section>
      <section className="pila"><h2>Asistentes ({gente.length})</h2><p className="tenue">Speaker suma 100 puntos y voluntario 80, además del check-in.</p>
        {gente.length ? <ul className="puestos">{gente.map((g) => <li key={g.id} style={{ flexWrap: "wrap" }}><Link className="crece" href={`/equipo/personas/${g.id}`}>{g.nombre}</Link>
          <Formulario accion={papel} boton="Guardar" tono="segundo" className="linea"><input type="hidden" name="persona" value={g.id} /><input type="hidden" name="evento" value={e.id} /><select key={g.papel} name="papel" aria-label={`Papel de ${g.nombre}`} defaultValue={g.papel} style={{ width: "auto" }}><option value="asistente">Asistente</option><option value="voluntario">Voluntario</option><option value="speaker">Speaker</option></select></Formulario></li>)}</ul> : <Vacio>Nadie hizo check-in todavía.</Vacio>}</section>
    </main>
  );
}
