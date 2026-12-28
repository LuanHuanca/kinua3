import { redirect } from "next/navigation";
import { entrarConGoogle } from "@/lib/cuentas";
import { cambiarCodigo, hayGoogle, type Ida } from "@/lib/google";
import { iniciarSesion, origen, rutaInterna, sacarIda } from "@/lib/sesion";
import { Aviso } from "@/lib/util";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, guardada = await sacarIda();
  let destino = "/entrar?google=mal";
  try {
    const ida = JSON.parse(guardada || "{}") as Partial<Ida>, codigo = q.get("code");
    // El estado demuestra que la vuelta es de quien salió desde este navegador.
    if (hayGoogle() && codigo && ida.estado && q.get("state") === ida.estado) {
      await iniciarSesion(await entrarConGoogle(await cambiarCodigo(codigo, ida as Ida, `${await origen()}/entrar/google/vuelta`)));
      destino = rutaInterna(ida.volver);
    }
  } catch (e) {
    if (e instanceof Aviso) destino = /ya tiene cuenta/.test(e.message) ? "/entrar?google=existe" : destino;
    else console.error("Entrada con Google:", e instanceof Error ? e.message : e);
  }
  redirect(destino);
}
