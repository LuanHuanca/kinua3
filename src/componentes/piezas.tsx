import Link from "next/link";
import QRCode from "qrcode";
import type { Badge as TBadge, Evento, Reto } from "@/lib/juego";
import { estadoReto } from "@/lib/juego";
import { estiloTema, ICONOS, tema } from "@/lib/tema";
import { fechaLarga, hora } from "@/lib/util";

export function Avatar({ nombre, foto, lado = 44 }: { nombre: string; foto?: string | null; lado?: number }) {
  if (foto) return <img className="avatar" src={`/fotos/${foto}`} alt="" width={lado} height={lado} style={{ width: lado, height: lado }} />;
  const letras = nombre.split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
  return <span className="avatar" aria-hidden="true" style={{ width: lado, height: lado, fontSize: lado * 0.36 }}>{letras}</span>;
}

export function DibujoBadge({ icono, color, ganado = true }: { icono: string; color: string; ganado?: boolean }) {
  const [a, c, p] = ganado ? tema(color) : ["#252530", "#7e7e94", "#7e7e94"];
  return (
    <svg viewBox="0 0 84 94" aria-hidden="true">
      <path d="M42 2l38 22v46L42 92 4 70V24z" fill={ganado ? p : "#0a0a0f"} stroke={ganado ? c : "#3a3a4a"} strokeWidth="3" strokeDasharray={ganado ? undefined : "5 4"} />
      <path d="M42 11l30 17.500v37L42 83 12 65.500v-37z" fill={a} />
      <g transform="translate(20 25) scale(1.840)" fill="none" stroke={ganado ? "#000" : c} strokeWidth="1.600" strokeLinejoin="round" strokeLinecap="round"><path d={ICONOS[icono] ?? ICONOS.estrella} /></g>
    </svg>
  );
}
export function Badge({ b }: { b: TBadge }) {
  return (
    <li className="badge">
      <DibujoBadge icono={b.icono} color={b.color} ganado={!!b.en} />
      <b>{b.nombre}</b>
      <small>{b.descripcion}{b.en ? "" : " (pendiente)"}</small>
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
