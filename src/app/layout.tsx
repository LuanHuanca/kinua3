import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "./globals.css";
import { Cuenta, type Tema } from "@/componentes/cuenta";
import { Firma } from "@/componentes/firma";
import { Menu } from "@/componentes/menu";
import { Avatar, Qr } from "@/componentes/piezas";
import { QrFlotante } from "@/componentes/qr-flotante";
import { comunidadesDe } from "@/lib/cuentas";
import { GRUPO } from "@/lib/grupo";
import { comoUsuario, origen, yo } from "@/lib/sesion";

export const metadata: Metadata = { title: { default: `Kinua · ${GRUPO.nombre}`, template: `%s · Kinua` }, description: `Asistencia, retos y badges de ${GRUPO.nombre}, ${GRUPO.lugar}.` };
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#121419" }] };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const p = await yo();
  const equipo = !!p && (!!p.es_admin || (await comunidadesDe(p, "atender")).length > 0), usuario = await comoUsuario();
  const elegido = (await cookies()).get("kinua_tema")?.value, tema: Tema = elegido === "claro" || elegido === "oscuro" ? elegido : "auto";
  return (
    <html lang="es" data-tema={tema} suppressHydrationWarning>
      <body className={p ? "con-menu" : undefined}>
        <header className="barra"><div>
          <Link className="marca" href="/"><Firma /><span><b>Kinua</b><small>{GRUPO.nombre}</small></span></Link>
          {p && <Menu />}
          <div className="lado">
            {equipo && !usuario && <Link className="boton segundo" href="/equipo">Equipo</Link>}
            {!p && <Link className="boton" href="/entrar">Entrar</Link>}
            <Cuenta persona={p && { nombre: p.nombre, correo: p.correo }} avatar={p && <Avatar nombre={p.nombre} foto={p.foto} lado={32} />} equipo={equipo} comoUsuario={usuario} tema={tema} />
          </div>
        </div></header>
        {children}
        <footer className="pie"><div>
          <Firma />
          <p><b>{GRUPO.nombre}</b><br />{GRUPO.lugar}. {GRUPO.lema}</p>
          <p><Link href="/eventos">Eventos</Link> · <a href={GRUPO.enlace} target="_blank" rel="noreferrer">Meetup</a> · <Link href="/privacidad">Privacidad</Link></p>
        </div></footer>
        {p && <><QrFlotante codigo={p.qr}><Qr texto={`${await origen()}/c/${p.qr}`} /></QrFlotante><Menu abajo /></>}
      </body>
    </html>
  );
}
