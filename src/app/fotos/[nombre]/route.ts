import { puede } from "@/lib/cuentas";
import { una } from "@/lib/db";
import { leerFoto } from "@/lib/fotos";
import { yo } from "@/lib/sesion";

export async function GET(_: Request, { params }: RouteContext<"/fotos/[nombre]">) {
  const { nombre } = await params;
  const no = () => new Response("No encontrada", { status: 404 });
  if (!/^[0-9a-f]{32}\.webp$/.test(nombre)) return no();
  const p = await yo();
  const perfil = await una<{ publico: number }>("SELECT publico FROM personas WHERE foto = ?", nombre);
  if (perfil) {
    if (!perfil.publico && !p) return no();
  } else if (await una("SELECT 1 FROM articulos WHERE foto = ?", nombre)) {
    if (!p) return no();
  } else {
    const x = await una<{ persona_id: number; visible: number; c: number }>(
      "SELECT x.persona_id, x.estado = 'aprobado' AND x.compartir = 1 AND r.borrado_en IS NULL visible, r.comunidad_id c FROM envios x JOIN retos r ON r.id = x.reto_id WHERE x.foto = ?", nombre);
    if (!p || !x || !(x.visible || x.persona_id === p.id || await puede(p, x.c, "organizar"))) return no();
  }
  const foto = await leerFoto(nombre);
  return foto ? new Response(foto, { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=86400, immutable" } }) : no();
}
