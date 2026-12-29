import Link from "next/link";
import QRCode from "qrcode";
import type { Badge as TBadge, Evento, Reto } from "@/lib/juego";
import { estadoReto } from "@/lib/juego";
import { DIBUJOS, pintar, type NombreDibujo } from "@/lib/dibujos";
import { COLORES, estiloTema, GLIFOS, tema, type Color, type NombreGlifo } from "@/lib/tema";
import { fechaLarga, hora, mesCorto } from "@/lib/util";

export function Avatar({ nombre, foto, lado = 44 }: { nombre: string; foto?: string | null; lado?: number }) {
  if (foto) return <img className="avatar" src={`/fotos/${foto}`} alt="" loading="lazy" width={lado} height={lado} style={{ width: lado, height: lado }} />;
  const letras = nombre.split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
  return <span className="avatar" aria-hidden="true" style={{ width: lado, height: lado, fontSize: lado * 0.34 }}>{letras}</span>;
}

export const Glifo = ({ g, c }: { g: string; c: string }) =>
  <span className="glifo" style={estiloTema(c)} aria-hidden="true"><svg viewBox="0 0 48 48"><path d={GLIFOS[g as NombreGlifo] ?? GLIFOS.c1} /></svg></span>;

/** Bloques en escalera, como en las credenciales del kit. */
export const Escalera = () =>
  <div className="escalera" aria-hidden="true">{([["c3", "verde", 6, 1], ["c2", "azul", 5, 2], ["a2", "rosa", 6, 3], ["a1", "rosa", 3, 4], ["b1", "morado", 5, 4], ["b2", "verde", 6, 5], ["a3", "azul", 4, 5], ["c1", "naranja", 5, 6]] as const).map(([g, c, x, y]) => <div key={g} style={{ gridArea: `${y} / ${x}` }}><Glifo g={g} c={c} /></div>)}</div>;

const trazo = (icono: string, n: string, f: string, b: string) =>
  Object.hasOwn(DIBUJOS, icono) ? pintar(icono as NombreDibujo, n, f, b) : `<path fill="${n}" d="${GLIFOS[icono as NombreGlifo] ?? GLIFOS.c1}"/>`;
/** El mismo dibujo como archivo suelto, para la tarjeta de compartir. */
export const svgDibujo = (g: string, c: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="960" height="960">${trazo(g, "#000", tema(c), "#fff")}</svg>`;
export const Dibujo = ({ g, c }: { g: string; c: string }) =>
  <span className="glifo" style={estiloTema(c)} aria-hidden="true"><svg viewBox="0 0 48 48" dangerouslySetInnerHTML={{ __html: trazo(g, "#000", tema(c), "#fff") }} /></span>;

/** Un bloque grande con su dibujo y dos pequeños en escalera. Los trazos son fijos: nada viene de la persona. */
export function DibujoBadge({ icono, color, ganado = true, titulo }: { icono: string; color: string; ganado?: boolean; titulo?: string }) {
  const n = COLORES.indexOf(color as Color), otro = (i: number) => (ganado ? tema(COLORES[(n + i) % 5]!) : "var(--s2)");
  return (
    <svg className="dibujo" viewBox="0 0 96 96" role={titulo ? "img" : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      <rect y="24" width="72" height="72" rx="8" fill={ganado ? tema(color) : "var(--s2)"} /><rect x="74" y="2" width="20" height="20" rx="3" fill={otro(2)} /><rect x="74" y="50" width="20" height="20" rx="3" fill={otro(3)} />
      <g transform="translate(3 27) scale(1.375)" dangerouslySetInnerHTML={{ __html: trazo(icono, ganado ? "#000" : "var(--apagado)", ganado ? tema(color) : "var(--s2)", ganado ? "#fff" : "var(--s2)") }} />
    </svg>
  );
}
/** La portada: La Paz en bloques de color. */
export const Mosaico = () =>
  <div className="mosaico" aria-hidden="true">{(["teleferico", "c3", "saltena", "a2", "illimani", "bus", "chakana", "b2", "llama", "zampona", "c2", "sombrero", "d3", "marraqueta", "charango", "a1"] as const).map((g, i) => <Dibujo key={g} g={g} c={COLORES[(i * 2 + (i >> 2)) % 5]!} />)}</div>;
export function Badge({ b, compartir = false }: { b: TBadge; compartir?: boolean }) {
  return (
    <li className="badge">
      <DibujoBadge icono={b.icono} color={b.color} ganado={!!b.en} />
      <b>{b.nombre}</b>
      <small>{b.descripcion}{b.hasta && (b.en ? " · Edición limitada" : ` · Hasta el ${fechaLarga(b.hasta)}`)}{b.en ? "" : " (pendiente)"}</small>
      {compartir && <Link className="mas" href={`/tarjeta?tipo=badge&id=${b.id}`} aria-label={`Compartir el badge ${b.nombre}`}>Compartir</Link>}
    </li>
  );
}

/** La foto del artículo o, si no tiene, un bloque con la marca. */
export const FotoSwag = ({ a }: { a: { id: number; nombre: string; foto: string | null } }) => a.foto
  ? <img className="producto" src={`/fotos/${a.foto}`} alt={a.nombre} loading="lazy" />
  : <div className="producto sin-foto"><Glifo g={Object.keys(GLIFOS)[a.id % 12]!} c={COLORES[a.id % 5]!} /></div>;

export async function Qr({ texto }: { texto: string }) {
  const svg = await QRCode.toString(texto, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  return <div className="qrcaja" role="img" aria-label="Código QR" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function TarjetaEvento({ e, href, extra }: { e: Evento; href?: string; extra?: string }) {
  return (
    <Link className="caja cita" href={href ?? `/eventos/${e.id}`} style={estiloTema(e.color)}>
      <p className="dia" aria-hidden="true"><b>{Number(e.inicio.slice(8, 10))}</b>{mesCorto(e.inicio)}</p>
      <div className="crece"><h3>{e.titulo}</h3>
        <p className="tenue">{fechaLarga(e.inicio)} · {hora(e.inicio)}</p>
        <p className="tenue">{e.comunidad}{e.lugar && ` · ${e.lugar.split(",")[0]}`}</p>
        {(extra || !e.publicado) && <p><span className="chapa si">{e.publicado ? extra : "Borrador"}</span></p>}</div>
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
