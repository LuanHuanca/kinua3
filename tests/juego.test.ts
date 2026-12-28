import { after, before, test } from "node:test";
import assert from "node:assert/strict";
process.env.KINUA_DATOS = ":memory:"; // Con KINUA_PG se usa esa base: ver tests/con-postgres.mjs
const { cerrar, ejecutar, insertar, tx, una } = await import("../src/lib/db.ts");
const c = await import("../src/lib/cuentas.ts");
const j = await import("../src/lib/juego.ts");
const { horaLocal, sumarMin, celda } = await import("../src/lib/util.ts");

const ahora = horaLocal();
const anio = ahora.slice(0, 4);
let com = 0, org = 0, n = 0;
const persona = async (o = {}) => await c.crearPersona({ correo: `p${++n}@ejemplo.test`, nombre: `Persona ${n}`, clave: null, ranking: true, ...o });
const evento = async (min = 0, comunidad = com) =>
  await insertar("INSERT INTO eventos (comunidad_id,titulo,inicio,fin,publicado) VALUES (?,?,?,?,1)", comunidad, `E${++n}`, sumarMin(ahora, min - 30), sumarMin(ahora, min + 90));
const charla = async (e: number, min = 0) => {
  const qr = `QR${++n}`;
  const id = await insertar("INSERT INTO charlas (evento_id,titulo,inicio,fin,qr) VALUES (?,?,?,?,?)", e, "Charla", sumarMin(ahora, min - 5), sumarMin(ahora, min + 30), qr);
  return { id, qr };
};
const reto = async (o: Record<string, string | number | null> = {}) => {
  const r = { evento_id: null, tipo: "enlace", respuesta: "", puntos: 30, momento: "fuera", abre: sumarMin(ahora, -60), cierra: sumarMin(ahora, 60), ...o };
  return await insertar("INSERT INTO retos (comunidad_id,evento_id,titulo,descripcion,tipo,respuesta,puntos,momento,abre,cierra) VALUES (?,?,?,?,?,?,?,?,?,?)",
    com, r.evento_id, `R${++n}`, "d", r.tipo, r.respuesta, r.puntos, r.momento, r.abre, r.cierra);
};
const url = { enlace: "https://ejemplo.test/a", compartir: true };

after(cerrar);
before(async () => {
  com = await insertar("INSERT INTO comunidades (nombre,tipo,ciudad) VALUES ('UG','user_group','La Paz')");
  org = await persona();
  await ejecutar("INSERT INTO membresias VALUES (?,?,'organizador')", org, com);
});

test("el check-in paga una sola vez y da el primer badge", async () => {
  const p = await persona(), e = await evento();
  assert.deepEqual(await j.hacerCheckin(p, e, org), { nuevo: true, puntos: 50, badges: ["Primera vez"] });
  assert.equal((await j.hacerCheckin(p, e, org)).nuevo, false);
  assert.equal(await j.saldoEn(p, com), 50);
});

test("no hay check-in fuera de horario, salvo a mano y en eventos pasados", async () => {
  const p = await persona(), pasado = await evento(-3000), futuro = await evento(3000);
  await assert.rejects(() => j.hacerCheckin(p, pasado, org), /3 horas/);
  assert.equal((await j.hacerCheckin(p, pasado, org, { forzar: true })).puntos, 50);
  await assert.rejects(() => j.hacerCheckin(p, futuro, org, { forzar: true }), /no empezó/);
});

test("la charla exige check-in y horario, y se paga una vez", async () => {
  const p = await persona(), e = await evento(), ch = await charla(e), tarde = await charla(e, 60);
  await assert.rejects(() => j.asistirCharla(p, ch.qr), /check-in/);
  await j.hacerCheckin(p, e, org);
  assert.equal((await j.asistirCharla(p, ch.qr.toLowerCase())).puntos, 20);
  assert.equal((await j.asistirCharla(p, ch.qr)).nuevo, false);
  await assert.rejects(() => j.asistirCharla(p, tarde.qr), /todavía no/);
  await assert.rejects(() => j.evaluarCharla(p, tarde.id, 5, ""), /asististe/);
  assert.equal((await j.evaluarCharla(p, ch.id, 5, "")).puntos, 10);
  assert.equal((await j.evaluarCharla(p, ch.id, 3, "cambio")).puntos, 0);
});

test("cambiar de papel paga el nuevo y compensa el anterior", async () => {
  const p = await persona(), e = await evento();
  await j.hacerCheckin(p, e, org);
  await j.cambiarPapel(p, e, "speaker", org);
  assert.equal(await j.saldoEn(p, com), 150);
  await j.cambiarPapel(p, e, "speaker", org);
  assert.equal(await j.saldoEn(p, com), 150);
  await j.cambiarPapel(p, e, "asistente", org);
  assert.equal(await j.saldoEn(p, com), 50);
  await j.cambiarPapel(p, e, "speaker", org);
  assert.equal(await j.saldoEn(p, com), 150);
  await j.cambiarPapel(p, e, "voluntario", org);
  assert.equal(await j.saldoEn(p, com), 130);
});

test("un reto revisado paga al aprobar, y un rechazo se puede reenviar", async () => {
  const p = await persona(), r = await reto();
  assert.equal((await j.enviarReto(p, r, url)).estado, "pendiente");
  await assert.rejects(() => j.enviarReto(p, r, url), /revisando/);
  const id = (await j.envioDe(p, r))!.id;
  await assert.rejects(() => j.revisar(id, p, true), /propio/);
  await assert.rejects(() => j.revisar(id, org, false), /motivo/);
  await j.revisar(id, org, false, "Falta el enlace");
  assert.equal((await j.muro(p, { reto: r })).length, 0);
  await j.enviarReto(p, r, url);
  const id2 = (await j.envioDe(p, r))!.id;
  assert.equal((await j.revisar(id2, org, true)).puntos, 30);
  await assert.rejects(() => j.revisar(id2, org, true), /ya fue/);
  assert.equal((await j.muro(p, { reto: r })).length, 1);
});

test("los retos de fuera tienen tope mensual y los del evento, por evento", async () => {
  const p = await persona();
  const pagar = async (r: number) => { await j.enviarReto(p, r, url); return (await j.revisar((await j.envioDe(p, r))!.id, org, true)).puntos; };
  assert.deepEqual([await pagar(await reto()), await pagar(await reto()), await pagar(await reto())], [30, 10, 0]);
  const e = await evento(), de = () => reto({ evento_id: e, momento: "evento", puntos: 40 });
  await assert.rejects(async () => pagar(await de()), /check-in/);
  await j.hacerCheckin(p, e, org);
  assert.deepEqual([await pagar(await de()), await pagar(await de())], [40, 20]);
});

test("los retos con respuesta se corrigen solos y limitan los intentos", async () => {
  const p = await persona(), r = await reto({ tipo: "pregunta", respuesta: "Amazon S3", puntos: 10 });
  await assert.rejects(() => j.enviarReto(p, r, { texto: "ec2" }), /No es/);
  assert.equal((await j.enviarReto(p, r, { texto: "  amazon  s3 ", compartir: true })).puntos, 10);
  assert.equal((await j.muro(p, { reto: r })).length, 0);
  const q = await persona();
  for (let i = 0; i < 5; i++) await assert.rejects(() => j.enviarReto(q, r, { texto: "x" }), /No es/);
  await assert.rejects(() => j.enviarReto(q, r, { texto: "amazon s3" }), /Demasiados/);
});

test("no se aceptan enlaces peligrosos ni retos cerrados", async () => {
  const p = await persona();
  await assert.rejects(async () => j.enviarReto(p, await reto(), { enlace: "javascript:alert(1)" }), /enlace/);
  await assert.rejects(async () => j.enviarReto(p, await reto({ cierra: sumarMin(ahora, -5) }), url), /abierto/);
});

test("el canje baja el saldo, no la experiencia, y es todo o nada", async () => {
  const p = await persona();
  await j.hacerCheckin(p, await evento(), org);
  const art = (costo: number, ex: number) => insertar("INSERT INTO articulos (comunidad_id,nombre,costo,existencias) VALUES (?,?,?,?)", com, "Sticker", costo, ex);
  const a = await art(30, 1), caro = await art(500, 5);
  await assert.rejects(() => j.canjear(p, caro, org), /faltan 450/);
  assert.equal((await j.canjear(p, a, org)).queda, 20);
  await assert.rejects(() => j.canjear(p, a, org), /no queda/);
  assert.equal(await j.xpDelAnio(p, anio), 50);
  assert.equal((await una<{ existencias: number }>("SELECT existencias FROM articulos WHERE id=?", caro))!.existencias, 5);
});

test("el saldo de una comunidad no se gasta en otra", async () => {
  const otra = await insertar("INSERT INTO comunidades (nombre,tipo,ciudad) VALUES ('SBG','student_group','Sucre')");
  const p = await persona();
  await j.hacerCheckin(p, await evento(), org);
  const a = await insertar("INSERT INTO articulos (comunidad_id,nombre,costo,existencias) VALUES (?,'X',10,1)", otra);
  await assert.rejects(() => j.canjear(p, a, org), /faltan/);
  assert.ok((await j.hacerCheckin(p, await evento(0, otra), org)).badges.includes("Explorador"));
});

test("el ranking respeta la privacidad y excluye a organizadores", async () => {
  const e = await evento(), ve = await persona(), oculto = await persona({ ranking: false }), alias = await persona();
  await ejecutar("UPDATE personas SET alias='Nube', publico=1 WHERE id=?", alias);
  for (const p of [ve, oculto, alias, org]) await j.hacerCheckin(p, e, null);
  const r = await j.ranking({ anio, evento: e });
  assert.deepEqual(r.map((x) => x.id).sort(), [ve, alias].sort());
  assert.deepEqual(r.map((x) => x.puesto), [1, 1]);
  const a = r.find((x) => x.id === alias)!;
  assert.deepEqual([a.nombre, a.slug, a.foto], ["Nube", null, null]);
});

test("el reporte cuenta asistencias y personas nuevas", async () => {
  const p = await persona();
  await j.hacerCheckin(p, await evento(), org);
  await j.hacerCheckin(p, await evento(), org);
  const f = (await j.reporte([com], anio)).find((x) => x.id === p)!;
  assert.deepEqual([f.eventos, f.xp, f.nuevo], [2, 100, 1]);
  assert.equal((await j.reporte([], anio)).length, 0);
});

test("contraseñas, enlaces de un solo uso y permisos", async () => {
  const id = await c.crearPersona({ correo: " Ana@Ejemplo.test ", nombre: "Ana", clave: await c.cifrar("clave-larga") });
  assert.equal((await c.comprobarClave("ana@ejemplo.test", "clave-larga")).id, id);
  await assert.rejects(c.comprobarClave("ana@ejemplo.test", "otra"), /no coinciden/);
  await assert.rejects(c.comprobarClave("nadie@ejemplo.test", "otra"), /no coinciden/);
  await assert.rejects(() => c.crearPersona({ correo: "ana@ejemplo.test", nombre: "Otra", clave: null }), /ya tiene/);
  const s = await c.abrirSesion(id);
  assert.equal((await c.personaDeSesion(s))!.id, id);
  const t = await c.crearAcceso(id);
  await c.usarAcceso(t, "nueva-clave");
  await assert.rejects(c.usarAcceso(t, "nueva-clave"), /ya se usó/);
  assert.equal(await c.personaDeSesion(s), undefined);
  assert.equal(await c.puede({ id, es_admin: 0 }, com, "atender"), false);
  assert.equal(await c.puede({ id: org, es_admin: 0 }, com, "organizar"), true);
});

test("el CSV neutraliza fórmulas", async () => {
  assert.equal(celda("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(celda('a"b'), '"a""b"');
  assert.equal(celda(-5), "-5");
});

test("dos canjes a la vez no gastan el mismo saldo ni la misma unidad", async () => {
  const p = await persona(), q = await persona(), e = await evento();
  await j.hacerCheckin(p, e, org);
  await j.hacerCheckin(q, e, org);
  const art = (ex: number) => insertar("INSERT INTO articulos (comunidad_id,nombre,costo,existencias) VALUES (?,'Taza',50,?)", com, ex);
  const bien = (r: PromiseSettledResult<unknown>[]) => r.filter((x) => x.status === "fulfilled").length;
  const muchas = await art(9), ultima = await art(1);
  assert.equal(bien(await Promise.allSettled([1, 2, 3].map(() => j.canjear(p, muchas, org)))), 1);
  assert.equal(await j.saldoEn(p, com), 0);
  await j.premiar({ persona: p, comunidad: com, accion: "ajuste", referencia: "x", puntos: 50, motivo: "x", zona: "America/La_Paz" });
  assert.equal(bien(await Promise.allSettled([j.canjear(p, ultima, org), j.canjear(q, ultima, org)])), 1);
});

test("si algo falla a mitad de una transacción, no queda nada", async () => {
  const antes = (await una<{ n: number }>("SELECT count(*) n FROM comunidades"))!.n;
  const falla = tx(async () => {
    await ejecutar("INSERT INTO comunidades (nombre,tipo,ciudad) VALUES ('Fantasma','user_group','X')");
    throw new Error("corte");
  });
  const fuera = una<{ n: number }>("SELECT count(*) n FROM comunidades");
  await assert.rejects(falla, /corte/);
  assert.equal((await fuera)!.n, antes);
  assert.equal((await una<{ n: number }>("SELECT count(*) n FROM comunidades"))!.n, antes);
});

test("el límite de intentos aguanta peticiones simultáneas", async () => {
  const r = await Promise.allSettled(Array.from({ length: 12 }, () => c.limitar("a la vez", 5, 10)));
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 5);
});
