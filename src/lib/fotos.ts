import { randomBytes } from "node:crypto";
import { rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { carpetaFotos } from "./db.ts";
import { Aviso, sha256 } from "./util.ts";

const MAX = 12 * 1024 * 1024;

/** Reduce la foto y la vuelve a codificar: así se pierden el GPS y cualquier dato oculto. */
export async function guardarFoto(f: FormDataEntryValue | null, lado: number, cuadrada = false): Promise<{ foto: string; hash: string }> {
  if (!(f instanceof File) || !f.size) throw new Aviso("Elige una foto.");
  if (f.size > MAX) throw new Aviso("La foto pesa más de 12 MB. Prueba con otra.");
  const crudo = Buffer.from(await f.arrayBuffer());
  let salida: Buffer;
  try {
    const img = sharp(crudo, { limitInputPixels: 60_000_000 });
    const { format } = await img.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) throw new Error("formato");
    salida = await img.rotate().resize(lado, lado, { fit: cuadrada ? "cover" : "inside", withoutEnlargement: !cuadrada }).webp({ quality: 80 }).toBuffer();
  } catch {
    throw new Aviso("No pudimos leer la foto. Usa JPG, PNG o WebP.");
  }
  const foto = `${randomBytes(16).toString("hex")}.webp`;
  await writeFile(join(carpetaFotos(), foto), salida, { mode: 0o600 });
  return { foto, hash: sha256(crudo) };
}
export const borrarFoto = async (n: string | null | undefined) => {
  if (n && /^[0-9a-f]{32}\.webp$/.test(n)) await rm(join(carpetaFotos(), n), { force: true });
};
