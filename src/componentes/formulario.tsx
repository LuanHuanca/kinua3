"use client";
import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { Estado } from "@/lib/acciones";

/** Formulario con mensaje de resultado. Si hay un error, conserva lo escrito. */
export function Formulario({ accion, boton, children, className, tono = "", limpiar = false }: {
  accion: (e: Estado, f: FormData) => Promise<Estado>; boton?: string; children?: ReactNode; className?: string; tono?: string; limpiar?: boolean;
}) {
  const [estado, enviar, ocupado] = useActionState(accion, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (estado?.ok && limpiar) ref.current?.reset(); }, [estado, limpiar]);
  return (
    <form ref={ref} action={enviar} className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (ocupado) return;
        const datos = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => enviar(datos));
      }}>
      {children}
      {boton && <button className={tono} disabled={ocupado}>{ocupado ? "Un momento…" : boton}</button>}
      <div aria-live="polite" style={{ flexBasis: "100%" }} hidden={!estado?.ok && !estado?.error}>
        {estado?.error && <p className="aviso mal">{estado.error}</p>}
        {estado?.ok && <p className="aviso">{estado.ok}</p>}
        {estado?.enlace && <input readOnly value={estado.enlace} aria-label="Enlace" onFocus={(e) => e.target.select()} />}
      </div>
    </form>
  );
}
