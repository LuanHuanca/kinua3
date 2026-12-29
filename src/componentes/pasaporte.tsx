import Link from "next/link";
import { Firma } from "./firma";
import { Avatar, Badge, Escalera, Glifo } from "./piezas";
import type { Persona } from "@/lib/cuentas";
import { todas } from "@/lib/db";
import { badgesDe, nivelDe, xpDelAnio } from "@/lib/juego";
import { estiloTema, GLIFOS } from "@/lib/tema";
import { GRUPO } from "@/lib/grupo";
import { horaLocal } from "@/lib/util";

const GLIFO_SELLO = Object.keys(GLIFOS);
const REDES: Record<string, string> = { builder: "Builder Center", linkedin: "LinkedIn", github: "GitHub", web: "Web" };
export async function Pasaporte({ p, propio, children }: { p: Persona; propio: boolean; children?: React.ReactNode }) {
  const anio = horaLocal().slice(0, 4);
  const [xp, badges, eventos] = await Promise.all([xpDelAnio(p.id, anio), badgesDe(p.id), todas<{ id: number; titulo: string; dia: string; color: string; papel: string }>(
    "SELECT e.id, e.titulo, substr(e.inicio,1,10) dia, e.color, x.papel FROM participaciones x JOIN eventos e ON e.id = x.evento_id WHERE x.persona_id = ? ORDER BY e.inicio DESC", p.id)]);
  const enlaces = Object.entries(JSON.parse(p.enlaces) as Record<string, string>).filter(([k]) => REDES[k]);
  const [nombre, ...resto] = p.nombre.split(" ");
  const ganados = badges.filter((b) => b.en), faltan = badges.filter((b) => !b.en);
  return (
    <div className="tablero al-reves"><aside className="pila">
      <section className="credencial">
        <Escalera />
        <div className="datos"><Avatar nombre={p.nombre} foto={p.foto} lado={96} /><h1>{nombre}<span>{resto.join(" ")}</span></h1>{p.ocupacion && <p className="tenue">{p.ocupacion}</p>}</div>
        <p className="nivel">Nivel {nivelDe(xp).nombre}</p>
        <dl className="cifras"><div><dt>Eventos</dt><dd>{eventos.length}</dd></div><div><dt>XP {anio}</dt><dd>{xp}</dd></div><div><dt>Badges</dt><dd>{ganados.length}</dd></div></dl>
        <div className="base"><Firma /><span>{GRUPO.nombre}</span></div>
      </section>
      {enlaces.length > 0 && <div className="fila">{enlaces.map(([k, v]) => <a key={k} className="boton segundo" href={v} target="_blank" rel="noreferrer nofollow">{REDES[k]}</a>)}</div>}
      {children}
      </aside><div className="pila centro">
      <section className="pila"><h2>Badges</h2>{ganados.length ? <ul className="badges">{ganados.map((b) => <Badge key={b.id} b={b} compartir={propio} />)}</ul> : <p className="tenue">El primero llega con el primer check-in.</p>}
        {propio && faltan.length > 0 && <details open={!ganados.length}><summary>Por conseguir ({faltan.length})</summary><ul className="badges">{faltan.map((b) => <Badge key={b.id} b={b} />)}</ul></details>}</section>
      {eventos.length > 0 && <section className="pila"><h2>Sellos</h2><div className="sellos">{eventos.map((e) => <Link key={e.id} className="sello" href={`/eventos/${e.id}`} style={estiloTema(e.color)}><Glifo g={GLIFO_SELLO[e.id % 12]!} c={e.color} /><b>{e.titulo.length > 34 ? `${e.titulo.slice(0, 32)}…` : e.titulo}</b>{e.dia.split("-").reverse().join(".")}</Link>)}</div></section>}
    </div></div>
  );
}
