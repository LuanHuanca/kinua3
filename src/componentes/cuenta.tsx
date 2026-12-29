"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cambiarVista, salir } from "@/lib/acciones";

const TEMAS = [["claro", "Claro"], ["oscuro", "Oscuro"], ["auto", "Automático"]] as const;
export type Tema = (typeof TEMAS)[number][0];

/** El botón de tres líneas: cuenta, tema y cerrar sesión. Sin JavaScript también abre. */
export function Cuenta({ persona, avatar, equipo, comoUsuario, tema: inicial }: {
  persona?: { nombre: string; correo: string }; avatar?: ReactNode; equipo: boolean; comoUsuario: boolean; tema: Tema;
}) {
  const ruta = usePathname(), ref = useRef<HTMLDetailsElement>(null);
  const [tema, setTema] = useState(inicial);
  const cerrar = () => { if (ref.current) ref.current.open = false; };
  useEffect(cerrar, [ruta]);
  useEffect(() => {
    const fuera = (e: Event) => { if (!ref.current?.contains(e.target as Node)) cerrar(); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape" && ref.current?.open) { cerrar(); ref.current.querySelector("summary")?.focus(); } };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", tecla); };
  }, []);
  const elegir = (t: Tema) => {
    setTema(t);
    document.cookie = `kinua_tema=${t}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.dataset.tema = t;
  };
  return (
    <details className="cuenta" ref={ref}>
      <summary aria-label="Menú de tu cuenta">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>{avatar}
      </summary>
      <div className="hoja" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) cerrar(); }}>
        {persona ? <>
          <p className="quien"><b>{persona.nombre}</b><span className="tenue">{persona.correo}</span></p>
          <ul><li><Link href="/perfil">Mi perfil</Link></li><li><Link href="/perfil/editar">Editar mis datos</Link></li><li><Link href="/qr">Mi QR</Link></li><li><Link href="/ranking">Ranking</Link></li><li><Link href="/swag">Swag</Link></li></ul>
          {equipo && <div className="grupo">{comoUsuario
            ? <form action={cambiarVista}><button className="fila-menu">Volver a Equipo</button></form>
            : <><Link href="/equipo">Panel del equipo</Link><form action={cambiarVista}><input type="hidden" name="vista" value="usuario" /><button className="fila-menu">Ver como usuario</button></form></>}</div>}
        </> : <ul><li><Link href="/entrar">Entrar</Link></li><li><Link href="/registro">Crear mi cuenta</Link></li><li><Link href="/eventos">Eventos</Link></li></ul>}
        <div className="grupo"><p className="tenue" id="tema">Tema</p>
          <div className="temas" role="group" aria-labelledby="tema">{TEMAS.map(([k, t]) => <button type="button" key={k} aria-pressed={tema === k} onClick={() => elegir(k)}>{t}</button>)}</div></div>
        {persona && <div className="grupo"><form action={salir}><button className="fila-menu salir">Cerrar sesión</button></form></div>}
      </div>
    </details>
  );
}
