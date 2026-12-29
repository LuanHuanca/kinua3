import { notFound } from "next/navigation";
import { Formulario } from "@/componentes/formulario";
import { Muro } from "@/componentes/muro";
import { EstadoEnvio } from "@/componentes/piezas";
import { dejarDeCompartir, enviar } from "@/lib/acciones";
import { una } from "@/lib/db";
import { envioDe, estadoReto, muro, reto } from "@/lib/juego";
import { exigirSesion } from "@/lib/sesion";
import { fechaLarga, hora, idDe } from "@/lib/util";

export default async function PaginaReto({ params }: PageProps<"/retos/[id]">) {
  const id = idDe((await params).id);
  const [p, r] = await Promise.all([exigirSesion(`/retos/${id}`), reto(id)]);
  if (!r || (r.evento_id && !r.publicado)) notFound();
  const estado = estadoReto(r);
  const [x, presente, otros] = await Promise.all([
    envioDe(p.id, r.id), r.momento === "fuera" || una<{ si: number }>("SELECT 1 si FROM participaciones WHERE persona_id = ? AND evento_id = ?", p.id, r.evento_id), muro(p.id, { reto: r.id }),
  ]);
  if (r.borrado && !x) notFound();
  const libre = r.tipo === "foto" || r.tipo === "enlace";
  return (
    <main className="pagina media">
      <section className="pila">
        <p className="rotulo">{r.momento === "fuera" ? "Desde casa" : r.evento} · {r.comunidad}</p>
        <h1>{r.titulo}</h1>
        <p className="fila"><span className="chapa si">+{r.puntos} puntos</span><span className="tenue">{estado === "pronto" ? `Abre ${fechaLarga(r.abre)}, ${hora(r.abre)}` : estado === "cerrado" ? "Cerrado" : `Cierra ${fechaLarga(r.cierra)}, ${hora(r.cierra)}`}</span></p>
        <p className="pre">{r.descripcion}</p>
      </section>
      {x && <section className="caja"><p><EstadoEnvio e={x.estado} /></p>
        {x.estado === "pendiente" && <p>El equipo lo está revisando. Cuando lo apruebe, sumas los puntos.</p>}
        {x.estado === "rechazado" && <p>Motivo: {x.motivo}{estado === "abierto" && " Puedes corregirlo y enviarlo otra vez."}</p>}
        {x.foto && <img src={`/fotos/${x.foto}`} alt="Tu foto" style={{ maxHeight: 260 }} />}
        {!!x.compartir && <Formulario accion={dejarDeCompartir} boton="Quitar del muro" tono="segundo"><input type="hidden" name="envio" value={x.id} /></Formulario>}
      </section>}
      {estado === "abierto" && !presente && <p className="aviso mal">Este reto es para quienes hicieron check-in en el evento.</p>}
      {estado === "abierto" && presente && (!x || x.estado === "rechazado") && (
        <section className="pila"><h2>Tu respuesta</h2>
          <Formulario accion={enviar} boton={libre ? "Enviar a revisión" : "Comprobar"}>
            <input type="hidden" name="reto" value={r.id} />
            {r.tipo === "foto" && <label>Foto (JPG, PNG o WebP)<input type="file" name="foto" accept="image/jpeg,image/png,image/webp" required /></label>}
            {r.tipo === "enlace" && <label>Enlace<input type="url" name="enlace" placeholder="https://" required maxLength={500} /></label>}
            {libre ? <label>¿Cómo lo hiciste? (opcional)<textarea name="texto" maxLength={1000} /></label> : <label>{r.tipo === "codigo" ? "Código" : "Respuesta"}<input name="texto" required autoComplete="off" /></label>}
            {libre && <fieldset><legend>¿Quién puede verlo?</legend>
              <label className="opcion"><input type="radio" name="compartir" value="si" required />Compartir en el muro con mi nombre, para inspirar a otros</label>
              <label className="opcion"><input type="radio" name="compartir" value="no" />Solo el equipo que revisa</label></fieldset>}
            {r.tipo === "foto" && <label className="opcion"><input type="checkbox" required />Las personas que salen en la foto están de acuerdo</label>}
          </Formulario></section>
      )}
      {otros.length > 0 && <section className="pila"><h2>Cómo lo hicieron otros</h2><Muro lista={otros} /></section>}
    </main>
  );
}
