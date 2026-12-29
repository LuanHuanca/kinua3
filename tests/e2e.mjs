// Recorrido completo contra la web compilada, con una base temporal. Uso: npm run build && npm run e2e
// Con KINUA_PG (ver con-postgres.mjs) prueba PostgreSQL y un S3 de mentira, como en Amplify.
import assert from "node:assert/strict";
import sharp from "sharp";
import { arrancar } from "./web.mjs";

const { B, Cliente, uno, todos, hayFoto, motor, rutaAcceso, terminar } = await arrancar();
try {
  const ana = new Cliente(), beto = new Cliente(), admin = new Cliente(), nadie = new Cliente();

  // Cuentas
  let x = await ana.registrar({ nombre: "Ana Prueba", correo: "ana@ejemplo.test", clave: "clave-de-ana", volver: "/qr" });
  assert.equal(new URL(x.r.headers.get("location"), B).pathname, "/qr");
  x = await beto.registrar({ nombre: "Beto Prueba", correo: "beto@ejemplo.test", clave: "clave-de-beto", volver: "//malo.example" });
  assert.equal(new URL(x.r.headers.get("location"), B).host, new URL(B).host);
  assert.match((await nadie.hacer("/entrar", "Entrar", { correo: "ana@ejemplo.test", clave: "mal" })).msg, /no coinciden/);
  assert.equal((await nadie.ir("/qr")).status, 307);
  x = await admin.hacer(rutaAcceso, "Guardar y entrar", { clave: "clave-de-admin" });
  assert.equal(x.r.status, 303);
  assert.match(await nadie.html(rutaAcceso), /ya no sirve/);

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
  for (const u of ["/", "/eventos", "/eventos?ver=pasados", "/retos", "/retos?ver=mios", "/ranking", "/ranking?ver=mes", "/ranking?ver=mes&comunidad=1", `/ranking?evento=${hoy.id}`, "/swag", "/perfil", "/perfil/editar", "/perfil/datos", "/qr", "/privacidad", `/p/${slug}`]) await ana.html(u);
  for (const u of ["/equipo", "/equipo/retos", `/equipo/retos/${r.id}`, "/equipo/swag", "/equipo/badges", "/equipo/comunidades", "/equipo/reporte", "/equipo/reporte?orden=asistencia", `/equipo/personas/${A.id}`, `/equipo/eventos/${hoy.id}`, `/equipo/eventos/${hoy.id}/puerta?q=ana`, `/equipo/charlas/${ch.id}`]) await admin.html(u);
  for (const u of ["/", "/eventos", `/eventos/${hoy.id}`, `/p/${slug}`]) await nadie.html(u);
  assert.equal((await nadie.ir(`/p/${A.slug}`)).status, 404, "el perfil empieza privado");
  assert.match(await (await admin.ir("/equipo/reporte/csv")).text(), /Ana Prueba,ana@ejemplo\.test,1,1,1,90/);

  // Borrados. Un badge automático de alguien ajeno a los ejemplos no se toca, ni su fecha.
  await uno("INSERT INTO badges_persona SELECT p.id, b.id, NULL, '2026-01-01' FROM personas p, badges b WHERE p.correo='admin@ejemplo.test' AND b.clave='explorador' RETURNING badge_id");
  await admin.hacer("/equipo/comunidades", "Borrar ejemplos", { confirmar: "BORRAR" });
  assert.equal((await uno("SELECT count(*) n FROM personas")).n, 3);
  assert.deepEqual((await todos("SELECT en FROM badges_persona")).map((x) => x.en), ["2026-01-01"]);
  await admin.html("/equipo"); await ana.html("/perfil");
  // Los eventos reales siguen, y los ejemplos se pueden volver a cargar desde el panel
  assert.equal((await uno("SELECT count(*) n FROM eventos WHERE enlace LIKE '%meetup.com%'")).n, 10);
  assert.match(await nadie.html("/eventos?ver=pasados"), /Café con marraqueta/);
  assert.equal((await admin.hacer("/equipo/comunidades", "Cargar datos de ejemplo", {})).r.status, 200);
  assert.ok((await uno("SELECT count(*) n FROM envios WHERE estado='aprobado' AND foto IS NOT NULL")).n >= 8);
  assert.ok(!(await admin.html("/equipo/comunidades")).includes(">Cargar datos de ejemplo<"));
  await admin.hacer("/equipo/comunidades", "Borrar ejemplos", { confirmar: "BORRAR" });
  assert.equal((await uno("SELECT count(*) n FROM personas")).n, 3);
  await ana.hacer("/perfil/editar", "Borrar para siempre", { confirmar: "BORRAR" });
  assert.equal((await uno("SELECT count(*) n FROM personas WHERE id=?", A.id)).n, 0);
  assert.ok(!hayFoto(envio.foto), "la foto se borra con la cuenta");
  assert.equal((await ana.ir("/perfil")).status, 307);
  for (const u of ["/eventos/99999999999999", "/eventos/1.5", "/c/%00", "/fotos/x.webp"]) assert.ok([307, 404].includes((await nadie.ir(u)).status), u);
  console.log(`e2e: todo correcto con ${motor}`);
} finally {
  await terminar();
}
