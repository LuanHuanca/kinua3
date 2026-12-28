// Recorrido completo contra la web compilada, con una base temporal. Uso: npm run build && npm run e2e
// Con KINUA_PG (ver con-postgres.mjs) prueba PostgreSQL y un S3 de mentira, como en Amplify.
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { s3Falso } from "./s3-falso.mjs";

const dir = mkdtempSync(join(tmpdir(), "kinua-e2e-")), PUERTO = process.env.E2E_PUERTO || "3987", B = `http://127.0.0.1:${PUERTO}`;
const nube = !!process.env.KINUA_PG, s3 = nube ? await s3Falso() : undefined;
Object.assign(process.env, { KINUA_DATOS: dir }, s3 && { BUCKET_NAME: "fotos-prueba", BUCKET_REGION: "us-east-1", AWS_ENDPOINT_URL_S3: s3.url, AWS_ACCESS_KEY_ID: "prueba", AWS_SECRET_ACCESS_KEY: "prueba" });
const env = { ...process.env, PORT: "", PUERTO, ESCUCHA: "127.0.0.1", URL_PUBLICA: "" };
const correr = async (...a) => (await promisify(execFile)("node", a, { env })).stdout;
await correr("scripts/demo.ts");
const enlace = (await correr("scripts/crear-admin.ts", "admin@ejemplo.test", "Admin Prueba")).trim().split("\n").at(-1);
// E2E_PAQUETE: carpeta .amplify/compute/default, para probar justo lo que ejecuta Amplify.
const paquete = process.env.E2E_PAQUETE;
const srv = spawn("node", [paquete ? "index.js" : "scripts/iniciar.mjs"], { env: { ...env, AWS_LAMBDA_HTTP_ENDPOINT: `127.0.0.1:${PUERTO}` }, cwd: paquete, stdio: ["ignore", "ignore", "inherit"] });
const { cerrar, una: uno } = await import("../src/lib/db.ts");
const hayFoto = (n) => (s3 ? s3.objetos.has(`fotos-prueba/fotos/${n}`) : existsSync(join(dir, "fotos", n)));
const des = (t) => t.replaceAll("&quot;", '"').replaceAll("&amp;", "&").replaceAll("&#x27;", "'").replaceAll("&lt;", "<");

class Cliente {
  galleta = "";
  async ir(ruta, o = {}) {
    const r = await fetch(B + ruta, { redirect: "manual", ...o, headers: { cookie: this.galleta, ...o.headers } });
    for (const c of r.headers.getSetCookie()) if (c.startsWith("kinua_sesion=")) this.galleta = c.split(";")[0];
    return r;
  }
  async html(ruta) { const r = await this.ir(ruta); assert.equal(r.status, 200, `${ruta}: ${r.status}`); return r.text(); }
  /** Los campos ocultos del formulario cuyo botón dice `boton`, como los mandaría el navegador. */
  async form(ruta, boton) {
    const f = [...(await this.html(ruta)).matchAll(/<form[\s\S]*?<\/form>/g)].map((m) => m[0]).find((x) => x.includes(`>${boton}`));
    assert.ok(f, `no hay formulario «${boton}» en ${ruta}`);
    return [...f.matchAll(/<input[^>]*type="hidden"[^>]*>/g)].map(([t]) => [des(t.match(/name="([^"]*)"/)[1]), des(t.match(/value="([^"]*)"/)?.[1] ?? "")]);
  }
  async mandar(ruta, campos, extra = {}) {
    const d = new FormData();
    for (const [k, v] of campos) if (!(k in extra)) d.append(k, v);
    for (const [k, v] of Object.entries(extra)) d.append(k, v);
    const r = await this.ir(ruta, { method: "POST", body: d, headers: { origin: B } });
    const t = r.status < 300 ? await r.text() : "";
    return { r, msg: des(t.match(/<p class="aviso(?: mal)?">([^<]*)<\/p><\/div><\/form>/)?.[1] ?? ""), t };
  }
  async hacer(ruta, boton, extra) { return this.mandar(ruta, await this.form(ruta, boton), extra); }
}

try {
  for (let i = 0; ; i++) { try { await fetch(B); break; } catch { if (i > 60) throw new Error("no arrancó"); await new Promise((r) => setTimeout(r, 250)); } }
  const ana = new Cliente(), beto = new Cliente(), admin = new Cliente(), nadie = new Cliente();

  // Cuentas
  let x = await ana.hacer("/registro", "Crear cuenta", { nombre: "Ana Prueba", correo: "ana@ejemplo.test", clave: "corta", acepto: "on" });
  assert.match(x.msg, /8 caracteres/);
  x = await ana.hacer("/registro?volver=/qr", "Crear cuenta", { nombre: "Ana Prueba", correo: "ana@ejemplo.test", clave: "clave-de-ana", acepto: "on", ranking: "on" });
  assert.equal(new URL(x.r.headers.get("location"), B).pathname, "/qr");
  x = await beto.hacer("/registro", "Crear cuenta", { nombre: "Beto Prueba", correo: "beto@ejemplo.test", clave: "clave-de-beto", acepto: "on", volver: "//malo.example" });
  assert.equal(new URL(x.r.headers.get("location"), B).host, new URL(B).host);
  assert.match((await nadie.hacer("/entrar", "Entrar", { correo: "ana@ejemplo.test", clave: "mal" })).msg, /no coinciden/);
  assert.equal((await nadie.ir("/qr")).status, 307);
  x = await admin.hacer(new URL(enlace).pathname, "Guardar y entrar", { clave: "clave-de-admin" });
  assert.equal(x.r.status, 303);
  assert.match(await nadie.html(new URL(enlace).pathname), /ya no sirve/);

  // Permisos
  const A = await uno("SELECT * FROM personas WHERE correo='ana@ejemplo.test'"), hoy = await uno("SELECT * FROM eventos WHERE titulo='Meetup de fin de año'");
  assert.equal((await ana.ir("/equipo")).status, 307);
  assert.equal((await ana.ir("/equipo/reporte/csv")).status, 403);
  assert.equal((await beto.ir(`/c/${A.qr}`)).status, 404);
  const formCheckin = await admin.form(`/c/${A.qr}`, "Hacer check-in");
  await ana.mandar(`/c/${A.qr}`, formCheckin);
  assert.equal((await uno("SELECT count(*) n FROM participaciones WHERE persona_id=?", A.id)).n, 0, "un asistente no puede hacerse check-in");

  // Asistencia
  const ch = await uno("SELECT * FROM charlas WHERE evento_id=? ORDER BY inicio", hoy.id);
  assert.match((await ana.hacer(`/q/${ch.qr}`, "Estoy en esta charla")).msg, /check-in/);
  await admin.mandar(`/c/${A.qr}`, formCheckin);
  assert.match(await admin.html(`/c/${A.qr}`), /Ya está adentro/);
  assert.match((await ana.hacer(`/q/${ch.qr}`, "Estoy en esta charla")).msg, /\+20 puntos/);
  await ana.hacer(`/eventos/${hoy.id}`, "Enviar opinión", { nota: "5", comentario: "=1+1 <b>hola</b>" });
  const saldo = async () => (await uno("SELECT sum(saldo) s FROM movimientos WHERE persona_id=?", A.id)).s;
  assert.equal(await saldo(), 80);

  // Foto: sin GPS, privada hasta aprobarse, y luego en el muro
  const r = await uno("SELECT id FROM retos WHERE titulo='Tu espacio de trabajo'");
  const jpg = await sharp({ create: { width: 900, height: 600, channels: 3, background: "#f90" } }).withExif({ IFD3: { GPSLatitudeRef: "S", GPSLatitude: "16/1 30/1 0/1" } }).jpeg().toBuffer();
  assert.ok((await sharp(jpg).metadata()).exif);
  assert.match((await ana.hacer(`/retos/${r.id}`, "Enviar a revisión", { foto: new File(["<svg/>"], "x.jpg", { type: "image/jpeg" }), compartir: "si" })).msg, /No pudimos leer/);
  await ana.hacer(`/retos/${r.id}`, "Enviar a revisión", { foto: new File([jpg], "f.jpg", { type: "image/jpeg" }), texto: "Mi mesa", compartir: "si" });
  const envio = await uno("SELECT * FROM envios WHERE persona_id=? AND reto_id=?", A.id, r.id), f = `/fotos/${envio.foto}`;
  const fr = await ana.ir(f);
  assert.equal(fr.status, 200);
  assert.equal((await sharp(Buffer.from(await fr.arrayBuffer())).metadata()).exif, undefined);
  assert.ok(hayFoto(envio.foto));
  assert.equal((await beto.ir(f)).status, 404);
  assert.ok(!(await beto.html("/muro")).includes(envio.foto));
  const revision = await admin.html("/equipo/revision");
  assert.ok(revision.includes(envio.foto));
  const aprobar = (await admin.form("/equipo/revision", "Aprobar")).map(([k, v]) => [k, k === "envio" ? String(envio.id) : v]);
  await ana.mandar("/equipo/revision", aprobar);
  assert.equal((await uno("SELECT estado FROM envios WHERE id=?", envio.id)).estado, "pendiente", "un asistente no puede aprobarse");
  await admin.mandar("/equipo/revision", aprobar);
  assert.equal(await saldo(), 90);
  assert.ok((await beto.html("/muro")).includes(envio.foto));
  assert.equal((await beto.ir(f)).status, 200);
  assert.equal((await nadie.ir(f)).status, 404);

  // Swag
  const st = await uno("SELECT * FROM articulos WHERE nombre='Sticker'");
  assert.match((await admin.hacer(`/c/${A.qr}`, "Entregar y descontar", { articulo: String(st.id) })).msg, /Le quedan 50/);
  assert.equal((await uno("SELECT existencias e FROM articulos WHERE id=?", st.id)).e, st.existencias - 1);

  // Todas las pantallas responden
  const slug = (await uno("SELECT slug FROM personas WHERE ejemplo=1 AND publico=1")).slug;
  for (const u of ["/", "/eventos", "/eventos?ver=pasados", "/retos", "/retos?ver=mios", "/ranking", `/ranking?evento=${hoy.id}`, "/swag", "/perfil", "/perfil/editar", "/perfil/datos", "/qr", "/privacidad", `/p/${slug}`]) await ana.html(u);
  for (const u of ["/equipo", "/equipo/retos", `/equipo/retos/${r.id}`, "/equipo/swag", "/equipo/badges", "/equipo/comunidades", "/equipo/reporte", "/equipo/reporte?orden=asistencia", `/equipo/personas/${A.id}`, `/equipo/eventos/${hoy.id}`, `/equipo/eventos/${hoy.id}/puerta?q=ana`, `/equipo/charlas/${ch.id}`]) await admin.html(u);
  for (const u of ["/", "/eventos", `/eventos/${hoy.id}`, `/p/${slug}`]) await nadie.html(u);
  assert.equal((await nadie.ir(`/p/${A.slug}`)).status, 404, "el perfil empieza privado");
  assert.match(await (await admin.ir("/equipo/reporte/csv")).text(), /Ana Prueba,ana@ejemplo\.test,1,1,1,90/);

  // Borrados
  await admin.hacer("/equipo/comunidades", "Borrar ejemplos", { confirmar: "BORRAR" });
  assert.equal((await uno("SELECT count(*) n FROM personas")).n, 3);
  assert.equal((await uno("SELECT count(*) n FROM badges_persona")).n, 0);
  await admin.html("/equipo"); await ana.html("/perfil");
  await ana.hacer("/perfil/editar", "Borrar para siempre", { confirmar: "BORRAR" });
  assert.equal((await uno("SELECT count(*) n FROM personas WHERE id=?", A.id)).n, 0);
  assert.ok(!hayFoto(envio.foto), "la foto se borra con la cuenta");
  assert.equal((await ana.ir("/perfil")).status, 307);
  for (const u of ["/eventos/99999999999999", "/eventos/1.5", "/c/%00", "/fotos/x.webp"]) assert.ok([307, 404].includes((await nadie.ir(u)).status), u);
  console.log(`e2e: todo correcto con ${nube ? "PostgreSQL y S3 de prueba" : "SQLite y disco"}`);
} finally {
  await cerrar();
  s3?.cerrar();
  srv.kill();
  await new Promise((r) => srv.once("exit", r));
  rmSync(dir, { recursive: true, force: true });
}
