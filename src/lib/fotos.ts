import { randomBytes } from "node:crypto";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { carpetaFotos, enNube } from "./db.ts";
import { Aviso, sha256 } from "./util.ts";

// Amplify corta los envíos de más de 6 MB. El navegador reduce antes las fotos grandes.
const MAX = 4 * 1024 * 1024;
const NOMBRE = /^[0-9a-f]{32}\.webp$/;

/* Dónde viven: un S3 privado si hay BUCKET_NAME; si no, la carpeta de datos. */
let cliente: S3Client | undefined;
async function s3() {
  const m = await import("@aws-sdk/client-s3");
  cliente ??= new m.S3Client({ region: process.env.BUCKET_REGION, forcePathStyle: !!process.env.AWS_ENDPOINT_URL_S3 });
  return { ...m, cliente };
}
const objeto = (n: string) => ({ Bucket: process.env.BUCKET_NAME!, Key: `fotos/${n}` });
function usaS3() {
  if (process.env.BUCKET_NAME) return true;
  if (enNube()) throw new Error("Falta el S3 de las fotos: conéctalo a la aplicación de Amplify y vuelve a desplegar.");
  return false;
}

export async function escribirFoto(datos: Buffer): Promise<string> {
  const foto = `${randomBytes(16).toString("hex")}.webp`;
  if (usaS3()) {
    const { cliente, PutObjectCommand } = await s3();
    await cliente.send(new PutObjectCommand({ ...objeto(foto), Body: datos, ContentType: "image/webp" }));
  } else await writeFile(join(carpetaFotos(), foto), datos, { mode: 0o600 });
  return foto;
}
export async function leerFoto(n: string): Promise<Uint8Array<ArrayBuffer> | undefined> {
  if (!NOMBRE.test(n)) return;
  try {
    if (!usaS3()) return new Uint8Array(await readFile(join(carpetaFotos(), n)));
    const { cliente, GetObjectCommand } = await s3();
    return new Uint8Array(await (await cliente.send(new GetObjectCommand(objeto(n)))).Body!.transformToByteArray());
  } catch (e) {
    const x = e as { code?: string; name?: string };
    if (x.code === "ENOENT" || x.name === "NoSuchKey") return;
    throw e;
  }
}
export async function borrarFoto(n: string | null | undefined) {
  if (!n || !NOMBRE.test(n)) return;
  if (!usaS3()) return rm(join(carpetaFotos(), n), { force: true });
  const { cliente, DeleteObjectCommand } = await s3();
  await cliente.send(new DeleteObjectCommand(objeto(n)));
}

/** Reduce la foto y la vuelve a codificar: así se pierden el GPS y cualquier dato oculto. */
export async function guardarFoto(f: FormDataEntryValue | null, lado: number, cuadrada = false): Promise<{ foto: string; hash: string }> {
  if (!(f instanceof File) || !f.size) throw new Aviso("Elige una foto.");
  if (f.size > MAX) throw new Aviso("La foto pesa demasiado. Prueba con otra.");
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
  return { foto: await escribirFoto(salida), hash: sha256(crudo) };
}
