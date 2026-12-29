// Crear, ver, editar y borrar todo lo que maneja el equipo y cada persona, y quién NO puede hacerlo.
// Uso: npm run build && npm run crud
import assert from "node:assert/strict";
import sharp from "sharp";
import { arrancar } from "./web.mjs";

const { Cliente, correo, uno, todos, hayFoto, motor, rutaAcceso, terminar } = await arrancar();
let n = 0;
const paso = (t) => { n++; console.log(`  ✓ ${t}`); };
const hora = (min) => new Date(Date.now() - 4 * 3600e3 + min * 60e3).toISOString().slice(0, 16); // Bolivia
const jpg = (c) => sharp({ create: { width: 600, height: 400, channels: 3, background: c } }).jpeg().toBuffer();
const foto = async (c) => new File([await jpg(c)], "f.jpg", { type: "image/jpeg" });

try {
  const admin = new Cliente(), ana = new Cliente(), beto = new Cliente(), org = new Cliente(), vol = new Cliente(), otro = new Cliente(), nadie = new Cliente();
  await admin.hacer(rutaAcceso, "Guardar y entrar", { clave: "clave-de-admin" });
  const alta = async (c, nombre) => {
    await c.registrar({ nombre: `${nombre} Crud`, correo: `${nombre.toLowerCase()}@crud.test` });
    await c.hacer("/perfil/editar", "Guardar", { nombre: `${nombre} Crud`, ranking: "on", foto: new File([], "") });
    return uno("SELECT * FROM personas WHERE correo=?", `${nombre.toLowerCase()}@crud.test`);
  };
  const A = await alta(ana, "Ana"), Be = await alta(beto, "Beto"), O = await alta(org, "Oli"), V = await alta(vol, "Vale"), X = await alta(otro, "Otto");
  assert.ok(A && Be && O && V && X);
  paso("cuentas: alta con código por correo");

  // Comunidades y roles
  const C = "/equipo/comunidades";
  for (const nombre of ["Crud Uno", "Crud Dos"]) assert.match((await admin.hacer(C, "Crear", { nombre, tipo: "student_group", ciudad: "Oruro" })).msg, /creada/);
  assert.match((await admin.hacer(C, "Crear", { nombre: "Crud Uno", tipo: "user_group", ciudad: "Oruro" })).msg, /Ya existe/);
  assert.match((await admin.hacer(C, "Crear", { nombre: "Lejos", tipo: "user_group", ciudad: "Lima" })).msg, /departamento/);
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
  await org.hacer(E, "Agregar", ch); await org.hacer(E, "Agregar", { ...ch, titulo: "Charla B" });
  assert.match((await org.hacer(E, "Agregar", { ...ch, fin: ch.inicio })).msg, /horas/);
  assert.match((await org.hacer(E, "Agregar", { ...ch, inicio: "99:99", fin: "99:99" })).msg, /horas/);
  assert.match((await org.hacer("/equipo", "Crear evento", { ...datosEv, inicio: "2026-99-99T99:99", fin: "2027-99-99T99:99" })).msg, /no existe/);
  // Un evento que pasa de medianoche, y que luego cambia de día
  await org.hacer("/equipo", "Crear evento", { ...datosEv, titulo: "Crud noche", inicio: "2027-05-14T20:00", fin: "2027-05-15T01:00" });
  const noche = (await uno("SELECT id FROM eventos WHERE titulo='Crud noche'")).id, N = `/equipo/eventos/${noche}`;
  await org.hacer(N, "Agregar", { titulo: "Tarde", ponente: "", inicio: "23:30", fin: "00:15" });
  await org.hacer(N, "Guardar cambios", { ...datosEv, titulo: "Crud noche", inicio: "2027-05-21T20:00", fin: "2027-05-22T01:00" });
  assert.deepEqual({ ...await uno("SELECT inicio, fin FROM charlas WHERE evento_id=?", noche) }, { inicio: "2027-05-21T23:30", fin: "2027-05-22T00:15" });
  const [cA, cB] = await todos("SELECT * FROM charlas WHERE evento_id=? ORDER BY titulo", ev);
  assert.match((await org.hacer(E, "Guardar", { ...ch, titulo: "Charla A2" }, `name="id" value="${cA.id}"`)).msg, /guardada/);
  assert.equal((await uno("SELECT titulo t FROM charlas WHERE id=?", cA.id)).t, "Charla A2");
  const borrar = (c, ruta, tipo, id) => c.hacer(ruta, "Sí, borrar", {}, `name="tipo" value="${tipo}"/><input type="hidden" name="id" value="${id}"`);
  const restaurar = (c, tipo, id) => c.hacer("/equipo/papelera", "Restaurar", {}, `name="tipo" value="${tipo}"/><input type="hidden" name="id" value="${id}"`);
  await borrar(org, E, "charla", cB.id);
  assert.ok(!(await nadie.html(`/eventos/${ev}`)).includes("Charla B"));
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
  await borrar(org, E, "charla", cA.id);
  assert.equal((await beto.ir(`/q/${cA.qr}`)).status, 404, "el código de una charla borrada no sirve");
  assert.match(await ana.html(`/eventos/${ev}`), /Charla A2/, "quien fue la sigue viendo");
  await restaurar(org, "charla", cA.id);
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
  await ana.hacer("/muro", "Enviar a revisión", { reto: String(rf), foto: await foto("#090"), texto: "Mi foto" });
  assert.match(await ana.html("/muro"), /1 envío en revisión/);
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
  await org.hacer(S, "Guardar", { nombre: "Taza Crud 2", costo: "60", existencias: "1", foto: await foto("#00f") }, `name="id" value="${art}"`);
  const fotoSwag = async () => (await uno("SELECT foto f FROM articulos WHERE id=?", art)).f, sf1 = await fotoSwag();
  assert.equal((await ana.ir(`/fotos/${sf1}`)).status, 200); assert.equal((await nadie.ir(`/fotos/${sf1}`)).status, 404);
  assert.ok((await ana.html("/swag")).includes(sf1));
  await org.hacer(S, "Guardar", { nombre: "Taza Crud 2", costo: "60", existencias: "1", foto: await foto("#0ff") }, `name="id" value="${art}"`);
  assert.ok(await fotoSwag() !== sf1 && !hayFoto(sf1) && hayFoto(await fotoSwag()), "la foto nueva reemplaza a la anterior");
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
  // Dar un punto a alguien ajeno abriría su ficha, con su correo
  assert.match((await org.hacer(P, "Ajustar", { comunidad: String(c1), puntos: "1", motivo: "x", persona: String(X.id) })).msg, /no pasó/);
  assert.match((await org.hacer(P, "Dar badge", { badge: String(bg), persona: String(X.id) }).catch(() => ({ msg: "no pasó" }))).msg, /no pasó/);
  assert.equal((await org.ir(`/equipo/personas/${X.id}`)).status, 404);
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
  const PE = "/perfil/editar", perfil = { nombre: "Ana Editada", ocupacion: "Cloud", github: "https://github.com/ejemplo", alias: "", ciudad: "Oruro", nacimiento: "1995-05-20", foto: new File([], "") };
  assert.match((await ana.hacer(PE, "Guardar", { ...perfil, ciudad: "", nacimiento: "2999-01-01" })).msg, /nacimiento/);
  assert.match((await ana.hacer(PE, "Guardar", { ...perfil, ciudad: "Lima" })).msg, /departamento/);
  assert.match(await ana.html("/"), /Completa tu perfil/);
  assert.match((await ana.hacer(PE, "Guardar", { ...perfil, ciudad: "Oruro", nacimiento: "1995-05-20", foto: await foto("#fff") })).msg, /Perfil completo/);
  assert.ok(!(await ana.html("/")).includes("Completa tu perfil"));
  assert.match((await ana.hacer(PE, "Guardar", { ...perfil, web: "javascript:alert(1)" })).msg, /https/);
  assert.match((await ana.hacer(PE, "Guardar", { ...perfil, publico: "on", ranking: "on", foto: await foto("#00f") })).msg, /guardado/);
  const A2 = await uno("SELECT * FROM personas WHERE id=?", A.id);
  assert.ok(hayFoto(A2.foto));
  const publico = await nadie.html(`/p/${A.slug}`);
  assert.ok(publico.includes("Editada") && !publico.includes("1995-05-20") && !publico.includes(A.correo), "el nacimiento y el correo no son públicos");
  assert.match(await beto.html("/ranking"), /Ana Editada/);
  await ana.hacer(PE, "Guardar", { ...perfil, ranking: "on", alias: "Puma", foto: await foto("#f00") });
  for (const u of ["/ranking", "/tarjeta?tipo=ranking"]) {
    const h = await ana.html(u), cuerpo = h.slice(h.indexOf("<main"), h.indexOf("</main>"));
    assert.ok(cuerpo.includes("Puma") && !cuerpo.includes("Ana Editada"), `${u} respeta el alias`);
  }
  const visto = await beto.html("/ranking");
  assert.ok(visto.includes("Puma") && !visto.includes(`"${A.id}",{"className"`), "el id de quien usa alias no viaja");
  assert.ok(!hayFoto(A2.foto), "la foto reemplazada se borra");
  assert.equal((await nadie.ir(`/p/${A.slug}`)).status, 404);
  const rank = await beto.html("/ranking");
  assert.ok(rank.includes("Puma") && !rank.includes("Ana Editada"));
  assert.match(await (await ana.ir("/perfil/datos")).text(), /ana@crud\.test/);
  paso("perfil: editar, foto, público o privado, alias y descarga de datos");

  // Permisos: se repite cada formulario del equipo con quien no debe poder
  const retrato = async () => JSON.stringify(await Promise.all(["comunidades", "membresias", "eventos", "charlas", "retos", "articulos", "badges", "badges_persona", "movimientos", "canjes", "participaciones", "envios"].map((t) => uno(`SELECT count(*) n FROM ${t}`)))) + JSON.stringify(await uno("SELECT titulo FROM eventos WHERE id=?", ev)) + JSON.stringify(await uno("SELECT nombre, costo FROM articulos WHERE id=?", art))
    + JSON.stringify(await todos(["comunidades", "eventos", "charlas", "retos", "articulos", "badges"].map((t) => `SELECT '${t}' t, count(borrado_en) n FROM ${t}`).join(" UNION ALL "))) + JSON.stringify(await uno("SELECT nombre FROM badges WHERE id=?", bg));
  await beto.hacer(`/retos/${re}`, "Enviar a revisión", { enlace: "https://example.com/beto", compartir: "no" });
  const eB = await envio(re, Be);
  const forms = [
    [admin, C, "Crear", { nombre: "Intrusa", tipo: "user_group", ciudad: "Oruro" }, "", [org]],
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
    [org, S, "Sí, borrar", {}, `value="articulo"`],
    [org, E, "Sí, borrar", {}, `value="evento"`],
    [org, `${R}/${rf}`, "Sí, borrar", {}, `value="reto"`],
    [org, B, "Sí, borrar", {}, `name="id" value="${bg}"`],
    [org, B, "Guardar", { nombre: "Hackeado", descripcion: "x" }, `name="id" value="${bg}"`],
    [admin, C, "Sí, borrar", {}, `name="id" value="${c1}"`, [org]],
    [admin, B, "Sí, borrar", {}, `name="id" value="${(await uno("SELECT id FROM badges WHERE clave='speaker'")).id}"`, [org]],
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

  // Papelera: se oculta a quien llega, y quien ya lo tenía lo conserva
  const antesDe = await saldo();
  await borrar(org, S, "articulo", art);
  assert.ok(!(await beto.html("/swag")).includes("Taza Crud 2"));
  assert.match(await ana.html("/swag"), /Canje: Taza Crud 2/, "su historial no cambia");
  await borrar(org, B, "badge", bg);
  assert.match(await ana.html("/perfil"), /Badge Crud/, "quien lo ganó lo conserva");
  assert.ok(!(await org.html(`/equipo/personas/${Be.id}`)).includes("Badge Crud"), "ya no se puede dar");
  await restaurar(org, "badge", bg);
  await org.hacer(B, "Guardar", { nombre: "Badge Crud", descripcion: "Por ayudar", hasta: "2020-01-01" }, `name="id" value="${bg}"`);
  assert.match(await ana.html("/perfil"), /Edición limitada/);
  assert.ok(!(await org.html(`/equipo/personas/${Be.id}`)).includes("Badge Crud"), "fuera de plazo no se da");
  const auto = (await uno("SELECT id FROM badges WHERE clave='manos-a-la-obra'")).id;
  assert.match(await beto.html("/perfil"), /Manos a la obra/);
  await borrar(admin, B, "badge", auto);
  assert.ok(!(await beto.html("/perfil")).includes("Manos a la obra"));
  assert.match(await ana.html("/perfil"), /Manos a la obra/);
  await org.hacer(E, "Guardar", { papel: "voluntario" }, `name="persona" value="${Be.id}"`);
  assert.equal(await uno("SELECT 1 FROM badges_persona WHERE persona_id=? AND badge_id=?", Be.id, auto), undefined, "un automático borrado no se entrega");
  await restaurar(admin, "badge", auto);
  await borrar(org, `${R}/${rf}`, "reto", rf);
  assert.equal((await beto.ir(`/retos/${rf}`)).status, 404);
  assert.match(await ana.html("/retos?ver=mios"), /Crud foto/);
  assert.equal((await ana.ir(`/retos/${rf}`)).status, 200);
  await borrar(org, E, "evento", ev);
  assert.equal((await nadie.ir(`/eventos/${ev}`)).status, 404);
  assert.ok(!(await nadie.html("/eventos")).includes("Evento Crud 2"));
  assert.equal((await ana.ir(`/eventos/${ev}`)).status, 200, "su sello sigue abriendo");
  assert.equal((await org.ir(`${E}/puerta`)).status, 404);
  await restaurar(org, "evento", ev);
  await borrar(admin, C, "comunidad", c1);
  assert.equal((await org.ir("/equipo")).status, 307, "sin comunidad no hay panel");
  assert.equal((await nadie.ir(`/eventos/${ev}`)).status, 404);
  assert.match((await admin.hacer(C, "Crear", { nombre: "Crud Uno", tipo: "user_group", ciudad: "Oruro" })).msg, /papelera/);
  assert.equal(await saldo(), antesDe, "nadie pierde puntos");
  await restaurar(admin, "comunidad", c1);
  assert.match(await nadie.html(`/eventos/${ev}`), /Evento Crud 2/);
  paso("papelera: borrar y restaurar los 6 tipos, plazo de los badges y nada se pierde");

  // Sorteo y tarjetas
  const SORTEO = `${E}/sorteo`, dentro = async () => (await todos("SELECT persona_id p FROM participaciones x WHERE evento_id=? AND NOT EXISTS (SELECT 1 FROM membresias m WHERE m.persona_id=x.persona_id AND m.rol='organizador') ORDER BY p", ev)).map((x) => x.p);
  const TJ = (tipo, id = 0) => `/tarjeta?tipo=${tipo}&id=${id}`, sorteos = () => todos("SELECT * FROM sorteos WHERE evento_id=? ORDER BY id", ev);
  const pueden = await dentro();
  assert.ok(pueden.includes(A.id) && pueden.length >= 2);
  for (const c of [vol, otro, ana]) assert.ok([307, 404].includes((await c.ir(SORTEO)).status), "solo organiza quien puede");
  const boleta = await org.form(SORTEO, "Sortear");
  assert.match((await org.mandar(SORTEO, boleta, { premio: " " })).msg, /Falta: premio/);
  for (const c of [vol, otro, ana, nadie]) await c.mandar("/muro", boleta, { premio: "Trampa" }).catch(() => {});
  assert.equal((await sorteos()).length, 0, "nadie más puede sortear");
  const doble = await Promise.all([1, 2].map(() => org.mandar(SORTEO, boleta, { premio: "Taza <b>" })));
  assert.equal(doble.filter((x) => /Ya se hizo otro sorteo/.test(x.msg)).length, 1, "un doble toque sortea una vez");
  const [s1] = await sorteos();
  assert.ok(pueden.includes(s1.persona_id));
  assert.ok((await org.html(SORTEO)).includes("Taza &lt;b&gt;"));
  await org.hacer(SORTEO, "No está", {});
  assert.equal((await sorteos())[0].ausente, 1);
  assert.match(await org.html(SORTEO), /No estaba/);
  for (let i = 1; i < pueden.length; i++) await org.hacer(SORTEO, "Sortear", { premio: `Premio ${i}` });
  assert.deepEqual((await sorteos()).map((x) => x.persona_id).sort((a, b) => a - b), pueden, "cada quien sale una sola vez");
  assert.match((await org.mandar(SORTEO, boleta, { premio: "Otro", visto: String(pueden.length) })).msg, /No queda nadie/);
  const quien = { [A.id]: ana, [Be.id]: beto, [V.id]: vol, [X.id]: otro };
  for (const s of await sorteos()) {
    if (!quien[s.persona_id]) continue;
    assert.equal((await quien[s.persona_id].ir(TJ("sorteo", s.id))).status, s.ausente ? 404 : 200);
    assert.equal((await org.ir(TJ("sorteo", s.id))).status, 404, "el premio de otra persona no");
    assert.equal(/Ganaste en el sorteo/.test(await quien[s.persona_id].html(`/eventos/${ev}`)), !s.ausente);
  }
  const suyo = (await uno("SELECT badge_id b FROM badges_persona WHERE persona_id=? ORDER BY badge_id LIMIT 1", A.id)).b;
  for (const u of [TJ("evento", ev), TJ("badge", suyo), TJ("anio"), TJ("ranking"), "/tarjeta"]) assert.match(await ana.html(u), /<canvas/, u);
  for (const u of [TJ("evento", 999999), TJ("badge", 999999), TJ("otra"), TJ("invitacion", 999999)]) assert.equal((await ana.ir(u)).status, 404, u);
  assert.equal((await nadie.ir(TJ("evento", ev))).status, 307);
  paso("sorteo: permisos, doble toque, ausentes y sin repetir; tarjetas solo de lo propio");

  // El equipo mira la web como usuario
  assert.equal((await admin.hacer("/equipo", "Ver como usuario", {})).r.status, 303);
  assert.equal((await admin.ir("/equipo")).status, 307);
  assert.match(await admin.html("/"), /Volver a Equipo/);
  assert.equal((await admin.hacer("/", "Volver a Equipo", {})).r.status, 303);
  await admin.html("/equipo");
  paso("vista de usuario para el equipo, ida y vuelta");

  // Quitar y borrar
  await rol(V.correo, "quitar");
  assert.equal((await vol.ir("/equipo")).status, 307);
  await org.hacer(E, "Guardar cambios", datosEv);
  assert.equal((await nadie.ir(`/eventos/${ev}`)).status, 404, "al despublicar deja de verse");
  assert.match((await ana.hacer(PE, "Borrar para siempre", { confirmar: "no" })).msg, /BORRAR/);
  const f = (await uno("SELECT foto FROM personas WHERE id=?", A.id)).foto;
  await ana.hacer(PE, "Borrar para siempre", { confirmar: "borrar" });
  for (const t of ["movimientos", "envios", "participaciones", "canjes", "sesiones", "badges_persona", "sorteos"]) assert.equal((await uno(`SELECT count(*) n FROM ${t} WHERE persona_id=?`, A.id)).n, 0, t);
  assert.ok(!hayFoto(f) && !hayFoto(e3.foto));
  assert.match((await admin.hacer(PE, "Borrar para siempre", { confirmar: "BORRAR" })).msg, /única cuenta administradora/);
  await beto.hacer("/perfil", "Cerrar sesión", {});
  assert.equal((await beto.ir("/perfil")).status, 307);
  paso("quitar rol, despublicar, borrar cuenta con todo lo suyo y salir");
  console.log(`crud: ${n} bloques correctos con ${motor}`);
} finally {
  await terminar();
}
