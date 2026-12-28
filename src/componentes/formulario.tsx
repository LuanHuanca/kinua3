"use client";
import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import type { Estado } from "@/lib/acciones";

/** Achica en el teléfono las fotos grandes, porque el servidor no recibe envíos de más de 4 MB. */
async function aligerar(f: File): Promise<File> {
  if (!f.type.startsWith("image/") || f.size < 3_500_000) return f;
  try {
    const img = await createImageBitmap(f), k = Math.min(1, 2400 / Math.max(img.width, img.height));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(img.width * k);
    lienzo.height = Math.round(img.height * k);
    lienzo.getContext("2d")!.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    const b = await new Promise<Blob | null>((r) => lienzo.toBlob(r, "image/jpeg", 0.85));
    return b && b.size < f.size ? new File([b], "foto.jpg", { type: "image/jpeg" }) : f;
  } catch {
    return f;
  }
}

/** Formulario con mensaje de resultado. Si hay un error, conserva lo escrito. */
export function Formulario({ accion, boton, children, className, tono = "", limpiar = false }: {
  accion: (e: Estado, f: FormData) => Promise<Estado>; boton?: string; children?: ReactNode; className?: string; tono?: string; limpiar?: boolean;
}) {
  const [estado, enviar, enviando] = useActionState(accion, null);
  const [preparando, setPreparando] = useState(false);
  const ocupado = enviando || preparando;
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (estado?.ok && limpiar) ref.current?.reset(); }, [estado, limpiar]);
  return (
    <form ref={ref} action={enviar} className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        if (ocupado) return;
        const datos = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        const fotos = [...datos].filter((x): x is [string, File] => x[1] instanceof File);
        if (fotos.length) {
          setPreparando(true);
          for (const [k, f] of fotos) datos.set(k, await aligerar(f));
          setPreparando(false);
        }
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
