// npm run admin -- correo@ejemplo.com "Nombre"
// Crea o asciende la cuenta e imprime un enlace de un solo uso para elegir contraseña.
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
const { cerrar, ejecutar, una } = await import("../src/lib/db.ts");
const { crearAcceso, crearPersona, limpiarCorreo } = await import("../src/lib/cuentas.ts");
const [correo, nombre] = process.argv.slice(2);
if (!correo) { console.error('Uso: npm run admin -- correo@ejemplo.com "Nombre"'); process.exit(1); }
const id = (await una<{ id: number }>("SELECT id FROM personas WHERE correo = ?", limpiarCorreo(correo)))?.id ?? await crearPersona({ correo, nombre: nombre ?? "Administración", clave: null });
await ejecutar("UPDATE personas SET es_admin = 1, verificado = 1 WHERE id = ?", id);
console.log(`${process.env.URL_PUBLICA || `http://localhost:${process.env.PUERTO || 3000}`}/acceso/${await crearAcceso(id)}`);
await cerrar();
