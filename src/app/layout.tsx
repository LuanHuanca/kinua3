import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Menu } from "@/componentes/menu";
import { comunidadesDe } from "@/lib/cuentas";
import { yo } from "@/lib/sesion";

export const metadata: Metadata = { title: { default: "Kinua", template: "%s · Kinua" }, description: "Asistencia, retos y badges de las comunidades AWS de Bolivia." };
export const viewport: Viewport = { themeColor: "#000000" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const p = await yo();
  const equipo = p && (p.es_admin || comunidadesDe(p, "atender").length > 0);
  return (
    <html lang="es">
      <body>
        <header className="barra"><div>
          <Link className="marca" href="/">
            <img src="/marca/aws-logo.svg" alt="AWS" width={50} height={30} />
            <span><b>Kinua</b><small>Comunidades Bolivia</small></span>
          </Link>
          {equipo ? <Link className="boton segundo" href="/equipo">Equipo</Link> : !p && <Link className="boton" href="/entrar">Entrar</Link>}
        </div></header>
        {children}
        <footer className="pie">
          <p>Hecho por la comunidad, para la comunidad.</p>
          <p><Link href="/privacidad">Privacidad</Link> · <Link href="/eventos">Eventos</Link></p>
        </footer>
        {p && <Menu />}
      </body>
    </html>
  );
}
