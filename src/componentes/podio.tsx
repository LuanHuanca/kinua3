import Link from "next/link";
import { Avatar, Dibujo } from "./piezas";
import type { Puesto } from "@/lib/juego";
import { COLORES } from "@/lib/tema";

const DIBUJO = ["illimani", "teleferico", "bus", "saltena", "llama"], COLOR = ["naranja", "morado", "verde", "rosa", "azul"] as (typeof COLORES)[number][];

/** Los cinco primeros. La `key` llega al navegador: con el id se reconocería a quien usa alias. En el código van del 1 al 5, para quien usa lector de pantalla; el estilo pone al primero en el centro. */
export const Podio = ({ lista, yo }: { lista: Puesto[]; yo: number }) =>
  <ol className="podio">{lista.map((x, i) => (
    <li key={i} className={x.id === yo ? "yo" : undefined} style={{ "--i": i } as React.CSSProperties}>
      <Avatar nombre={x.nombre} foto={x.foto} lado={i ? 52 : 68} />
      <p>{x.slug ? <Link href={`/p/${x.slug}`}>{x.nombre}</Link> : <b>{x.nombre}</b>}{x.id === yo && <span className="tenue"> (tú)</span>}</p>
      <b className="xp">{x.xp}<small> XP</small></b>
      <div className="escalon"><Dibujo g={DIBUJO[i]!} c={COLOR[i]!} /><b><span className="oculto">Puesto </span>{x.puesto}</b></div>
    </li>))}</ol>;
