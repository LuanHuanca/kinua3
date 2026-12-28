// Crear, ver, editar y borrar todo lo que maneja el equipo y cada persona, y quién NO puede hacerlo.
// Uso: npm run build && npm run crud
import assert from "node:assert/strict";
import sharp from "sharp";
import { arrancar } from "./web.mjs";

const { Cliente, uno, todos, hayFoto, motor, rutaAcceso, terminar } = await arrancar();
let n = 0;
const paso = (t) => { n++; console.log(`  ✓ ${t}`); };
const hora = (min) => new Date(Date.now() - 4 * 3600e3 + min * 60e3).toISOString().slice(0, 16); // Bolivia
const jpg = (c) => sharp({ create: { width: 600, height: 400, channels: 3, background: c } }).jpeg().toBuffer();
const foto = async (c) => new File([await jpg(c)], "f.jpg", { type: "image/jpeg" });

try {
  const admin = new Cliente(), ana = new Cliente(), beto = new Cliente(), org = new Cliente(), vol = new Cliente(), otro = new Cliente(), nadie = new Cliente();
  await admin.hacer(rutaAcceso, "Guardar y entrar", { clave: "clave-de-admin" });
  const alta = async (c, nombre) => {
    await c.hacer("/registro", "Crear cuenta", { nombre: `${nombre} Crud`, correo: `${nombre.toLowerCase()}@crud.test`, clave: "clave-larga-1", acepto: "on", ranking: "on" });
    return uno("SELECT * FROM personas WHERE correo=?", `${nombre.toLowerCase()}@crud.test`);
  };
  const A = await alta(ana, "Ana"), Be = await alta(beto, "Beto"), O = await alta(org, "Oli"), V = await alta(vol, "Vale"), X = await alta(otro, "Otto");
  assert.ok(A && Be && O && V && X);
  assert.match((await nadie.hacer("/registro", "Crear cuenta", { nombre: "Copia", correo: "ANA@crud.test", clave: "clave-larga-1", acepto: "on" })).msg, /ya tiene cuenta/);
  assert.match((await nadie.hacer("/registro", "Crear cuenta", { nombre: "Sin Aviso", correo: "s@crud.test", clave: "clave-larga-1" })).msg, /privacidad/);
  paso("cuentas: alta, correo repetido y aviso de privacidad");

  // Comunidades y roles
  const C = "/equipo/comunidades";
  for (const nombre of ["Crud Uno", "Crud Dos"]) assert.match((await admin.hacer(C, "Crear", { nombre, tipo: "student_group", ciudad: "Oruro" })).msg, /creada/);
  assert.match((await admin.hacer(C, "Crear", { nombre: "Crud Uno", tipo: "user_group", ciudad: "Oruro" })).msg, /Ya existe/);
  const c1 = (await uno("SELECT id FROM comunidades WHERE nombre='Crud Uno'")).id, c2 = (await uno("SELECT id FROM comunidades WHERE nombre='Crud Dos'")).id;
  const rol = (correo, r, comunidad = c1) => admin.hacer(C, "Guardar rol", { comunidad: String(comunidad), correo, rol: r });
  assert.match((await rol("nadie@crud.test", "voluntario")).msg, /no tiene cuenta/);
  await rol(O.correo, "voluntario"); await rol(O.correo, "organizador"); await rol(V.correo, "voluntario"); await rol(X.correo, "organizador", c2);
  assert.deepEqual((await todos("SELECT persona_id p, rol FROM membresias WHERE comunidad_id=? ORDER BY rol", c1)).map((m) => [m.p, m.rol]), [[O.id, "organizador"], [V.id, "voluntario"]]);
  paso("comunidades: crear, repetida, y roles: dar y cambiar");

  // Eventos
  const datosEv = { comunidad: String(c1), titulo: "Evento Crud", inicio: hora(-30), fin: hora(180), lugar: "Aula 1", descripcion: "Prueba", color: "morado" };
  assert.match((await org.hacer("/equipo", "Crear evento", { ...datosEv, fin: hora(-60) })).msg, /después del inicio/);
  assert.match((await org.hacer("/equipo", "Crear evento", { ...datosEv, enlace: "javascript:alert(1)" })).msg, /https/);
  assert.equal((await org.hacer("/equipo", "Crear evento", datosEv)).r.status, 303);
  const ev = (await uno("SELECT id FROM eventos WHERE titulo='Evento Crud'")).id, E = `/equipo/eventos/${ev}`;
  assert.equal((await nadie.ir(`/eventos/${ev}`)).status, 404, "un borrador no se ve");
  assert.match((await org.hacer(E, "Guardar cambios", { ...datosEv, titulo: "Evento Crud 2", publicado: "on" })).msg, /guardado/);
  assert.match(await nadie.html(`/eventos/${ev}`), /Evento Crud 2/);
  assert.equal((await otro.ir(E)).status, 404, "otra comunidad no entra");
  paso("eventos: crear borrador, validar, editar, publicar y ver");

  // Charlas
  const ch = { titulo: "Charla A", ponente: "Persona", inicio: hora(-20).slice(11), fin: hora(60).slice(11) };
  const cruza = ch.fin <= ch.inicio || hora(-30).slice(0, 10) !== hora(60).slice(0, 10);
  if (cruza) Object.assign(ch, { inicio: "00:00", fin: "23:59" });
  await org.hacer(E, "Agregar", ch); await org.hacer(E, "Agregar", { ...ch, titulo: "Charla B" });
  assert.match((await org.hacer(E, "Agregar", { ...ch, fin: ch.inicio })).msg, /horas/);
  const [cA, cB] = await todos("SELECT * FROM charlas WHERE evento_id=? ORDER BY titulo", ev);
  assert.match((await org.hacer(E, "Guardar", { ...ch, titulo: "Charla A2" }, `name="id" value="${cA.id}"`)).msg, /guardada/);
  assert.equal((await uno("SELECT titulo t FROM charlas WHERE id=?", cA.id)).t, "Charla A2");
  await org.hacer(E, "Borrar charla", {}, `value="${cB.id}"`);
  assert.equal(await uno("SELECT 1 FROM charlas WHERE id=?", cB.id), undefined);
  assert.match(await vol.html(`/equipo/charlas/${cA.id}`), new RegExp(cA.qr));
  paso("charlas: crear, validar horas, editar, proyectar QR y borrar");

  // Puerta, papel y evaluación
  const puerta = `${E}/puerta?q=ana%20crud`;
  assert.match((await vol.hacer(puerta, "Check-in")).t, /Adentro/);
  await vol.hacer(`${E}/puerta?q=beto%20crud`, "Check-in");
  await ana.hacer(`/q/${cA.qr}`, "Estoy en esta charla");
  await ana.hacer(`/eventos/${ev}`, "Enviar opinión", { nota: "2", comentario: "Regular" });
  await ana.hacer(`/eventos/${ev}`, "Enviar opinión", { nota: "5", comentario: "Mejor" });
  assert.deepEqual((await todos("SELECT nota, comentario FROM evaluaciones WHERE persona_id=?", A.id)).map((x) => ({ ...x })), [{ nota: 5, comentario: "Mejor" }]);
  assert.match(await org.html(E), /Mejor/);
  await org.hacer(E, "Borrar charla", {}, `value="${cA.id}"`);
  assert.ok(await uno("SELECT 1 FROM charlas WHERE id=?", cA.id), "con asistentes no se borra");
  const saldo = async (p = A) => (await uno("SELECT coalesce(sum(saldo),0) s FROM movimientos WHERE persona_id=? AND comunidad_id=?", p.id, c1)).s;
  assert.equal(await saldo(), 80);
  for (const [papel, total] of [["speaker", 180], ["voluntario", 160], ["asistente", 80]]) {
    await org.hacer(E, "Guardar", { papel }, `name="persona" value="${A.id}"`);
    assert.equal(await saldo(), total, papel);
  }
  paso("puerta, asistencia, opinión editable y cambio de papel con sus puntos");

  // Retos, los cuatro tipos
  const R = "/equipo/retos", base = { comunidad: String(c1), descripcion: "Haz algo", abre: hora(-60), cierra: hora(600), evento: "", momento: "fuera", puntos: "10", respuesta: "" };
  assert.match((await org.hacer(R, "Crear reto", { ...base, titulo: "Caro", tipo: "foto", puntos: "21" })).msg, /1 a 20/);
  assert.match((await org.hacer(R, "Crear reto", { ...base, titulo: "Sin respuesta", tipo: "codigo" })).msg, /respuesta/);
  assert.match((await org.hacer(R, "Crear reto", { ...base, titulo: "Sin evento", tipo: "foto", momento: "evento" })).msg, /evento/);
  for (const [tipo, respuesta] of [["foto", ""], ["enlace", ""], ["codigo", "LLAMA"], ["pregunta", "Amazon S3"]])
    assert.match((await org.hacer(R, "Crear reto", { ...base, titulo: `Crud ${tipo}`, tipo, respuesta, momento: "evento", evento: String(ev) })).msg, /creado/);
  const id = async (t) => (await uno("SELECT id FROM retos WHERE titulo=?", `Crud ${t}`)).id;
  const rf = await id("foto"), re = await id("enlace"), rc = await id("codigo"), rp = await id("pregunta");
  assert.match((await org.hacer(`${R}/${rp}`, "Guardar cambios", { ...base, titulo: "Crud pregunta", tipo: "pregunta", respuesta: "Amazon S3", momento: "evento", evento: String(ev), puntos: "15" })).msg, /guardado/);
  assert.match((await ana.hacer(`/retos/${rc}`, "Comprobar", { texto: "oveja" })).msg, /No es la respuesta/);
  await ana.hacer(`/retos/${rc}`, "Comprobar", { texto: " llama " });
  await ana.hacer(`/retos/${rp}`, "Comprobar", { texto: "amazon s3" });
  assert.equal(await saldo(), 105);
  assert.ok(!(await otro.html(`/retos/${rc}`)).includes(">Comprobar<"), "sin check-in no se responde");
  await org.hacer(`${R}/${rp}`, "Guardar cambios", { ...base, titulo: "Crud pregunta", tipo: "pregunta", respuesta: "Amazon S3", momento: "evento", evento: String(ev), cierra: hora(-1) });
  assert.ok(!(await beto.html(`/retos/${rp}`)).includes(">Comprobar<"), "cerrado no se responde");
  paso("retos: crear los 4 tipos, validar, editar, responder y cerrar");

  // Revisión: rechazar, corregir, aprobar, muro
  const envio = (r, p = A) => uno("SELECT * FROM envios WHERE persona_id=? AND reto_id=?", p.id, r);
  await ana.hacer(`/retos/${re}`, "Enviar a revisión", { enlace: "https://example.com/uno", compartir: "si" });
  const e1 = await envio(re), Rv = "/equipo/revision";
  await org.hacer(Rv, "Rechazar", { motivo: "Falta el repositorio" }, `value="${e1.id}"`);
  assert.match(await ana.html(`/retos/${re}`), /Falta el repositorio/);
  await ana.hacer(`/retos/${re}`, "Enviar a revisión", { enlace: "https://example.com/dos", compartir: "si" });
  const e2 = await envio(re);
  await org.hacer(Rv, "Aprobar", {}, `value="${e2.id}"`);
  await ana.hacer(`/retos/${rf}`, "Enviar a revisión", { foto: await foto("#090"), texto: "Mi foto", compartir: "si" });
  const e3 = await envio(rf);
  await org.hacer(Rv, "Aprobar", {}, `value="${e3.id}"`);
  assert.equal(await saldo(), 125);
  const aplausos = async () => (await uno("SELECT count(*) n FROM aplausos WHERE envio_id=?", e3.id)).n;
  await beto.hacer("/muro", "Aplaudir", {}, `value="${e3.id}"`); assert.equal(await aplausos(), 1);
  await beto.hacer("/muro", "Aplaudir", {}, `value="${e3.id}"`); assert.equal(await aplausos(), 0);
  await org.hacer(Rv, "Quitar", {}, `value="${e3.id}"`);
  assert.ok(!(await beto.html("/muro")).includes(e3.foto));
  assert.equal((await beto.ir(`/fotos/${e3.foto}`)).status, 404, "fuera del muro, la foto vuelve a ser privada");
  await ana.hacer(`/retos/${re}`, "Quitar del muro", {});
  assert.equal((await envio(re)).compartir, 0);
  paso("revisión: rechazar, reenviar, aprobar, aplaudir y quitar del muro");

  // Swag
  const S = "/equipo/swag";
  assert.match((await org.hacer(S, "Agregar", { comunidad: String(c1), nombre: "Malo", costo: "0", existencias: "1" })).msg, /Revisa/);
  await org.hacer(S, "Agregar", { comunidad: String(c1), nombre: "Taza Crud", costo: "50", existencias: "1" });
  const art = (await uno("SELECT id FROM articulos WHERE nombre='Taza Crud'")).id;
  await org.hacer(S, "Guardar", { nombre: "Taza Crud 2", costo: "60", existencias: "1" }, `name="id" value="${art}"`);
  const fEntrega = await vol.form(`/c/${A.qr}`, "Entregar y descontar");
  assert.match((await vol.mandar(`/c/${A.qr}`, fEntrega, { articulo: String(art) })).t + "", /Saldo 65|Le quedan 65/);
  assert.equal(await saldo(), 65);
  await vol.mandar(`/c/${A.qr}`, fEntrega, { articulo: String(art) });
  assert.equal(await saldo(), 65, "sin existencias no se entrega ni se cobra");
  paso("swag: crear, validar, editar, entregar y agotar");

  // Badges, ajustes y contraseña olvidada
  const P = `/equipo/personas/${A.id}`, B = "/equipo/badges";
  await org.hacer(B, "Crear", { comunidad: String(c1), nombre: "Badge Crud", descripcion: "Por ayudar", icono: (await org.html(B)).match(/name="icono"[^>]*value="([^"]+)"|value="([^"]+)"[^>]*name="icono"/).slice(1).find(Boolean), color: "verde" });
  const bg = (await uno("SELECT id FROM badges WHERE nombre='Badge Crud'")).id;
  await org.hacer(P, "Dar badge", { badge: String(bg) });
  assert.ok(await uno("SELECT 1 FROM badges_persona WHERE persona_id=? AND badge_id=?", A.id, bg));
  assert.match(await ana.html("/perfil"), /Badge Crud/);
  assert.match((await org.hacer(P, "Ajustar", { comunidad: String(c1), puntos: "25", motivo: "Ayudó" })).msg, /ajustados/);
  await org.hacer(P, "Ajustar", { comunidad: String(c1), puntos: "-10", motivo: "Error" });
  assert.match((await org.hacer(P, "Ajustar", { comunidad: String(c1), puntos: "-200", motivo: "x" })).msg, /negativo/);
  assert.match((await org.hacer(P, "Ajustar", { comunidad: String(c1), puntos: "201", motivo: "x" })).msg, /200/);
  assert.equal(await saldo(), 80);
  const acceso = (await admin.hacer(P, "Crear enlace de acceso", {})).t.match(/\/acceso\/[\w-]+/)[0];
  const nueva = new Cliente();
  assert.equal((await nueva.hacer(acceso, "Guardar y entrar", { clave: "clave-nueva-2" })).r.status, 303);
  assert.equal((await ana.ir("/perfil")).status, 307, "la sesión vieja se cierra");
  assert.match((await nadie.hacer("/entrar", "Entrar", { correo: A.correo, clave: "clave-larga-1" })).msg, /no coinciden/);
  assert.equal((await ana.hacer("/entrar", "Entrar", { correo: A.correo, clave: "clave-nueva-2" })).r.status, 303);
  paso("badges, ajustes de puntos y cambio de contraseña por enlace");

  // Perfil propio
  const PE = "/perfil/editar", perfil = { nombre: "Ana Editada", ocupacion: "Cloud", github: "https://github.com/ejemplo", alias: "", foto: new File([], "") };
  assert.match((await ana.hacer(PE, "Guardar", { ...perfil, web: "javascript:alert(1)" })).msg, /https/);
  assert.match((await ana.hacer(PE, "Guardar", { ...perfil, publico: "on", ranking: "on", foto: await foto("#00f") })).msg, /guardado/);
  const A2 = await uno("SELECT * FROM personas WHERE id=?", A.id);
  assert.ok(hayFoto(A2.foto));
  assert.match(await nadie.html(`/p/${A.slug}`), /Editada/);
  assert.match(await beto.html("/ranking"), /Ana Editada/);
  await ana.hacer(PE, "Guardar", { ...perfil, ranking: "on", alias: "Puma", foto: await foto("#f00") });
  assert.ok(!hayFoto(A2.foto), "la foto reemplazada se borra");
  assert.equal((await nadie.ir(`/p/${A.slug}`)).status, 404);
  const rank = await beto.html("/ranking");
  assert.ok(rank.includes("Puma") && !rank.includes("Ana Editada"));
  assert.match(await (await ana.ir("/perfil/datos")).text(), /ana@crud\.test/);
  paso("perfil: editar, foto, público o privado, alias y descarga de datos");

  // Permisos: se repite cada formulario del equipo con quien no debe poder
  const retrato = async () => JSON.stringify(await Promise.all(["comunidades", "membresias", "eventos", "charlas", "retos", "articulos", "badges", "badges_persona", "movimientos", "canjes", "participaciones", "envios"].map((t) => uno(`SELECT count(*) n FROM ${t}`)))) + JSON.stringify(await uno("SELECT titulo FROM eventos WHERE id=?", ev)) + JSON.stringify(await uno("SELECT nombre, costo FROM articulos WHERE id=?", art));
  await beto.hacer(`/retos/${re}`, "Enviar a revisión", { enlace: "https://example.com/beto", compartir: "no" });
  const eB = await envio(re, Be);
  const forms = [
    [admin, C, "Crear", { nombre: "Intrusa", tipo: "user_group", ciudad: "X" }, "", [org]],
    [admin, C, "Guardar rol", { comunidad: String(c1), correo: Be.correo, rol: "organizador" }],
    [admin, P, "Crear enlace de acceso", {}, "", [org]],
    [org, "/equipo", "Crear evento", { ...datosEv, titulo: "Intruso" }],
    [org, E, "Guardar cambios", { ...datosEv, titulo: "Hackeado" }],
    [org, E, "Agregar", { ...ch, titulo: "Intrusa" }],
    [org, E, "Guardar", { papel: "speaker" }, `name="persona" value="${Be.id}"`],
    [org, R, "Crear reto", { ...base, titulo: "Intruso", tipo: "foto" }],
    [org, Rv, "Aprobar", {}, `value="${eB.id}"`],
    [org, S, "Agregar", { comunidad: String(c1), nombre: "Intruso", costo: "1", existencias: "9" }],
    [org, S, "Guardar", { nombre: "Gratis", costo: "1", existencias: "99" }, `name="id" value="${art}"`],
    [org, B, "Crear", { comunidad: String(c1), nombre: "Intruso", descripcion: "x", icono: "x", color: "verde" }],
    [org, P, "Ajustar", { comunidad: String(c1), puntos: "200", motivo: "x" }],
  ];
  const antes = await retrato(), accesos = (await uno("SELECT count(*) n FROM accesos")).n;
  let intentos = 0;
  for (const [dueno, ruta, boton, extra, con, mas = []] of forms) {
    const campos = await dueno.form(ruta, boton, con);
    for (const c of [nadie, beto, vol, otro, ...mas]) { await c.mandar(ruta, campos, extra); intentos++; assert.equal(await retrato(), antes, `${boton} en ${ruta}`); }
  }
  assert.equal((await uno("SELECT count(*) n FROM accesos")).n, accesos);
  assert.equal((await envio(re, Be)).estado, "pendiente");
  for (const u of ["/equipo", E, R, Rv, S, B, C, P, "/equipo/reporte"]) for (const c of [nadie, beto]) assert.ok([307, 404].includes((await c.ir(u)).status), u);
  paso(`permisos: ${intentos} intentos ajenos, ninguno cambió nada`);

  // Quitar y borrar
  await rol(V.correo, "quitar");
  assert.equal((await vol.ir("/equipo")).status, 307);
  await org.hacer(E, "Guardar cambios", datosEv);
  assert.equal((await nadie.ir(`/eventos/${ev}`)).status, 404, "al despublicar deja de verse");
  assert.match((await ana.hacer(PE, "Borrar para siempre", { confirmar: "no" })).msg, /BORRAR/);
  const f = (await uno("SELECT foto FROM personas WHERE id=?", A.id)).foto;
  await ana.hacer(PE, "Borrar para siempre", { confirmar: "borrar" });
  for (const t of ["movimientos", "envios", "participaciones", "canjes", "sesiones", "badges_persona"]) assert.equal((await uno(`SELECT count(*) n FROM ${t} WHERE persona_id=?`, A.id)).n, 0, t);
  assert.ok(!hayFoto(f) && !hayFoto(e3.foto));
  assert.match((await admin.hacer(PE, "Borrar para siempre", { confirmar: "BORRAR" })).msg, /única cuenta administradora/);
  await beto.hacer("/perfil", "Cerrar sesión", {});
  assert.equal((await beto.ir("/perfil")).status, 307);
  paso("quitar rol, despublicar, borrar cuenta con todo lo suyo y salir");
  console.log(`crud: ${n} bloques correctos con ${motor}`);
} finally {
  await terminar();
}
