"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/** Botón flotante que abre el QR sin salir de la página. El QR ya viene cargado: en un evento la red puede fallar. */
export function QrFlotante({ codigo, children }: { codigo: string; children: ReactNode }) {
  const ruta = usePathname(), ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.close(); }, [ruta]);
  if (ruta === "/qr" || ruta.startsWith("/equipo/charlas") || ruta.endsWith("/sorteo")) return null;
  return <>
    <Link href="/qr" className="flota" aria-label="Mostrar mi QR" onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); ref.current?.showModal(); }}>
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 14v6h-6" /></svg><span>Mi QR</span>
    </Link>
    <dialog ref={ref} className="dialogo" aria-label="Mi QR" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div><h2>Mi QR</h2><p className="tenue">Muéstralo en la puerta y en la mesa de swag.</p>{children}<p className="codigo">{codigo}</p>
        <div className="fila"><Link className="boton segundo crece" href="/qr">Marcar una charla</Link><button className="crece" onClick={() => ref.current?.close()}>Cerrar</button></div></div>
    </dialog>
  </>;
}
