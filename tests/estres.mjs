// Mucha gente a la vez: registro, puerta, golpes simultáneos sobre lo mismo y navegación.
// Uso: npm run build && npm run estres        ESTRES_GENTE (200) y ESTRES_SEGUNDOS (15) cambian la carga.
import assert from "node:assert/strict";
import { arrancar } from "./web.mjs";

const { Cliente, correo, uno, todos, motor, rutaAcceso, terminar } = await arrancar();
const GENTE = Number(process.env.ESTRES_GENTE || 200), SEG = Number(process.env.ESTRES_SEGUNDOS || 15);
const hora = (min) => new Date(Date.now() - 4 * 3600e3 + min * 60e3).toISOString().slice(0, 16);
const medir = async (t, fn) => { const a = performance.now(); try { return await fn(); } finally { t.push(performance.now() - a); } };
const resumen = (t) => { const s = t.toSorted((a, b) => a - b), q = (p) => Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))]); return `mediana ${q(0.5)} ms, p95 ${q(0.95)} ms, peor ${q(1)} ms`; };
/** Recorre la lista con `ancho` trabajos a la vez. */
async function aLaVez(lista, ancho, fn) {
  const cola = [...lista.entries()];
  await Promise.all(Array.from({ length: ancho }, async () => { for (let x; (x = cola.shift());) await fn(x[1], x[0]); }));
}

try {
  const admin = new Cliente("10.9.9.9"), t = { registro: [], puerta: [], ver: [] };
  await admin.hacer(rutaAcceso, "Guardar y entrar", { clave: "clave-de-admin" });
  await admin.hacer("/equipo/comunidades", "Crear", { nombre: "Estrés", tipo: "user_group", ciudad: "Oruro" });
  const c = (await uno("SELECT id FROM comunidades WHERE nombre='Estrés'")).id;
  await admin.hacer("/equipo", "Crear evento", { comunidad: String(c), titulo: "Evento Estrés", inicio: hora(-30), fin: hora(180), color: "verde", publicado: "on" });
  const ev = (await uno("SELECT id FROM eventos WHERE titulo='Evento Estrés'")).id;
  await admin.hacer("/equipo/retos", "Crear reto", { comunidad: String(c), titulo: "Código Estrés", descripcion: "x", tipo: "codigo", respuesta: "LLAMA", puntos: "10", momento: "evento", evento: String(ev), abre: hora(-60), cierra: hora(600) });
  const reto = (await uno("SELECT id FROM retos WHERE titulo='Código Estrés'")).id;
  await admin.hacer("/equipo/swag", "Agregar", { comunidad: String(c), nombre: "Sticker Estrés", costo: "50", existencias: "5" });
  const art = (await uno("SELECT id FROM articulos WHERE nombre='Sticker Estrés'")).id;

  // 1. Todos se registran a la vez, desde la misma wifi
  const gente = Array.from({ length: GENTE }, () => new Cliente("10.0.0.1"));
  let a = performance.now();
  await aLaVez(gente, 25, (g, i) => medir(t.registro, async () => {
    const x = await g.registrar({ nombre: `Persona ${i}`, correo: `p${i}@estres.test` });
    assert.equal(x.r.status, 303, `registro ${i}: ${x.msg || x.r.status}`);
  }));
  console.log(`  ✓ ${GENTE} registros con código por correo, 25 a la vez, en ${((performance.now() - a) / 1000).toFixed(1)} s: ${resumen(t.registro)}`);
  const P = await todos("SELECT id, qr, correo FROM personas WHERE correo LIKE '%@estres.test' ORDER BY id");
  assert.equal(P.length, GENTE);

  // 2. La puerta: 10 check-in a la vez
  const campos = await admin.form(`/c/${P[0].qr}`, "Hacer check-in", `name="evento" value="${ev}"`);
  a = performance.now();
  await aLaVez(P, 10, (p) => medir(t.puerta, () => admin.mandar(`/c/${p.qr}`, campos, { qr: p.qr })));
  assert.equal((await uno("SELECT count(*) n FROM participaciones WHERE evento_id=?", ev)).n, GENTE);
  console.log(`  ✓ ${GENTE} check-in, 10 a la vez, en ${((performance.now() - a) / 1000).toFixed(1)} s: ${resumen(t.puerta)}`);

  // Toda la sala escanea el QR de una charla
  await uno("INSERT INTO charlas (evento_id,titulo,ponente,inicio,fin,qr) VALUES (?,'Charla Estrés','',?,?,'ESTRES') RETURNING id", ev, hora(-5), hora(60));
  const sala = gente, marcar = await sala[0].form("/q/ESTRES", "Estoy en esta charla");
  t.charla = []; a = performance.now();
  await Promise.all(sala.map((g) => medir(t.charla, () => g.mandar("/q/ESTRES", marcar))));
  assert.equal((await uno("SELECT count(*) n FROM asistencias_charla a JOIN charlas c ON c.id = a.charla_id WHERE c.qr='ESTRES'")).n, sala.length);
  assert.equal((await uno("SELECT count(*) n FROM movimientos WHERE accion='charla' AND evento_id=?", ev)).n, sala.length);
  console.log(`  ✓ ${sala.length} personas marcan la misma charla a la vez, en ${((performance.now() - a) / 1000).toFixed(1)} s: ${resumen(t.charla)}`);

  // 3. Golpes simultáneos: nada se duplica
  const veces = (n, fn) => Promise.all(Array.from({ length: n }, (_, i) => fn(i)));
  const saldo = async (id) => (await uno("SELECT sum(saldo) s FROM movimientos WHERE persona_id=?", id)).s;
  await veces(20, () => admin.mandar(`/c/${P[0].qr}`, campos, { qr: P[0].qr }));
  assert.equal(await saldo(P[0].id), 70, "20 check-in iguales suman uno");
  const g0 = gente.at(-1), id0 = (await uno("SELECT id FROM personas WHERE correo=?", `p${GENTE - 1}@estres.test`)).id;
  const fr = await g0.form(`/retos/${reto}`, "Comprobar");
  await veces(5, () => g0.mandar(`/retos/${reto}`, fr, { texto: "LLAMA" }));
  assert.equal(await saldo(id0), 80, "5 respuestas iguales suman una");
  const entrega = await admin.form(`/c/${P[1].qr}`, "Entregar y descontar", `name="qr"`);
  await veces(10, () => admin.mandar(`/c/${P[1].qr}`, entrega, { qr: P[1].qr, articulo: String(art) }));
  assert.equal(await saldo(P[1].id), 20, "no se gasta dos veces el mismo saldo");
  await veces(30, (i) => admin.mandar(`/c/${P[i + 2].qr}`, entrega, { qr: P[i + 2].qr, articulo: String(art) }));
  assert.equal((await uno("SELECT existencias e FROM articulos WHERE id=?", art)).e, 0);
  assert.equal((await uno("SELECT count(*) n FROM canjes WHERE articulo_id=?", art)).n, 5, "5 unidades, 5 entregas");
  const doble = new Cliente();
  await doble.hacer("/registro", "Enviarme el código", { correo: "doble@estres.test" });
  await doble.hacer("/codigo", "Confirmar", { codigo: correo.codigo("doble@estres.test") });
  const fd = await doble.form("/codigo", "Crear cuenta");
  await veces(10, () => doble.mandar("/codigo", fd, { nombre: "Doble", clave: "clave-larga-1" }));
  assert.equal((await uno("SELECT count(*) n FROM personas WHERE correo='doble@estres.test'")).n, 1);
  const adivina = new Cliente();
  await adivina.hacer("/registro", "Enviarme el código", { correo: "adivina@estres.test" });
  const fa = await adivina.form("/codigo", "Confirmar");
  await veces(40, (i) => adivina.mandar("/codigo", fa, { codigo: String(i).padStart(6, "0") }));
  assert.ok((await uno("SELECT intentos n FROM codigos WHERE correo='adivina@estres.test'")).n <= 5, "40 intentos a la vez cuentan como 5");
  const enlace = (await admin.hacer(`/equipo/personas/${id0}`, "Crear enlace de acceso", {})).t.match(/\/acceso\/[\w-]+/)[0];
  const fe = await new Cliente().form(enlace, "Guardar y entrar");
  const usos = await veces(8, (i) => new Cliente().mandar(enlace, fe, { clave: `clave-carrera-${i}` }));
  assert.equal(usos.filter((x) => x.r.status === 303).length, 1, "el enlace se usa una vez");
  console.log("  ✓ golpes simultáneos: check-in, reto, saldo, últimas existencias, correo repetido, adivinar códigos y enlace de un uso");

  // 4. Navegación a la vez, con sesión
  const rutas = ["/", "/eventos", `/eventos/${ev}`, "/retos", `/retos/${reto}`, "/muro", "/ranking", "/swag", "/perfil", "/qr"];
  const fallos = new Map(), porRuta = new Map(rutas.map((r) => [r, []])), fin = performance.now() + SEG * 1000;
  await Promise.all(gente.slice(0, 50).map(async (g, i) => {
    for (let k = i; performance.now() < fin; k++) {
      const ruta = rutas[k % rutas.length], t0 = performance.now();
      const r = await g.ir(ruta).catch((e) => ({ status: e.cause?.code ?? e.message, arrayBuffer() {} }));
      await r.arrayBuffer();
      const d = performance.now() - t0;
      t.ver.push(d); porRuta.get(ruta).push(d);
      if (r.status !== 200) fallos.set(`${ruta} ${r.status}`, (fallos.get(`${ruta} ${r.status}`) ?? 0) + 1);
    }
  }));
  console.log(`  ${fallos.size ? "✗" : "✓"} ${t.ver.length} páginas en ${SEG} s con 50 personas a la vez (${Math.round(t.ver.length / SEG)}/s): ${resumen(t.ver)}`);
  const lentas = [...porRuta].map(([r, x]) => [r, x.toSorted((p, q) => p - q)[Math.floor(x.length / 2)]]).sort((x, y) => y[1] - x[1]).slice(0, 3);
  console.log(`    más lentas: ${lentas.map(([r, m]) => `${r} ${Math.round(m)} ms`).join(", ")}`);
  assert.equal(fallos.size, 0, JSON.stringify([...fallos]));
  let r = await medir([], () => admin.html("/equipo/reporte")); assert.match(r, /Persona 1/);

  // 5. Las cuentas cuadran
  assert.equal((await todos("SELECT persona_id FROM movimientos GROUP BY persona_id, comunidad_id HAVING sum(saldo) < 0")).length, 0, "saldos negativos");
  assert.equal((await todos("SELECT 1 FROM movimientos GROUP BY persona_id, accion, referencia HAVING count(*) > 1")).length, 0, "puntos repetidos");
  assert.equal((await uno("SELECT count(*) n FROM movimientos WHERE evento_id=? AND accion='checkin'", ev)).n, GENTE);
  console.log(`estrés: todo correcto con ${motor}`);
} finally {
  await terminar();
}
