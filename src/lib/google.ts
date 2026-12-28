import { createHash } from "node:crypto";
import { Aviso } from "./util.ts";

/* Entrar con Google (OpenID Connect, con código y PKCE). Solo se piden nombre y correo. */

export const hayGoogle = () => !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;
/** Un Google de mentira para las pruebas. Solo vale en la propia máquina. */
const falso = () => { const u = process.env.GOOGLE_PRUEBAS; return u?.startsWith("http://127.0.0.1:") ? u : undefined; };

export type Ida = { estado: string; nonce: string; secreto: string; volver: string };
export function urlDeGoogle(ida: Ida, vuelta: string) {
  return `${falso() ?? "https://accounts.google.com"}/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: vuelta, response_type: "code", scope: "openid email profile",
    state: ida.estado, nonce: ida.nonce, code_challenge: createHash("sha256").update(ida.secreto).digest("base64url"), code_challenge_method: "S256", prompt: "select_account",
  })}`;
}

export type DeGoogle = { sub: string; correo: string; nombre: string; seguro: boolean };
export async function cambiarCodigo(codigo: string, ida: Ida, vuelta: string): Promise<DeGoogle> {
  const no = () => new Aviso("Google no confirmó tu cuenta. Vuelve a probar.");
  const r = await fetch(falso() ? `${falso()}/token` : "https://oauth2.googleapis.com/token", {
    method: "POST", signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({ code: codigo, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: vuelta, grant_type: "authorization_code", code_verifier: ida.secreto }),
  });
  if (!r.ok) { console.error("Google rechazó el código:", r.status, (await r.text()).slice(0, 200)); throw no(); }
  // Llega directo de Google por HTTPS: la norma permite confiar en él sin comprobar la firma.
  const { id_token } = (await r.json()) as { id_token?: string };
  const d = JSON.parse(Buffer.from(id_token?.split(".")[1] ?? "", "base64url").toString() || "{}") as Record<string, unknown>;
  if (!["https://accounts.google.com", "accounts.google.com"].includes(String(d.iss)) || d.aud !== process.env.GOOGLE_CLIENT_ID || d.nonce !== ida.nonce
    || Number(d.exp) * 1000 < Date.now() || !d.sub || !d.email || d.email_verified !== true) throw no();
  const correo = String(d.email).toLowerCase();
  // Google solo responde por el dueño actual en Gmail y en los dominios que administra.
  return { sub: String(d.sub), correo, nombre: String(d.name ?? ""), seguro: correo.endsWith("@gmail.com") || !!d.hd };
}
