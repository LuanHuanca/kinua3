// Crear cuenta, recuperarla y entrar con Google, incluido lo que intentaría alguien con malas intenciones.
// Uso: npm run build && npm run cuentas
import assert from "node:assert/strict";
import { arrancar } from "./web.mjs";

const { B, Cliente, correo, uno, motor, terminar } = await arrancar();
const paso = (t) => console.log(`  ✓ ${t}`), nuevo = () => new Cliente();
const persona = (c) => uno("SELECT * FROM personas WHERE correo=?", c);
const pedir = (c, dir, ruta = "/registro") => c.hacer(ruta, "Enviarme el código", { correo: dir });
try {
  // Alta
  const ana = nuevo();
  assert.match((await pedir(ana, "sin-arroba")).msg, /Revisa el correo/);
  await pedir(ana, "Ana@cuentas.test");
  assert.match(correo.buzon.get("ana@cuentas.test").asunto, /^\d{6} es tu código · AWS User Group La Paz$/);
  { const m = correo.buzon.get("ana@cuentas.test"); for (const t of [m.texto, m.html]) { assert.ok(t.includes(correo.codigo("ana@cuentas.test"))); assert.match(t, /AWS User Group La Paz/); } assert.match(m.html, /marca\/correo\.png/); }
  assert.equal(await persona("ana@cuentas.test"), undefined, "sin código no hay cuenta");
  assert.ok(!(await ana.html("/codigo")).includes('name="clave"'));
  const bueno = correo.codigo("ana@cuentas.test"), malo = bueno === "000000" ? "111111" : "000000";
  assert.match((await ana.hacer("/codigo", "Confirmar", { codigo: malo })).msg, /no es el código/);
  assert.equal((await nuevo().ir("/codigo")).status, 307, "el código no sirve en otro navegador");
  assert.equal((await ana.hacer("/codigo", "Confirmar", { codigo: `${bueno.slice(0, 3)} ${bueno.slice(3)}` })).r.status, 200);
  assert.match((await ana.hacer("/codigo", "Crear cuenta", { nombre: "Ana", clave: "corta" })).msg, /8 caracteres/);
  assert.equal((await ana.hacer("/codigo", "Crear cuenta", { nombre: "Ana Uno", clave: "clave-larga-1" })).r.status, 303);
  assert.equal((await persona("ana@cuentas.test")).verificado, 1);
  await ana.html("/perfil");
  assert.equal((await ana.ir("/codigo")).status, 307, "el trámite se cierra al terminar");
  paso("alta: código por correo, código malo, otro navegador y contraseña corta");

  // Cinco intentos y se acabó, aunque el sexto sea el bueno
  const x = nuevo();
  await pedir(x, "x@cuentas.test");
  const f = await x.form("/codigo", "Confirmar"), cx = correo.codigo("x@cuentas.test");
  for (let i = 0; i < 5; i++) await x.mandar("/codigo", f, { codigo: cx === "000000" ? "111111" : "000000" });
  assert.match((await x.mandar("/codigo", f, { codigo: cx })).msg, /demasiados intentos/);
  for (let i = 0; i < 4; i++) await pedir(x, "x@cuentas.test");
  assert.match((await pedir(x, "x@cuentas.test")).msg, /Demasiados intentos/);
  // Saltarse la confirmación
  const y = nuevo(), z = nuevo();
  await pedir(y, "y@cuentas.test"); await pedir(z, "z@cuentas.test");
  await z.hacer("/codigo", "Confirmar", { codigo: correo.codigo("z@cuentas.test") });
  const crear = await z.form("/codigo", "Crear cuenta");
  assert.match((await y.mandar("/codigo", crear, { nombre: "Colada", clave: "clave-larga-1" })).t + "", /Pide otro código|Revisa tu correo/);
  assert.equal(await persona("y@cuentas.test"), undefined);
  paso("límites: 5 intentos por código, 5 códigos por hora y no se salta la confirmación");

  // Recuperar
  const r = nuevo(), existe = await pedir(r, "ana@cuentas.test", "/recuperar"), noExiste = await pedir(nuevo(), "nadie@cuentas.test", "/recuperar");
  assert.equal(existe.r.headers.get("location"), noExiste.r.headers.get("location"), "no se revela quién tiene cuenta");
  assert.match(correo.buzon.get("ana@cuentas.test").html, /Hola, Ana</, "saluda por su nombre");
  await r.hacer("/codigo", "Confirmar", { codigo: correo.codigo("ana@cuentas.test") });
  assert.equal((await r.hacer("/codigo", "Guardar y entrar", { clave: "clave-nueva-2" })).r.status, 303);
  await r.html("/perfil");
  assert.equal((await ana.ir("/perfil")).status, 307, "se cierran las otras sesiones");
  assert.match((await nuevo().hacer("/entrar", "Entrar", { correo: "ana@cuentas.test", clave: "clave-larga-1" })).msg, /no coinciden/);
  assert.equal((await nuevo().hacer("/entrar", "Entrar", { correo: "ana@cuentas.test", clave: "clave-nueva-2" })).r.status, 303);
  paso("recuperar: contraseña nueva, sesiones cerradas y sin revelar cuentas");

  // Si el correo no sale, se dice y no se avanza
  correo.estado.falla = true;
  assert.match((await pedir(nuevo(), "falla@cuentas.test")).msg, /No pudimos enviar/);
  correo.estado.falla = false;
  paso("si el correo no sale, se avisa");

  // Google
  const g = nuevo(), quien = { sub: "g1", email: "gabi@gmail.com", name: "Gabi Google" };
  const v = await g.conGoogle(quien, "/qr");
  assert.equal(new URL(v.headers.get("location"), B).pathname, "/qr");
  assert.match(await g.html("/perfil"), /Gabi/);
  assert.equal((await persona("gabi@gmail.com")).clave, null);
  await nuevo().conGoogle({ ...quien, email: "otra@gmail.com" });
  assert.equal((await uno("SELECT count(*) n FROM personas WHERE google='g1'")).n, 1, "la misma cuenta, aunque cambie el correo");
  assert.equal(new URL((await nuevo().conGoogle(quien, "https://malo.example")).headers.get("location"), B).host, new URL(B).host);
  assert.match((await nuevo().hacer("/entrar", "Entrar", { correo: "gabi@gmail.com", clave: "clave-larga-1" })).msg, /no coinciden/);
  paso("google: cuenta nueva, volver a entrar y destino seguro");

  // Lo que Google no confirma no entra
  for (const c of [{ email_verified: false }, { aud: "otra-web" }, { nonce: "x" }, { iss: "https://malo.example" }, { exp: 1 }]) {
    const c2 = nuevo(), m = await c2.conGoogle({ sub: "g9", email: "g9@gmail.com", name: "Nueve" }, "/", c);
    assert.match(m.headers.get("location"), /google=mal/); assert.equal((await c2.ir("/perfil")).status, 307);
  }
  assert.match((await nuevo().ir("/entrar/google/vuelta?code=c1&state=inventado")).headers.get("location"), /google=mal/);
  assert.equal(await persona("g9@gmail.com"), undefined);
  // Quien registró antes un correo ajeno pierde el acceso cuando llega su dueño
  const { cifrar, crearPersona } = await import("../src/lib/cuentas.ts");
  const id = await crearPersona({ correo: "duena@gmail.com", nombre: "Impostora", clave: await cifrar("clave-impostora") });
  const imp = await nuevo().hacer("/entrar", "Entrar", { correo: "duena@gmail.com", clave: "clave-impostora" });
  assert.match(imp.r.headers.get("location"), /^\/codigo|\/codigo/, "sin verificar no entra: se le pide el código");
  const d = nuevo(); await d.conGoogle({ sub: "g2", email: "duena@gmail.com", name: "Dueña" }); await d.html("/perfil");
  const D = await persona("duena@gmail.com");
  assert.ok(D.id === id && D.clave === null && D.verificado === 1);
  // Una cuenta verificada conserva su contraseña; un dominio que Google no administra no se enlaza solo
  await nuevo().registrar({ nombre: "Vera", correo: "vera@gmail.com" });
  await nuevo().conGoogle({ sub: "g3", email: "vera@gmail.com", name: "Vera" });
  assert.ok((await persona("vera@gmail.com")).clave && (await persona("vera@gmail.com")).google === "g3");
  assert.match((await nuevo().conGoogle({ sub: "g4", email: "ana@cuentas.test", name: "Ana" })).headers.get("location"), /google=existe/);
  paso("google: datos alterados, vuelta inventada, correo ajeno y cuentas que ya existían");
  console.log(`cuentas: todo correcto con ${motor}`);
} finally {
  await terminar();
}
