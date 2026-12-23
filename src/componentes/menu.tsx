"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  ["/", "Inicio", "M4 11l8-7 8 7v9h-5v-6H9v6H4z"],
  ["/retos", "Retos", "M13 3L5 14h6l-1 7 8-11h-6z"],
  ["/qr", "Mi QR", "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 14v6h-6"],
  ["/muro", "Muro", "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01"],
  ["/perfil", "Perfil", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7"],
] as const;

export function Menu() {
  const ruta = usePathname();
  return (
    <nav className="menu" aria-label="Principal">
      <ul>
        {ITEMS.map(([href, texto, d]) => {
          const activo = href === "/" ? ruta === "/" : ruta.startsWith(href) || (href === "/muro" && ruta.startsWith("/ranking"));
          return (
            <li key={href}>
              <Link href={href} className={href === "/qr" ? "qr" : undefined} aria-current={activo ? "page" : undefined}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={d} /></svg>{texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
