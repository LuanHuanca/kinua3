// Carga datos inventados. Se borran desde Equipo > Comunidades.
import { existsSync } from "node:fs";
import sharp from "sharp";
if (existsSync(".env")) process.loadEnvFile(".env");
const { cerrar, ejecutar, insertar, una } = await import("../src/lib/db.ts");
const { escribirFoto } = await import("../src/lib/fotos.ts");
const { crearPersona } = await import("../src/lib/cuentas.ts");
const j = await import("../src/lib/juego.ts");
const { COLORES, GLIFOS, tema } = await import("../src/lib/tema.ts");
const { codigo, horaLocal, sumarMin } = await import("../src/lib/util.ts");
if (await una("SELECT 1 FROM comunidades WHERE ejemplo = 1")) { console.error("Ya hay datos de ejemplo."); process.exit(1); }

const ahora = horaLocal(), D = 1440;
const com = (n: string, t: string, c: string) => insertar("INSERT INTO comunidades (nombre,tipo,ciudad,ejemplo) VALUES (?,?,?,1)", n, t, c);
const ug = await com("User Group (ejemplo)", "user_group", "La Paz"), sbg = await com("Student Group (ejemplo)", "student_group", "Cochabamba");
const nombres = ["Valeria Quispe", "Mateo Rojas", "Lucía Mamani", "Diego Vargas", "Camila Flores", "Andrés Choque", "Sofía Gutiérrez", "Joaquín Paz", "Mariana Suárez", "Bruno Condori", "Daniela Ríos", "Tomás Arce", "Elena Vaca", "Iván Torrico"];
const oficios = ["Estudiante de Sistemas", "Desarrollo backend", "Datos", "DevOps", "Frontend", "Soporte cloud"];
const gente: number[] = [];
for (const [i, nombre] of nombres.entries()) {
  const id = await crearPersona({ correo: `ejemplo${i}@ejemplo.invalid`, nombre, clave: null, ranking: true, ejemplo: true });
  await ejecutar("UPDATE personas SET ocupacion = ?, publico = 1 WHERE id = ?", oficios[i % oficios.length]!, id);
  gente.push(id);
}
const equipo = await crearPersona({ correo: "equipo@ejemplo.invalid", nombre: "Equipo Ejemplo", clave: null, ejemplo: true });
for (const c of [ug, sbg]) await ejecutar("INSERT INTO membresias VALUES (?,?,'organizador')", equipo, c);

const dia = (d: number, h = "18:30") => `${sumarMin(ahora, d * D).slice(0, 10)}T${h}`;
const evento = (c: number, t: string, ini: string, color: string, desc: string) =>
  insertar("INSERT INTO eventos (comunidad_id,titulo,descripcion,lugar,inicio,fin,color,publicado) VALUES (?,?,?,?,?,?,?,1)", c, t, desc, "Lugar de ejemplo", ini, sumarMin(ini, 180), color);
const charla = (e: number, t: string, p: string, ini: string) =>
  insertar("INSERT INTO charlas (evento_id,titulo,ponente,inicio,fin,qr) VALUES (?,?,?,?,?,?)", e, t, p, ini, sumarMin(ini, 45), codigo(6));
const pasados: [number, string, number, string, string[]][] = [
  [ug, "Serverless desde cero", -96, "naranja", ["Tu primera Lambda", "Eventos sin servidores"]],
  [ug, "Noche de contenedores", -66, "azul", ["De Docker a Fargate", "Costos sin sustos"]],
  [sbg, "Primeros pasos en la nube", -40, "verde", ["¿Qué es la nube?", "Cuida tu cuenta gratuita"]],
  [ug, "Datos e IA en la práctica", -12, "morado", ["Agentes que sí funcionan", "Tu lago de datos"]],
];
const comentarios = ["Muy clara la demo.", "Me gustaría más tiempo para preguntas.", "Excelente ejemplo.", ""];
let ultimo = 0;
for (const [k, [c, t, d, color, charlas]] of pasados.entries()) {
  const ini = dia(d), e = (ultimo = await evento(c, t, ini, color, "Evento inventado para mostrar la web."));
  const ids: number[] = [];
  for (const [i, x] of charlas.entries()) ids.push(await charla(e, x, nombres[(k * 3 + i) % nombres.length]!, sumarMin(ini, 30 + i * 60)));
  for (const [i, p] of gente.entries()) {
    if ((i * 7 + k * 5) % 10 >= 7 - Math.floor(i / 5)) continue;
    await j.hacerCheckin(p, e, equipo, { forzar: true, papel: i === k * 3 ? "speaker" : i === k + 6 ? "voluntario" : "asistente" });
    for (const [n, ch] of ids.entries()) {
      if ((i + n) % 4 === 3) continue;
      await j.asistirCharla(p, (await una<{ qr: string }>("SELECT qr FROM charlas WHERE id = ?", ch))!.qr, sumarMin(ini, 35 + n * 60));
      if ((i + k) % 3) await j.evaluarCharla(p, ch, 3 + ((i + k + n) % 3), comentarios[(i + n) % 4]!);
    }
  }
  // Los puntos se fechan el día del evento, para que el reporte sea creíble.
  await ejecutar("UPDATE movimientos SET dia = ? WHERE evento_id = ?", ini.slice(0, 10), e);
}
const hoy = await evento(ug, "Meetup de fin de año", sumarMin(ahora, -30), "rosa", "Evento de ejemplo abierto ahora, para probar el check-in y las charlas.");
await charla(hoy, "Lo mejor del año en la nube", nombres[4]!, sumarMin(ahora, -10));
await charla(hoy, "Preguntas y pizza", "Toda la comunidad", sumarMin(ahora, 60));
await evento(sbg, "Taller: publica tu portafolio", dia(20, "15:00"), "verde", "Trae tu laptop. Evento de ejemplo.");

const reto = (c: number, ev: number | null, t: string, d: string, tipo: string, pts: number, momento: string, r = "") =>
  insertar("INSERT INTO retos (comunidad_id,evento_id,titulo,descripcion,tipo,respuesta,puntos,momento,abre,cierra) VALUES (?,?,?,?,?,?,?,?,?,?)", c, ev, t, d, tipo, r, pts, momento, dia(-13), dia(30));
const foto1 = await reto(ug, ultimo, "Conoce a alguien nuevo", "Tómate una foto con una persona que no conocías. Pídele permiso y cuéntanos algo que aprendiste de ella.", "foto", 20, "evento");
const foto2 = await reto(ug, null, "Tu espacio de trabajo", "Sube una foto del lugar donde aprendes sobre la nube.", "foto", 10, "fuera");
const enlace = await reto(ug, null, "Escribe lo que aprendiste", "Publica un artículo corto o un hilo con algo que aprendiste y pega el enlace.", "enlace", 20, "fuera");
await reto(sbg, null, "Repaso rápido", "¿Qué servicio de AWS guarda archivos como objetos dentro de buckets?", "pregunta", 5, "fuera", "Amazon S3");
await reto(ug, hoy, "Código escondido", "Encuentra el código en la última diapositiva. En este ejemplo es NUBE.", "codigo", 10, "evento", "NUBE");

async function dibujo(color: string, n: number) {
  const cs = COLORES, gs = Object.values(GLIFOS);
  const bloques = Array.from({ length: 20 }, (_, i) => ((i * 7 + n * 3) % 5 < 2 ? "" :
    `<g transform="translate(${(i % 5) * 200} ${Math.floor(i / 5) * 200})"><rect width="200" height="200" fill="${tema(i % 3 ? cs[(i + n) % 5]! : color)}"/><path transform="scale(4.1667)" d="${gs[(i * 5 + n) % 12]}"/></g>`)).join("");
  return escribirFoto(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="800"><rect width="1000" height="800" fill="#1f1f1f"/>${bloques}</svg>`)).webp().toBuffer());
}
const envios: [number, number, string, string | null][] = [
  [0, foto1, "Conocí a alguien que migra bases de datos. ¡Me explicó qué es una réplica!", "rosa"],
  [2, foto2, "Mi rincón: una laptop, café y muchas notas.", "verde"],
  [4, enlace, "Conté cómo bajé el costo de mi primera función.", null],
  [5, foto1, "Resultó que estudiamos en la misma universidad.", "naranja"],
  [7, foto2, "Aprendo en la biblioteca, después de clases.", "azul"],
  [1, foto2, "Todavía sin segundo monitor.", "morado"],
];
for (const [n, [i, r, texto, color]] of envios.entries()) {
  try {
    await j.enviarReto(gente[i]!, r, { texto, enlace: color ? undefined : "https://example.com/articulo", foto: color ? await dibujo(color, n) : undefined, compartir: true });
  } catch (e) { console.log(`omitido: ${(e as Error).message}`); continue; }
  const x = (await j.envioDe(gente[i]!, r))!.id;
  if (n === envios.length - 1) continue; // Uno queda por revisar.
  await j.revisar(x, equipo, true);
  for (const p of gente.slice(0, 3 + ((n * 3) % 6))) await ejecutar("INSERT INTO aplausos VALUES (?,?)", p, x);
}
for (const [c, n, costo, ex] of [[ug, "Sticker", 40, 60], [ug, "Taza", 250, 12], [ug, "Polera", 500, 8], [sbg, "Pin", 60, 30]] as const)
  await ejecutar("INSERT INTO articulos (comunidad_id,nombre,costo,existencias) VALUES (?,?,?,?)", c, n, costo, ex);
await cerrar();
console.log("Datos de ejemplo listos.");
