// Crea (o renueva) cuentas de prueba y deja un evento abierto 7 días. Se borran con los datos de ejemplo.
import { randomInt } from "node:crypto";
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
const { cerrar, ejecutar, insertar, una } = await import("../src/lib/db.ts");
const { cifrar, crearPersona } = await import("../src/lib/cuentas.ts");
const { codigo, horaLocal, sumarMin } = await import("../src/lib/util.ts");
const c = await una<{ id: number }>("SELECT id FROM comunidades WHERE ejemplo = 1 ORDER BY id");
if (!c) { console.error("Primero: npm run demo"); process.exit(1); }
const ahora = horaLocal(), fin = sumarMin(ahora, 7 * 1440), inicio = sumarMin(ahora, -30);
let e = await una<{ id: number }>("SELECT id FROM eventos WHERE titulo = 'Evento de prueba' AND comunidad_id = ?", c.id);
if (e) await ejecutar("UPDATE eventos SET inicio = ?, fin = ?, publicado = 1 WHERE id = ?", inicio, fin, e.id);
else {
  e = { id: await insertar("INSERT INTO eventos (comunidad_id,titulo,descripcion,lugar,inicio,fin,color,publicado) VALUES (?,'Evento de prueba','Abierto 7 días para probar el check-in, las charlas y los retos.','Lugar de ejemplo',?,?,'morado',1)", c.id, inicio, fin) };
  await ejecutar("INSERT INTO retos (comunidad_id,evento_id,titulo,descripcion,tipo,puntos,momento,abre,cierra) VALUES (?,?,'Foto del evento','Sube una foto de cómo vives el evento.','foto',20,'evento',?,?)", c.id, e.id, inicio, fin);
}
await ejecutar("UPDATE retos SET cierra = ? WHERE evento_id = ?", fin, e.id);
if (!(await ejecutar("UPDATE charlas SET inicio = ?, fin = ? WHERE evento_id = ?", inicio, fin, e.id)).cambios)
  await ejecutar("INSERT INTO charlas (evento_id,titulo,ponente,inicio,fin,qr) VALUES (?,'Charla de prueba','Persona de ejemplo',?,?,?)", e.id, inicio, fin, codigo(6));
for (const [correo, nombre, rol] of [["asistente", "Alex Asistente", ""], ["voluntario", "Vale Voluntario", "voluntario"], ["organizador", "Oli Organizador", "organizador"]] as const) {
  const clave = `llama-${randomInt(100000, 999999)}`, dir = `${correo}@prueba.invalid`;
  const id = (await una<{ id: number }>("SELECT id FROM personas WHERE correo = ?", dir))?.id ?? await crearPersona({ correo: dir, nombre, clave: null, ranking: true, ejemplo: true });
  await ejecutar("UPDATE personas SET clave = ? WHERE id = ?", await cifrar(clave), id);
  if (rol) await ejecutar("INSERT INTO membresias VALUES (?,?,?) ON CONFLICT (persona_id, comunidad_id) DO UPDATE SET rol = excluded.rol", id, c.id, rol);
  console.log(`${dir}  ${clave}`);
}
console.log("Código de la charla:", (await una<{ qr: string }>("SELECT qr FROM charlas WHERE evento_id = ?", e.id))!.qr);
await cerrar();
