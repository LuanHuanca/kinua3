"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  ["/", "Inicio", "M4 11l8-7 8 7v9h-5v-6H9v6H4z"],
  ["/eventos", "Eventos", "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"],
  ["/retos", "Retos", "M13 3L5 14h6l-1 7 8-11h-6z"],
  ["/muro", "Muro", "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01"],
  ["/ranking", "Ranking", ""],
  ["/swag", "Swag", ""],
] as const;
const es = (ruta: string, href: string) => (href === "/" ? ruta === "/" : ruta.startsWith(href));

/** En laptop va arriba; en el teléfono, abajo y con las cuatro primeras más el perfil. */
export function Menu({ abajo = false }: { abajo?: boolean }) {
  const ruta = usePathname();
  const items = abajo ? [...ITEMS.slice(0, 4), ["/perfil", "Perfil", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7"] as const] : ITEMS;
  return (
    <nav className={abajo ? "menu" : "arriba"} aria-label={abajo ? "Principal, abajo" : "Principal"}>
      <ul>{items.map(([href, texto, d]) => <li key={href}><Link href={href} aria-current={es(ruta, href) ? "page" : undefined}>
        {abajo && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>}{texto}</Link></li>)}</ul>
    </nav>
  );
}

const PANEL = [["/equipo", "Eventos"], ["/equipo/retos", "Retos"], ["/equipo/revision", "Revisión"], ["/equipo/badges", "Badges"], ["/equipo/swag", "Swag"], ["/equipo/reporte", "Reporte"], ["/equipo/comunidades", "Comunidades"], ["/equipo/papelera", "Papelera"]] as const;
export function MenuEquipo() {
  const ruta = usePathname();
  if (ruta.startsWith("/equipo/charlas") || /\/(puerta|sorteo)$/.test(ruta)) return null; // Se proyecta o se usa en la puerta.
  const activo = (h: string) => (h === "/equipo" ? ruta === h || ruta.startsWith("/equipo/eventos") : ruta.startsWith(h) || (h === "/equipo/reporte" && ruta.startsWith("/equipo/personas")));
  return <div className="panel"><nav className="pestanas" aria-label="Panel del equipo">{PANEL.map(([h, t]) => <Link key={h} href={h} aria-current={activo(h) ? "page" : undefined}>{t}</Link>)}</nav></div>;
}
