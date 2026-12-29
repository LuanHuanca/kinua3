import Link from "next/link";
import { Formulario } from "./formulario";
import { enviar } from "@/lib/acciones";
import type { Reto } from "@/lib/juego";

/** Enviar la foto de un reto sin salir del muro. */
export function SubirFoto({ retos, pendientes }: { retos: Reto[]; pendientes: number }) {
  return <>
    {pendientes > 0 && <p className="caja">{`Tienes ${pendientes} ${pendientes === 1 ? "envío" : "envíos"} en revisión. Sumas los puntos cuando el equipo apruebe.`} <Link href="/retos?ver=mios">Ver los míos</Link></p>}
    {retos.length > 0 && <details className="caja"><summary>Subir mi foto y ganar puntos</summary>
      <Formulario accion={enviar} boton="Enviar a revisión" limpiar>
        <input type="hidden" name="compartir" value="si" />
        <label>¿Para qué reto?<select name="reto" required>{retos.map((r) => <option key={r.id} value={r.id}>{r.titulo} · +{r.puntos}</option>)}</select></label>
        <label>Foto (JPG, PNG o WebP)<input type="file" name="foto" accept="image/jpeg,image/png,image/webp" required /></label>
        <label>Cuéntanos algo (opcional)<textarea name="texto" maxLength={1000} /></label>
        <label className="opcion"><input type="checkbox" required />Las personas que salen en la foto están de acuerdo</label>
        <p className="tenue">El equipo la revisa y luego aparece aquí con tu nombre. Si prefieres que solo la vea el equipo, envíala desde <Link href="/retos">Retos</Link>.</p>
      </Formulario></details>}
  </>;
}
