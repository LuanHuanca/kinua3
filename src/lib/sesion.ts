import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { carpetaDatos, enNube } from "./db.ts";
import { abrirSesion, cerrarSesion, comunidadesDe, DIAS_SESION, personaDeSesion, type Nivel, type Persona } from "./cuentas.ts";

const NOMBRE = "kinua_sesion", VISTA = "kinua_vista";

/** El vigilante del servidor mira la fecha de este archivo para no apagarlo mientras alguien usa la web. */
let ultimoUso = 0;
function marcarUso() {
  if (enNube() || Date.now() - ultimoUso < 30_000) return;
  ultimoUso = Date.now();
  try { writeFileSync(join(carpetaDatos(), "uso"), ""); } catch { /* no es motivo para fallar */ }
}

export const yo = cache(async (): Promise<Persona | undefined> => {
  marcarUso();
  const t = (await cookies()).get(NOMBRE)?.value;
  return t ? personaDeSesion(t) : undefined;
});

export async function exigirSesion(volver = "/"): Promise<Persona> {
  const p = await yo();
  if (!p) redirect(`/entrar?volver=${encodeURIComponent(volver)}`);
  return p;
}

/** El equipo puede mirar la web como la ve cualquier asistente. No cambia sus permisos. */
export const comoUsuario = async () => (await cookies()).get(VISTA)?.value === "usuario";
export async function ponerVista(usuario: boolean) {
  const c = await cookies();
  if (usuario) c.set(VISTA, "usuario", { httpOnly: true, sameSite: "lax", path: "/" });
  else c.delete(VISTA);
}

export async function exigirEquipo(nivel: Nivel = "atender") {
  const p = await exigirSesion("/equipo");
  if (await comoUsuario()) redirect("/");
  const comunidades = await comunidadesDe(p, nivel);
  if (!comunidades.length && !p.es_admin) redirect("/");
  return { p, comunidades };
}

export async function iniciarSesion(id: number) {
  (await cookies()).set(NOMBRE, await abrirSesion(id), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: DIAS_SESION * 86400,
    secure: enNube() || !!process.env.URL_PUBLICA?.startsWith("https://"),
  });
}
export async function terminarSesion() {
  const c = await cookies();
  const t = c.get(NOMBRE)?.value;
  if (t) await cerrarSesion(t);
  c.delete(NOMBRE);
  c.delete(VISTA);
}

/** La dirección que va en los QR. */
export async function origen(): Promise<string> {
  const fija = (process.env.URL_PUBLICA || process.env.AMPLIFY_APP_URL)?.replace(/\/+$/, "");
  return fija || `${enNube() ? "https" : "http"}://${(await headers()).get("host")}`;
}
export const ip = async () => (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "?";

/** Solo rutas de esta web: nada de `//otro.sitio`. */
export const rutaInterna = (v: unknown) => (typeof v === "string" && /^\/(?![/\\])[^\s\\]*$/.test(v) ? v : "/");
