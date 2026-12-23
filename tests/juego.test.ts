import { test, before } from "node:test";
import assert from "node:assert/strict";
process.env.KINUA_DATOS = ":memory:";
const { ejecutar, una } = await import("../src/lib/db.ts");
const c = await import("../src/lib/cuentas.ts");
const j = await import("../src/lib/juego.ts");
const { horaLocal, sumarMin, celda } = await import("../src/lib/util.ts");

const ahora = horaLocal();
const anio = ahora.slice(0, 4);
let com = 0, org = 0, n = 0;
const persona = (o = {}) => c.crearPersona({ correo: `p${++n}@ejemplo.test`, nombre: `Persona ${n}`, clave: null, ranking: true, ...o });
const evento = (min = 0, comunidad = com) =>
  ejecutar("INSERT INTO eventos (comunidad_id,titulo,inicio,fin,publicado) VALUES (?,?,?,?,1)", comunidad, `E${++n}`, sumarMin(ahora, min - 30), sumarMin(ahora, min + 90)).id;
const charla = (e: number, min = 0) => {
  const qr = `QR${++n}`;
  const id = ejecutar("INSERT INTO charlas (evento_id,titulo,inicio,fin,qr) VALUES (?,?,?,?,?)", e, "Charla", sumarMin(ahora, min - 5), sumarMin(ahora, min + 30), qr).id;
  return { id, qr };
};
const reto = (o: Record<string, string | number | null> = {}) => {
  const r = { evento_id: null, tipo: "enlace", respuesta: "", puntos: 30, momento: "fuera", abre: sumarMin(ahora, -60), cierra: sumarMin(ahora, 60), ...o };
  return ejecutar("INSERT INTO retos (comunidad_id,evento_id,titulo,descripcion,tipo,respuesta,puntos,momento,abre,cierra) VALUES (?,?,?,?,?,?,?,?,?,?)",
    com, r.evento_id, `R${++n}`, "d", r.tipo, r.respuesta, r.puntos, r.momento, r.abre, r.cierra).id;
};
const url = { enlace: "https://ejemplo.test/a", compartir: true };

before(() => {
  com = ejecutar("INSERT INTO comunidades (nombre,tipo,ciudad) VALUES ('UG','user_group','La Paz')").id;
  org = persona();
  ejecutar("INSERT INTO membresias VALUES (?,?,'organizador')", org, com);
});

test("el check-in paga una sola vez y da el primer badge", () => {
  const p = persona(), e = evento();
  assert.deepEqual(j.hacerCheckin(p, e, org), { nuevo: true, puntos: 50, badges: ["Primera vez"] });
  assert.equal(j.hacerCheckin(p, e, org).nuevo, false);
  assert.equal(j.saldoEn(p, com), 50);
});

test("no hay check-in fuera de horario, salvo a mano y en eventos pasados", () => {
  const p = persona(), pasado = evento(-3000), futuro = evento(3000);
  assert.throws(() => j.hacerCheckin(p, pasado, org), /3 horas/);
  assert.equal(j.hacerCheckin(p, pasado, org, { forzar: true }).puntos, 50);
  assert.throws(() => j.hacerCheckin(p, futuro, org, { forzar: true }), /no empezó/);
});

test("la charla exige check-in y horario, y se paga una vez", () => {
  const p = persona(), e = evento(), ch = charla(e), tarde = charla(e, 60);
  assert.throws(() => j.asistirCharla(p, ch.qr), /check-in/);
  j.hacerCheckin(p, e, org);
  assert.equal(j.asistirCharla(p, ch.qr.toLowerCase()).puntos, 20);
  assert.equal(j.asistirCharla(p, ch.qr).nuevo, false);
  assert.throws(() => j.asistirCharla(p, tarde.qr), /todavía no/);
  assert.throws(() => j.evaluarCharla(p, tarde.id, 5, ""), /asististe/);
  assert.equal(j.evaluarCharla(p, ch.id, 5, "").puntos, 10);
  assert.equal(j.evaluarCharla(p, ch.id, 3, "cambio").puntos, 0);
});

test("cambiar de papel paga el nuevo y compensa el anterior", () => {
  const p = persona(), e = evento();
  j.hacerCheckin(p, e, org);
  j.cambiarPapel(p, e, "speaker", org);
  assert.equal(j.saldoEn(p, com), 150);
  j.cambiarPapel(p, e, "speaker", org);
  assert.equal(j.saldoEn(p, com), 150);
  j.cambiarPapel(p, e, "asistente", org);
  assert.equal(j.saldoEn(p, com), 50);
  j.cambiarPapel(p, e, "speaker", org);
  assert.equal(j.saldoEn(p, com), 150);
  j.cambiarPapel(p, e, "voluntario", org);
  assert.equal(j.saldoEn(p, com), 130);
});

test("un reto revisado paga al aprobar, y un rechazo se puede reenviar", () => {
  const p = persona(), r = reto();
  assert.equal(j.enviarReto(p, r, url).estado, "pendiente");
  assert.throws(() => j.enviarReto(p, r, url), /revisando/);
  const id = j.envioDe(p, r)!.id;
  assert.throws(() => j.revisar(id, p, true), /propio/);
  assert.throws(() => j.revisar(id, org, false), /motivo/);
  j.revisar(id, org, false, "Falta el enlace");
  assert.equal(j.muro(p, { reto: r }).length, 0);
  j.enviarReto(p, r, url);
  const id2 = j.envioDe(p, r)!.id;
  assert.equal(j.revisar(id2, org, true).puntos, 30);
  assert.throws(() => j.revisar(id2, org, true), /ya fue/);
  assert.equal(j.muro(p, { reto: r }).length, 1);
});

test("los retos de fuera tienen tope mensual y los del evento, por evento", () => {
  const p = persona();
  const pagar = (r: number) => { j.enviarReto(p, r, url); return j.revisar(j.envioDe(p, r)!.id, org, true).puntos; };
  assert.deepEqual([pagar(reto()), pagar(reto()), pagar(reto())], [30, 10, 0]);
  const e = evento(), de = () => reto({ evento_id: e, momento: "evento", puntos: 40 });
  assert.throws(() => pagar(de()), /check-in/);
  j.hacerCheckin(p, e, org);
  assert.deepEqual([pagar(de()), pagar(de())], [40, 20]);
});

test("los retos con respuesta se corrigen solos y limitan los intentos", () => {
  const p = persona(), r = reto({ tipo: "pregunta", respuesta: "Amazon S3", puntos: 10 });
  assert.throws(() => j.enviarReto(p, r, { texto: "ec2" }), /No es/);
  assert.equal(j.enviarReto(p, r, { texto: "  amazon  s3 ", compartir: true }).puntos, 10);
  assert.equal(j.muro(p, { reto: r }).length, 0);
  const q = persona();
  for (let i = 0; i < 5; i++) assert.throws(() => j.enviarReto(q, r, { texto: "x" }), /No es/);
  assert.throws(() => j.enviarReto(q, r, { texto: "amazon s3" }), /Demasiados/);
});

test("no se aceptan enlaces peligrosos ni retos cerrados", () => {
  const p = persona();
  assert.throws(() => j.enviarReto(p, reto(), { enlace: "javascript:alert(1)" }), /enlace/);
  assert.throws(() => j.enviarReto(p, reto({ cierra: sumarMin(ahora, -5) }), url), /abierto/);
});

test("el canje baja el saldo, no la experiencia, y es todo o nada", () => {
  const p = persona();
  j.hacerCheckin(p, evento(), org);
  const art = (costo: number, ex: number) => ejecutar("INSERT INTO articulos (comunidad_id,nombre,costo,existencias) VALUES (?,?,?,?)", com, "Sticker", costo, ex).id;
  const a = art(30, 1), caro = art(500, 5);
  assert.throws(() => j.canjear(p, caro, org), /faltan 450/);
  assert.equal(j.canjear(p, a, org).queda, 20);
  assert.throws(() => j.canjear(p, a, org), /no queda/);
  assert.equal(j.xpDelAnio(p, anio), 50);
  assert.equal(una<{ existencias: number }>("SELECT existencias FROM articulos WHERE id=?", caro)!.existencias, 5);
});

test("el saldo de una comunidad no se gasta en otra", () => {
  const otra = ejecutar("INSERT INTO comunidades (nombre,tipo,ciudad) VALUES ('SBG','student_group','Sucre')").id;
  const p = persona();
  j.hacerCheckin(p, evento(), org);
  const a = ejecutar("INSERT INTO articulos (comunidad_id,nombre,costo,existencias) VALUES (?,'X',10,1)", otra).id;
  assert.throws(() => j.canjear(p, a, org), /faltan/);
  assert.ok(j.hacerCheckin(p, evento(0, otra), org).badges.includes("Explorador"));
});

test("el ranking respeta la privacidad y excluye a organizadores", () => {
  const e = evento(), ve = persona(), oculto = persona({ ranking: false }), alias = persona();
  ejecutar("UPDATE personas SET alias='Nube', publico=1 WHERE id=?", alias);
  for (const p of [ve, oculto, alias, org]) j.hacerCheckin(p, e, null);
  const r = j.ranking({ anio, evento: e });
  assert.deepEqual(r.map((x) => x.id).sort(), [ve, alias].sort());
  assert.deepEqual(r.map((x) => x.puesto), [1, 1]);
  const a = r.find((x) => x.id === alias)!;
  assert.deepEqual([a.nombre, a.slug, a.foto], ["Nube", null, null]);
});

test("el reporte cuenta asistencias y personas nuevas", () => {
  const p = persona();
  j.hacerCheckin(p, evento(), org);
  j.hacerCheckin(p, evento(), org);
  const f = j.reporte([com], anio).find((x) => x.id === p)!;
  assert.deepEqual([f.eventos, f.xp, f.nuevo], [2, 100, 1]);
  assert.equal(j.reporte([], anio).length, 0);
});

test("contraseñas, enlaces de un solo uso y permisos", async () => {
  const id = c.crearPersona({ correo: " Ana@Ejemplo.test ", nombre: "Ana", clave: await c.cifrar("clave-larga") });
  assert.equal(await c.comprobarClave("ana@ejemplo.test", "clave-larga"), id);
  await assert.rejects(c.comprobarClave("ana@ejemplo.test", "otra"), /no coinciden/);
  await assert.rejects(c.comprobarClave("nadie@ejemplo.test", "otra"), /no coinciden/);
  assert.throws(() => c.crearPersona({ correo: "ana@ejemplo.test", nombre: "Otra", clave: null }), /ya tiene/);
  const s = c.abrirSesion(id);
  assert.equal(c.personaDeSesion(s)!.id, id);
  const t = c.crearAcceso(id);
  await c.usarAcceso(t, "nueva-clave");
  await assert.rejects(c.usarAcceso(t, "nueva-clave"), /ya se usó/);
  assert.equal(c.personaDeSesion(s), undefined);
  assert.equal(c.puede({ id, es_admin: 0 }, com, "atender"), false);
  assert.equal(c.puede({ id: org, es_admin: 0 }, com, "organizar"), true);
});

test("el CSV neutraliza fórmulas", () => {
  assert.equal(celda("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(celda('a"b'), '"a""b"');
  assert.equal(celda(-5), "-5");
});
