import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "./globals.css";
import { Firma } from "@/componentes/firma";
import { Menu } from "@/componentes/menu";
import { comunidadesDe } from "@/lib/cuentas";
import { cambiarVista } from "@/lib/acciones";
import { comoUsuario, yo } from "@/lib/sesion";

export const metadata: Metadata = { title: { default: "Kinua", template: "%s · Kinua" }, description: "Asistencia, retos y badges de las comunidades AWS de Bolivia." };
export const viewport: Viewport = { themeColor: "#000000" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const p = await yo();
  const equipo = p && (p.es_admin || (await comunidadesDe(p, "atender")).length > 0);
  return (
    <html lang="es">
      <body>
        <header className="barra"><div>
          <Link className="marca" href="/">
            <Firma />
            <b>Kinua</b>
          </Link>
          {equipo ? (await comoUsuario() ? <form action={cambiarVista}><button className="segundo">Volver a Equipo</button></form> : <Link className="boton segundo" href="/equipo">Equipo</Link>) : !p && <Link className="boton" href="/entrar">Entrar</Link>}
        </div></header>
        {children}
        <footer className="pie">
          <Firma /><p>Hecho por la comunidad, para la comunidad.</p>
          <p><Link href="/privacidad">Privacidad</Link> · <Link href="/eventos">Eventos</Link></p>
        </footer>
        {p && <Menu />}
      </body>
    </html>
  );
}
