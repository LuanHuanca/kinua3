import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { puede } from "@/lib/cuentas";
import { carpetaFotos, una } from "@/lib/db";
import { yo } from "@/lib/sesion";

export async function GET(_: Request, { params }: RouteContext<"/fotos/[nombre]">) {
  const { nombre } = await params;
  const no = () => new Response("No encontrada", { status: 404 });
  if (!/^[0-9a-f]{32}\.webp$/.test(nombre)) return no();
  const p = await yo();
  const perfil = una<{ publico: number }>("SELECT publico FROM personas WHERE foto = ?", nombre);
  if (perfil) {
    if (!perfil.publico && !p) return no();
  } else {
    const x = una<{ persona_id: number; visible: number; c: number }>(
      "SELECT x.persona_id, x.estado = 'aprobado' AND x.compartir = 1 visible, r.comunidad_id c FROM envios x JOIN retos r ON r.id = x.reto_id WHERE x.foto = ?", nombre);
    if (!p || !x || !(x.visible || x.persona_id === p.id || puede(p, x.c, "organizar"))) return no();
  }
  try {
    return new Response(new Uint8Array(await readFile(join(carpetaFotos(), nombre))), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=300" } });
  } catch {
    return no();
  }
}
