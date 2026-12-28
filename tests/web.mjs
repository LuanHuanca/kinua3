// Arranca la web compilada con una base temporal y la maneja como un navegador sin JavaScript.
// Con KINUA_PG (ver con-postgres.mjs) usa PostgreSQL y un S3 de mentira, como en Amplify.
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { correoFalso, googleFalso } from "./externos-falsos.mjs";
import { s3Falso } from "./s3-falso.mjs";

const des = (t) => t.replaceAll("&quot;", '"').replaceAll("&amp;", "&").replaceAll("&#x27;", "'").replaceAll("&lt;", "<");

export async function arrancar() {
  const dir = mkdtempSync(join(tmpdir(), "kinua-e2e-")), PUERTO = process.env.E2E_PUERTO || "3987", B = `http://127.0.0.1:${PUERTO}`;
  const nube = !!process.env.KINUA_PG, s3 = nube ? await s3Falso() : undefined;
  const correo = await correoFalso(), google = await googleFalso();
  Object.assign(process.env, { CORREO_SMTP: correo.url, CORREO_USUARIO: "kinua@prueba.test", CORREO_CLAVE: "abcd efgh", GOOGLE_PRUEBAS: google.url, GOOGLE_CLIENT_ID: "cliente", GOOGLE_CLIENT_SECRET: "secreto", AMPLIFY_APP_URL: B });
  Object.assign(process.env, { KINUA_DATOS: dir }, s3 && { BUCKET_NAME: "fotos-prueba", BUCKET_REGION: "us-east-1", AWS_ENDPOINT_URL_S3: s3.url, AWS_ACCESS_KEY_ID: "prueba", AWS_SECRET_ACCESS_KEY: "prueba" });
  const env = { ...process.env, PORT: "", PUERTO, ESCUCHA: "127.0.0.1", URL_PUBLICA: "" };
  const correr = async (...a) => (await promisify(execFile)("node", a, { env })).stdout;
  await correr("scripts/demo.ts");
  const enlace = (await correr("scripts/crear-admin.ts", "admin@ejemplo.test", "Admin Prueba")).trim().split("\n").at(-1);
  // E2E_PAQUETE: carpeta .amplify/compute/default, para probar justo lo que ejecuta Amplify.
  const paquete = process.env.E2E_PAQUETE;
  const srv = spawn("node", [paquete ? "index.js" : "scripts/iniciar.mjs"], { env: { ...env, AWS_LAMBDA_HTTP_ENDPOINT: `127.0.0.1:${PUERTO}` }, cwd: paquete, stdio: ["ignore", "ignore", "inherit"] });
  const bd = await import("../src/lib/db.ts");

  class Cliente {
    galletas = new Map();
    get galleta() { return [...this.galletas].map(([k, v]) => `${k}=${v}`).join("; "); }
    constructor(ip) { this.ip = ip; }
    async ir(ruta, o = {}) {
      const r = await fetch(B + ruta, { redirect: "manual", ...o, headers: { cookie: this.galleta, ...(this.ip && { "x-forwarded-for": this.ip }), ...o.headers } });
      for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(";")[0].split("="); if (v) this.galletas.set(k, v); else this.galletas.delete(k); }
      return r;
    }
    async html(ruta) { const r = await this.ir(ruta); assert.equal(r.status, 200, `${ruta}: ${r.status}`); return r.text(); }
    /** Los campos ocultos del formulario cuyo botón dice `boton`, como los mandaría el navegador. `con`: texto que lo distingue de otros iguales. */
    async form(ruta, boton, con = "") {
      const f = [...(await this.html(ruta)).matchAll(/<form[\s\S]*?<\/form>/g)].map((m) => m[0]).find((x) => (x.includes(`>${boton}<`) || x.includes(`>${boton} ·`)) && x.includes(con));
      assert.ok(f, `no hay formulario «${boton}» en ${ruta}`);
      return [...f.matchAll(/<input[^>]*type="hidden"[^>]*>/g)].map(([t]) => [des(t.match(/name="([^"]*)"/)[1]), des(t.match(/value="([^"]*)"/)?.[1] ?? "")]);
    }
    async mandar(ruta, campos, extra = {}) {
      const d = new FormData();
      for (const [k, v] of campos) if (!(k in extra)) d.append(k, v);
      for (const [k, v] of Object.entries(extra)) d.append(k, v);
      const r = await this.ir(ruta, { method: "POST", body: d, headers: { origin: B } });
      const t = r.status < 300 ? await r.text() : "";
      return { r, msg: des(t.match(/<p class="aviso(?: mal)?">([^<]*)<\/p>(?:<input[^>]*>)?<\/div><\/form>/)?.[1] ?? ""), t };
    }
    /** Correo, código, y nombre con contraseña: el alta completa. */
    async registrar({ nombre, correo: dir, clave = "clave-larga-1", volver = "/" }) {
      await this.hacer("/registro", "Enviarme el código", { correo: dir, volver });
      const x = await this.hacer("/codigo", "Confirmar", { codigo: correo.codigo(dir.toLowerCase()) });
      assert.equal(x.r.status, 200);
      return this.hacer("/codigo", "Crear cuenta", { nombre, clave, volver });
    }
    /** Sale a Google y vuelve. */
    async conGoogle(quien, volver = "/", cambios = {}) {
      Object.assign(google.estado, { quien, cambios });
      const ida = await this.ir(`/entrar/google?volver=${encodeURIComponent(volver)}`), alla = await fetch(ida.headers.get("location"), { redirect: "manual" });
      return this.ir(alla.headers.get("location").replace(B, ""));
    }
    async hacer(ruta, boton, extra, con) { return this.mandar(ruta, await this.form(ruta, boton, con), extra); }
  }

  async function terminar() {
    await bd.cerrar();
    s3?.cerrar(); correo.cerrar(); google.cerrar();
    srv.kill();
    if (srv.exitCode === null && srv.signalCode === null) await new Promise((r) => srv.once("exit", r));
    rmSync(dir, { recursive: true, force: true });
  }
  try {
    for (let i = 0; ; i++) { try { await fetch(B); break; } catch { if (i > 60) throw new Error("no arrancó"); await new Promise((r) => setTimeout(r, 250)); } }
  } catch (e) { await terminar(); throw e; }
  return {
    B, Cliente, terminar, correo, google, rutaAcceso: new URL(enlace).pathname, uno: bd.una, todos: bd.todas,
    motor: nube ? "PostgreSQL y S3 de prueba" : "SQLite y disco",
    hayFoto: (n) => (s3 ? s3.objetos.has(`fotos-prueba/fotos/${n}`) : existsSync(join(dir, "fotos", n))),
  };
}
