import Link from "next/link";
import { Avatar } from "./piezas";
import { aplaudir } from "@/lib/acciones";
import type { Publicacion } from "@/lib/juego";
export function Muro({ lista }: { lista: Publicacion[] }) {
  return (
    <div className="muro">
      {lista.map((x) => (
        <article className="caja" key={x.id}>
          <div className="fila"><Avatar nombre={x.persona} foto={x.avatar} lado={38} /><p className="crece">{x.slug ? <Link href={`/p/${x.slug}`}>{x.persona}</Link> : <b>{x.persona}</b>}<br /><span className="tenue">{x.comunidad}</span></p></div>
          {x.foto && <img className="foto" src={`/fotos/${x.foto}`} alt={`Foto de ${x.persona} para el reto ${x.reto}`} loading="lazy" />}
          <div className="pila">
            <Link href={`/retos/${x.reto_id}`} className="rotulo">{x.reto}</Link>
            {x.texto && <p className="pre">{x.texto}</p>}
            {x.enlace && <a href={x.enlace} target="_blank" rel="noreferrer nofollow">{new URL(x.enlace).hostname} ↗</a>}
            <form action={aplaudir}><input type="hidden" name="envio" value={x.id} /><button className="aplauso" aria-pressed={!!x.mio} style={{ justifySelf: "start" }}>Aplaudir · {x.aplausos}</button></form>
          </div>
        </article>
      ))}
    </div>
  );
}
