import Link from "next/link";
import QRCode from "qrcode";
import type { Badge as TBadge, Evento, Reto } from "@/lib/juego";
import { estadoReto } from "@/lib/juego";
import { COLORES, estiloTema, GLIFOS, tema, type Color, type NombreGlifo } from "@/lib/tema";
import { fechaLarga, hora } from "@/lib/util";

export function Avatar({ nombre, foto, lado = 44 }: { nombre: string; foto?: string | null; lado?: number }) {
  if (foto) return <img className="avatar" src={`/fotos/${foto}`} alt="" width={lado} height={lado} style={{ width: lado, height: lado }} />;
  const letras = nombre.split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
  return <span className="avatar" aria-hidden="true" style={{ width: lado, height: lado, fontSize: lado * 0.34 }}>{letras}</span>;
}

export const Glifo = ({ g, c }: { g: string; c: string }) =>
  <span className="glifo" style={estiloTema(c)} aria-hidden="true"><svg viewBox="0 0 48 48"><path d={GLIFOS[g as NombreGlifo] ?? GLIFOS.c1} /></svg></span>;

/** Bloques en escalera, como en las credenciales del kit. */
export const Escalera = () =>
  <div className="escalera" aria-hidden="true">{([["c3", "verde", 6, 1], ["c2", "azul", 5, 2], ["a2", "rosa", 6, 3], ["a1", "rosa", 3, 4], ["b1", "morado", 5, 4], ["b2", "verde", 6, 5], ["a3", "azul", 4, 5], ["c1", "naranja", 5, 6]] as const).map(([g, c, x, y]) => <div key={g} style={{ gridArea: `${y} / ${x}` }}><Glifo g={g} c={c} /></div>)}</div>;

/** Un bloque grande con su glifo y dos pequeños en escalera. */
export function DibujoBadge({ icono, color, ganado = true }: { icono: string; color: string; ganado?: boolean }) {
  const n = COLORES.indexOf(color as Color), d = GLIFOS[icono as NombreGlifo] ?? GLIFOS.c1;
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true">
      {ganado ? <><rect y="24" width="72" height="72" fill={tema(color)} /><rect x="72" width="24" height="24" fill={tema(COLORES[(n + 2) % 5]!)} /><rect x="72" y="48" width="24" height="24" fill={tema(COLORES[(n + 3) % 5]!)} /></>
        : <path d="M.5 24.500h71v71H.5zM72.500.5h23v23h-23zM72.500 48.500h23v23h-23z" fill="none" stroke="#4d4d4d" />}
      <path transform="translate(0 24) scale(1.500)" d={d} fill={ganado ? "#000" : "#4d4d4d"} />
    </svg>
  );
}
export function Badge({ b }: { b: TBadge }) {
  return (
    <li className="badge">
      <DibujoBadge icono={b.icono} color={b.color} ganado={!!b.en} />
      <b>{b.nombre}</b>
      <small>{b.descripcion}{b.hasta && (b.en ? " · Edición limitada" : ` · Hasta el ${fechaLarga(b.hasta)}`)}{b.en ? "" : " (pendiente)"}</small>
    </li>
  );
}

export async function Qr({ texto }: { texto: string }) {
  const svg = await QRCode.toString(texto, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  return <div className="qrcaja" role="img" aria-label="Código QR" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function TarjetaEvento({ e, href, extra }: { e: Evento; href?: string; extra?: string }) {
  return (
    <Link className="caja" href={href ?? `/eventos/${e.id}`} style={estiloTema(e.color)}>
      <p className="rotulo">{fechaLarga(e.inicio)} · {hora(e.inicio)}</p>
      <h3>{e.titulo}</h3>
      <p className="tenue">{e.comunidad}{e.lugar && ` · ${e.lugar}`}</p>
      {(extra || !e.publicado) && <p><span className="chapa si">{e.publicado ? extra : "Borrador"}</span></p>}
    </Link>
  );
}

const TIPOS = { foto: "Foto", enlace: "Enlace", codigo: "Código", pregunta: "Pregunta" };
export function TarjetaReto({ r, estado }: { r: Reto; estado?: string }) {
  const e = estadoReto(r);
  return (
    <Link className="caja" href={`/retos/${r.id}`}>
      <div className="fila entre"><span className="rotulo">{r.momento === "fuera" ? "Desde casa" : r.evento}</span><span className="chapa si">+{r.puntos}</span></div>
      <h3>{r.titulo}</h3>
      <p className="tenue">{TIPOS[r.tipo]} · {r.comunidad} · {e === "pronto" ? `abre ${fechaLarga(r.abre)}` : e === "cerrado" ? "cerrado" : `cierra ${fechaLarga(r.cierra)}, ${hora(r.cierra)}`}</p>
      {estado && <p><EstadoEnvio e={estado} /></p>}
    </Link>
  );
}
export const EstadoEnvio = ({ e }: { e: string }) =>
  <span className={`chapa ${e === "aprobado" ? "bien" : e === "rechazado" ? "mal" : ""}`}>{e === "aprobado" ? "Completado" : e === "rechazado" ? "Por corregir" : "En revisión"}</span>;

export function Pestanas({ items, actual }: { items: [string, string][]; actual: string }) {
  return <nav className="pestanas" aria-label="Secciones">{items.map(([href, t]) => <Link key={href} href={href} aria-current={href === actual ? "page" : undefined}>{t}</Link>)}</nav>;
}
export const Vacio = ({ children }: { children: React.ReactNode }) => <p className="vacio">{children}</p>;
