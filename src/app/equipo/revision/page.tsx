import Link from "next/link";
import { Formulario } from "@/componentes/formulario";
import { Vacio } from "@/componentes/piezas";
import { decidir, ocultar } from "@/lib/acciones";
import { todas } from "@/lib/db";
import { exigirEquipo } from "@/lib/sesion";
export const metadata = { title: "Revisión" };
type Fila = { id: number; texto: string; enlace: string; foto: string | null; compartir: number; persona: string; reto: string; puntos: number; descripcion: string; repetida: number };
export default async function Revision() {
  const { comunidades } = await exigirEquipo("organizar");
  const ids = JSON.stringify(comunidades.map((c) => c.id));
  const pend = todas<Fila>(`SELECT x.id, x.texto, x.enlace, x.foto, x.compartir, p.nombre persona, r.titulo reto, r.puntos, r.descripcion,
    x.foto_hash IS NOT NULL AND EXISTS (SELECT 1 FROM envios y WHERE y.foto_hash = x.foto_hash AND y.id <> x.id) repetida
    FROM envios x JOIN personas p ON p.id = x.persona_id JOIN retos r ON r.id = x.reto_id
    WHERE x.estado = 'pendiente' AND r.comunidad_id IN (SELECT value FROM json_each(?)) ORDER BY x.id LIMIT 30`, ids);
  const visibles = todas<{ id: number; persona: string; reto: string }>(`SELECT x.id, p.nombre persona, r.titulo reto FROM envios x JOIN personas p ON p.id = x.persona_id JOIN retos r ON r.id = x.reto_id
    WHERE x.estado = 'aprobado' AND x.compartir = 1 AND r.comunidad_id IN (SELECT value FROM json_each(?)) ORDER BY x.id DESC LIMIT 30`, ids);
  return (
    <main className="pagina">
      <section className="pila"><p><Link href="/equipo">← Equipo</Link></p><h1>Revisión</h1></section>
      {!pend.length && <Vacio>Todo al día.</Vacio>}
      {pend.map((x) => <article className="caja" key={x.id}><p className="rotulo">{x.reto} · +{x.puntos}</p><h3>{x.persona}</h3>
        {!!x.repetida && <p className="aviso mal">Esta misma foto ya se envió antes.</p>}
        {x.foto && <img src={`/fotos/${x.foto}`} alt={`Envío de ${x.persona}`} />}{x.texto && <p className="pre">{x.texto}</p>}{x.enlace && <a href={x.enlace} target="_blank" rel="noreferrer nofollow">{x.enlace}</a>}
        <p className="tenue">{x.compartir ? "Al aprobarlo se publica en el muro." : "No se publica: pidió que solo lo vea el equipo."}</p>
        <details><summary>Ver instrucciones</summary><p className="pre">{x.descripcion}</p></details>
        <Formulario accion={decidir} boton="Aprobar"><input type="hidden" name="envio" value={x.id} /><input type="hidden" name="decision" value="aprobar" /></Formulario>
        <details><summary>Rechazar</summary><Formulario accion={decidir} boton="Rechazar" tono="segundo"><input type="hidden" name="envio" value={x.id} /><input type="hidden" name="decision" value="rechazar" /><label>Motivo<input name="motivo" required maxLength={300} /></label></Formulario></details></article>)}
      {visibles.length > 0 && <details className="caja"><summary>Quitar algo del muro</summary><ul className="puestos">{visibles.map((v) => <li key={v.id}><p className="crece">{v.persona}<br /><span className="tenue">{v.reto}</span></p><Formulario accion={ocultar} boton="Quitar" tono="segundo"><input type="hidden" name="envio" value={v.id} /></Formulario></li>)}</ul></details>}
    </main>
  );
}
