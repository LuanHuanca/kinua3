import sharp from "sharp";
import { crearPersona } from "./cuentas.ts";
import { ejecutar, insertar, tx, una } from "./db.ts";
import { pintar, type NombreDibujo } from "./dibujos.ts";
import { escribirFoto } from "./fotos.ts";
import * as j from "./juego.ts";
import { COLORES, GLIFOS, tema } from "./tema.ts";
import { Aviso, codigo, horaLocal, sumarMin } from "./util.ts";

/* Datos inventados para ver la web llena. Todo cuelga de comunidades y personas con ejemplo = 1, y se borra desde Equipo > Comunidades. */

/** Una ilustración en lugar de una foto: el dibujo en grande y glifos en escalera. */
async function escena(d: NombreDibujo, fondo: string, otro: string) {
  const f = tema(fondo), gs = Object.values(GLIFOS), n = d.length;
  const bloque = (x: number, y: number, i: number) => `<g transform="translate(${x} ${y})"><rect width="150" height="150" fill="${i % 2 ? tema(otro) : tema(COLORES[(n + i) % 5]!)}"/><path transform="scale(3.125)" d="${gs[(n + i * 5) % 12]}"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><rect width="1200" height="900" fill="${f}"/><g transform="translate(150 135) scale(13.5)">${pintar(d, "#000", f, "#fff")}</g>${bloque(1050, 0, 0)}${bloque(900, 150, 1)}${bloque(1050, 300, 2)}${bloque(0, 750, 3)}</svg>`;
  return escribirFoto(await sharp(Buffer.from(svg)).webp({ quality: 82 }).toBuffer());
}

/** Todo o nada: si algo falla, no queda a medias. */
export const cargarEjemplos = () => tx(async () => {
  if (await una("SELECT 1 FROM comunidades WHERE ejemplo = 1")) throw new Aviso("Ya hay datos de ejemplo.");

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

  const foto3 = await reto(ug, null, "La nube desde tu ventana", "Muestra una vista de tu ciudad y cuéntanos qué te gustaría construir para ella.", "foto", 10, "fuera");
  const envios: [number, number, string, [NombreDibujo, string, string] | null][] = [
    [2, foto2, "Mi rincón: una laptop, café y muchas notas.", ["api", "verde", "morado"]],
    [4, enlace, "Conté cómo bajé el costo de mi primera función.", null],
    [5, foto1, "Resultó que estudiamos en la misma universidad.", ["sombrero", "naranja", "azul"]],
    [7, foto2, "Aprendo en la biblioteca, después de clases.", ["llama", "azul", "naranja"]],
    [3, foto3, "Subiendo a El Alto. Quisiera un mapa en vivo de las filas del teleférico.", ["teleferico", "morado", "verde"]],
    [6, foto3, "El Illimani despejado. Haría una alerta de calidad del aire.", ["illimani", "rosa", "azul"]],
    [9, foto1, "Dos personas nuevas y una salteña compartida.", ["saltena", "naranja", "rosa"]],
    [8, enlace, "Mis apuntes del taller de contenedores, paso a paso.", null],
    [10, foto3, "Me encantaría saber a qué hora pasa mi micro.", ["bus", "verde", "naranja"]],
    [11, foto2, "Estudio con marraqueta y té. Funciona mejor.", ["marraqueta", "azul", "verde"]],
    [0, foto1, "Conocí a alguien que migra bases de datos. ¡Me explicó qué es una réplica!", ["zampona", "verde", "rosa"]],
    [12, foto3, "Domingo de música en la plaza.", ["charango", "rosa", "morado"]],
    [1, foto2, "Todavía sin segundo monitor.", ["chakana", "morado", "naranja"]],
  ];
  for (const [n, [i, r, texto, d]] of envios.entries()) {
    try {
      await j.revisarEnvioPosible(gente[i]!, (await j.reto(r))!);
      await j.enviarReto(gente[i]!, r, { texto, enlace: d ? undefined : "https://example.com/articulo", foto: d ? await escena(...d) : undefined, compartir: true });
    } catch (e) { if (e instanceof Aviso) continue; throw e; } // No asistió a ese evento.
    if (n === envios.length - 1) continue; // Uno queda por revisar.
    const x = (await j.envioDe(gente[i]!, r))!.id;
    await j.revisar(x, equipo, true);
    for (const p of gente.slice(0, 3 + ((n * 3) % 9))) await ejecutar("INSERT INTO aplausos VALUES (?,?)", p, x);
  }
  for (const [c, n, costo, ex] of [[ug, "Sticker", 40, 60], [ug, "Taza", 250, 12], [ug, "Polera", 500, 8], [sbg, "Pin", 60, 30]] as const)
    await ejecutar("INSERT INTO articulos (comunidad_id,nombre,costo,existencias) VALUES (?,?,?,?)", c, n, costo, ex);
});
