"use server";
import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as c from "./cuentas.ts";
import * as j from "./juego.ts";
import { enviarCorreo, hayCorreo } from "./correo.ts";
import { ejecutar, enNube, insertar, todas, tx, una } from "./db.ts";
import { borrarFoto, guardarFoto } from "./fotos.ts";
import { exigirSesion, guardarTramite, iniciarSesion, ip, origen, ponerVista, rutaInterna, terminarSesion, tramite } from "./sesion.ts";
import { cargarEjemplos } from "./ejemplos.ts";
import { DEPARTAMENTOS, GRUPO } from "./grupo.ts";
import { COLORES, esIcono } from "./tema.ts";
import { Aviso, ahoraISO, codigo, MAX_ENTERO, sumarMin } from "./util.ts";

export type Estado = { ok?: string; error?: string; enlace?: string; ganador?: { nombre: string; premio: string } } | null;
const txt = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const num = (f: FormData, k: string) => { const n = Number(f.get(k)); return Number.isInteger(n) && Math.abs(n) <= MAX_ENTERO ? n : 0; };
const obligatorio = (f: FormData, k: string, nombre: string, max = 200) => {
  const v = txt(f, k, max);
  if (!v) throw new Aviso(`Falta: ${nombre}.`);
  return v;
};
/** Un departamento de la lista, o el que ya estaba guardado. */
const lugar = (f: FormData, previo = "") => {
  const v = txt(f, "ciudad", 60);
  if (v && v !== previo && !(DEPARTAMENTOS as readonly string[]).includes(v)) throw new Aviso("Elige un departamento de la lista.");
  return v;
};
const fechas = (f: FormData, a: string, b: string) => {
  const x = txt(f, a), y = txt(f, b), ok = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;
  if (!ok.test(x) || !ok.test(y)) throw new Aviso("Completa las fechas y horas.");
  if ([x, y].some((v) => Number.isNaN(Date.parse(`${v}Z`)))) throw new Aviso("Esa fecha no existe.");
  if (y <= x) throw new Aviso("El final tiene que ser después del inicio.");
  return [x, y] as const;
};

async function hacer(fn: () => Promise<string | Exclude<Estado, null>>, refrescar = true): Promise<Estado> {
  try {
    const r = await fn();
    if (refrescar) refresh();
    return typeof r === "string" ? { ok: r } : r;
  } catch (e) {
    if (e instanceof Aviso) return { error: e.message };
    throw e;
  }
}
const logro = (r: j.Resultado, t: string) =>
  `${t}${r.puntos ? ` +${r.puntos} puntos.` : ""}${r.badges.length ? ` Badge nuevo: ${r.badges.join(", ")}.` : ""}`;

/* ── Cuenta ── */

const conVolver = (ruta: string, f: FormData) => `${ruta}?volver=${encodeURIComponent(rutaInterna(f.get("volver")))}`;
async function mandarCodigo(correo: string) {
  const k = await c.crearCodigo(correo), quien = await una<{ nombre: string }>("SELECT nombre FROM personas WHERE correo = ?", k.correo);
  const nombre = quien?.nombre.split(" ")[0];
  await enviarCorreo(k.correo, {
    asunto: `${k.codigo} es tu código · ${GRUPO.nombre}`, codigo: k.codigo, saludo: nombre ? `Hola, ${nombre}` : "¡Qué bueno que te sumes!",
    parrafos: [nombre ? "Con este código entras a tu cuenta y eliges una contraseña nueva:" : `Con este código creas tu cuenta en Kinua, la web de ${GRUPO.nombre}:`, "Vale 15 minutos. Escríbelo en la página donde lo pediste y no se lo des a nadie: el equipo nunca te lo va a pedir."],
    nota: "Si no fuiste tú, ignora este correo. Nadie puede entrar sin el código.",
  }, await origen());
  await guardarTramite(k.token);
}
/** Crear cuenta y recuperar contraseña empiezan igual: así no se revela qué correos tienen cuenta. */
export async function pedirCodigo(_: Estado, f: FormData): Promise<Estado> {
  // Una wifi entera comparte dirección: el tope deja registrarse a toda la sala.
  const r = await hacer(async () => { await c.limitar(`codigo-ip:${await ip()}`, 500, 60); await mandarCodigo(txt(f, "correo")); return ""; });
  if (r?.error) return r;
  redirect(conVolver("/codigo", f));
}
export async function confirmarCodigo(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => { await c.confirmarCodigo(await tramite(), txt(f, "codigo", 20)); return "Correo confirmado."; });
}
export async function completarCuenta(_: Estado, f: FormData): Promise<Estado> {
  const r = await hacer(async () => {
    await iniciarSesion(await c.completarTramite(await tramite(), txt(f, "nombre"), String(f.get("clave") ?? "")));
    await guardarTramite(null);
    return "";
  });
  if (r?.error) return r;
  redirect(rutaInterna(f.get("volver")));
}
export async function entrar(_: Estado, f: FormData): Promise<Estado> {
  let destino = rutaInterna(f.get("volver"));
  const r = await hacer(async () => {
    await c.limitar(`entrar-ip:${await ip()}`, 1000, 15);
    const p = await c.comprobarClave(txt(f, "correo"), String(f.get("clave") ?? ""));
    if (!p.verificado && (hayCorreo() || enNube())) {
      await mandarCodigo(p.correo);
      destino = conVolver("/codigo", f);
    } else await iniciarSesion(p.id);
    return "";
  });
  if (r?.error) return r;
  redirect(destino);
}
export async function salir() {
  await terminarSesion();
  redirect("/");
}
export async function cambiarVista(f: FormData) {
  const usuario = f.get("vista") === "usuario";
  await ponerVista(usuario);
  redirect(usuario ? "/" : "/equipo");
}
export async function elegirClave(_: Estado, f: FormData): Promise<Estado> {
  const r = await hacer(async () => {
    await iniciarSesion(await c.usarAcceso(txt(f, "token"), String(f.get("clave") ?? "")));
    return "";
  });
  if (r?.error) return r;
  redirect("/");
}

const REDES = ["builder", "linkedin", "github", "web"];
export async function guardarPerfil(_: Estado, f: FormData): Promise<Estado> {
  const p = await exigirSesion();
  return hacer(async () => {
    const nombre = c.limpiarNombre(txt(f, "nombre"));
    const enlaces: Record<string, string> = {};
    for (const k of REDES) {
      const v = txt(f, k, 500);
      if (!v) continue;
      const u = j.urlSegura(v);
      if (!u) throw new Aviso("Los enlaces tienen que empezar con https://");
      enlaces[k] = u;
    }
    const nacimiento = txt(f, "nacimiento", 10) || null;
    if (nacimiento && (!/^\d{4}-\d\d-\d\d$/.test(nacimiento) || nacimiento < "1900-01-01" || nacimiento >= j.hoy())) throw new Aviso("Revisa tu fecha de nacimiento.");
    const ciudad = lugar(f, p.ciudad), archivo = f.get("foto");
    const nueva = archivo instanceof File && archivo.size ? (await guardarFoto(archivo, 400, true)).foto : null;
    await ejecutar("UPDATE personas SET nombre=?, ocupacion=?, ciudad=?, nacimiento=?, enlaces=?, publico=?, en_ranking=?, alias=?, foto=coalesce(?,foto) WHERE id=?",
      nombre, txt(f, "ocupacion", 80), ciudad, nacimiento, JSON.stringify(enlaces), f.get("publico") ? 1 : 0, f.get("ranking") ? 1 : 0, txt(f, "alias", 40), nueva, p.id);
    if (nueva) await borrarFoto(p.foto);
    return logro({ nuevo: true, puntos: 0, badges: await tx(() => j.evaluarBadges(p.id)) }, "Perfil guardado.");
  });
}
export async function borrarCuenta(_: Estado, f: FormData): Promise<Estado> {
  const p = await exigirSesion();
  const r = await hacer(async () => {
    if (txt(f, "confirmar").toUpperCase() !== "BORRAR") throw new Aviso("Escribe BORRAR para confirmar.");
    const fotos = await tx(async () => {
      if (p.es_admin && (await una<{ n: number }>("SELECT count(*) n FROM personas WHERE es_admin = 1"))!.n === 1)
        throw new Aviso("Eres la única cuenta administradora. Nombra a otra persona antes.");
      const suyas = await todas<{ foto: string }>("SELECT foto FROM envios WHERE persona_id = ? AND foto IS NOT NULL", p.id);
      await ejecutar("DELETE FROM personas WHERE id = ?", p.id);
      return suyas;
    });
    for (const x of [...fotos, p]) await borrarFoto(x.foto);
    await terminarSesion();
    return "";
  });
  if (r?.error) return r;
  redirect("/");
}

/* ── Asistente ── */

export async function marcarCharla(_: Estado, f: FormData): Promise<Estado> {
  const p = await exigirSesion();
  return hacer(async () => {
    const r = await j.asistirCharla(p.id, txt(f, "codigo", 20));
    return r.nuevo ? logro(r, `Listo: ${r.charla.titulo}.`) : "Ya habías marcado esta charla.";
  });
}
export async function evaluar(_: Estado, f: FormData): Promise<Estado> {
  const p = await exigirSesion();
  return hacer(async () => logro(await j.evaluarCharla(p.id, num(f, "charla"), num(f, "nota"), txt(f, "comentario", 500)), "Gracias por tu opinión."));
}
export async function enviar(_: Estado, f: FormData): Promise<Estado> {
  const p = await exigirSesion();
  return hacer(async () => {
    const r = await j.reto(num(f, "reto"));
    if (!r) throw new Aviso("Ese reto no existe.");
    const previo = await j.revisarEnvioPosible(p.id, r);
    let foto: { foto: string; hash: string } | undefined;
    if (r.tipo === "foto") {
      await c.limitar(`foto:${p.id}`, 20, 60);
      foto = await guardarFoto(f.get("foto"), 1200);
    }
    let x: Awaited<ReturnType<typeof j.enviarReto>>;
    try {
      x = await j.enviarReto(p.id, r.id, { texto: txt(f, "texto", 1000), enlace: txt(f, "enlace", 500), ...foto, compartir: f.get("compartir") === "si" });
    } catch (e) {
      await borrarFoto(foto?.foto);
      throw e;
    }
    await borrarFoto(previo?.foto);
    if (x.estado !== "aprobado") return "Enviado. El equipo lo revisará y ahí sumas los puntos.";
    return logro(x, x.puntos ? "¡Correcto!" : "¡Correcto! Ya llegaste al límite de puntos de los retos, pero cuenta como completado.");
  });
}
export async function dejarDeCompartir(_: Estado, f: FormData): Promise<Estado> {
  const p = await exigirSesion();
  return hacer(async () => {
    await ejecutar("UPDATE envios SET compartir = 0 WHERE id = ? AND persona_id = ?", num(f, "envio"), p.id);
    return "Ya no aparece en el muro. Conservas tus puntos.";
  });
}
export async function aplaudir(f: FormData) {
  const p = await exigirSesion("/muro");
  const id = num(f, "envio");
  await tx(async () => {
    if ((await ejecutar("DELETE FROM aplausos WHERE persona_id = ? AND envio_id = ?", p.id, id)).cambios) return;
    await ejecutar("INSERT INTO aplausos SELECT CAST(? AS INTEGER), id FROM envios WHERE id = ? AND estado = 'aprobado' AND compartir = 1", p.id, id);
  });
  refresh();
}

/* ── Equipo ── */

async function equipo(comunidad: number | undefined, nivel: c.Nivel) {
  const p = await exigirSesion("/equipo");
  if (!comunidad) throw new Aviso("No encontramos eso. Vuelve a cargar la página.");
  await c.exigir(p, comunidad, nivel);
  return p;
}
const comunidadDe = async (tabla: "eventos" | "retos" | "articulos", id: number) =>
  (await una<{ c: number }>(`SELECT comunidad_id c FROM ${tabla} WHERE id = ? AND borrado_en IS NULL`, id))?.c;

export async function guardarEvento(_: Estado, f: FormData): Promise<Estado> {
  let destino = "";
  const r = await hacer(async () => {
    const id = num(f, "id");
    const comunidad = id ? await comunidadDe("eventos", id) : num(f, "comunidad");
    const p = await equipo(comunidad, "organizar");
    const [inicio, fin] = fechas(f, "inicio", "fin");
    const color = txt(f, "color");
    const enlace = txt(f, "enlace", 500);
    if (enlace && !j.urlSegura(enlace)) throw new Aviso("El enlace tiene que empezar con https://");
    const v = [obligatorio(f, "titulo", "título", 120), txt(f, "descripcion", 2000), txt(f, "lugar"), j.urlSegura(enlace), inicio, fin,
      (COLORES as string[]).includes(color) ? color : "naranja", f.get("publicado") ? 1 : 0] as const;
    if (id) await tx(async () => {
      // Si el evento cambia de día, su agenda se va con él.
      const antes = (await una<{ inicio: string }>("SELECT inicio FROM eventos WHERE id = ?", id))!.inicio;
      const min = (Date.parse(inicio.slice(0, 10)) - Date.parse(antes.slice(0, 10))) / 60_000;
      if (min) for (const ch of await todas<j.Charla>("SELECT * FROM charlas WHERE evento_id = ?", id))
        await ejecutar("UPDATE charlas SET inicio=?, fin=? WHERE id=?", sumarMin(ch.inicio, min), sumarMin(ch.fin, min), ch.id);
      await ejecutar("UPDATE eventos SET titulo=?,descripcion=?,lugar=?,enlace=?,inicio=?,fin=?,color=?,publicado=? WHERE id=?", ...v, id);
    });
    else destino = `/equipo/eventos/${await insertar("INSERT INTO eventos (titulo,descripcion,lugar,enlace,inicio,fin,color,publicado,comunidad_id) VALUES (?,?,?,?,?,?,?,?,?)", ...v, comunidad!)}`;
    await c.anotar(p.id, "evento", `${id || "nuevo"}: ${v[0]}`);
    return "Evento guardado.";
  });
  if (destino) redirect(destino);
  return r;
}
export async function guardarCharla(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const e = await j.evento(num(f, "evento"));
    await equipo(e?.borrado ? undefined : e?.comunidad_id, "organizar");
    // Un evento puede pasar de medianoche: cada hora cae en el día que le toca.
    const dias = [e!.inicio.slice(0, 10), e!.fin.slice(0, 10)], horas = [txt(f, "inicio", 5), txt(f, "fin", 5)];
    const en = (h: string, desde: string) => dias.map((d) => `${d}T${h}`).find((x) => x >= desde && x <= e!.fin) ?? `${dias[0]}T${h}`;
    const ini = en(horas[0]!, e!.inicio), fin = en(horas[1]!, ini);
    if (horas.some((h) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(h)) || fin <= ini) throw new Aviso("Revisa las horas de la charla.");
    const titulo = obligatorio(f, "titulo", "título", 150), id = num(f, "id");
    if (id) await ejecutar("UPDATE charlas SET titulo=?,ponente=?,inicio=?,fin=? WHERE id=? AND evento_id=?", titulo, txt(f, "ponente", 120), ini, fin, id, e!.id);
    else await ejecutar("INSERT INTO charlas (evento_id,titulo,ponente,inicio,fin,qr) VALUES (?,?,?,?,?,?)", e!.id, titulo, txt(f, "ponente", 120), ini, fin, codigo(6));
    return "Charla guardada.";
  });
}
/** Los números de cuenta van seguidos y se adivinan; el código del QR, no. */
const porQr = async (f: FormData) => {
  const x = await una<{ id: number }>("SELECT id FROM personas WHERE qr = ?", txt(f, "qr", 20));
  if (!x) throw new Aviso("Esa persona no existe.");
  return x.id;
};
/** Quien administra puede con cualquiera; el resto del equipo, solo con quien ya pasó por su comunidad. */
const exigirConocida = async (p: c.Persona, persona: number, comunidad: number) => {
  if (!p.es_admin && !await j.conocida(persona, comunidad)) throw new Aviso("Esa persona todavía no pasó por esta comunidad.");
};
export async function checkin(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const ev = num(f, "evento"), manual = !!f.get("manual");
    const p = await equipo(await comunidadDe("eventos", ev), manual ? "organizar" : "atender");
    const persona = await porQr(f);
    if (persona === p.id && !manual) throw new Aviso("Otra persona del equipo tiene que hacer tu check-in.");
    const r = await j.hacerCheckin(persona, ev, p.id, { forzar: manual });
    if (manual && r.nuevo) await c.anotar(p.id, "checkin manual", `persona ${persona}, evento ${ev}`);
    return r.nuevo ? logro(r, "Check-in listo.") : "Ya había hecho check-in.";
  });
}
export async function papel(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const ev = num(f, "evento"), v = txt(f, "papel");
    const p = await equipo(await comunidadDe("eventos", ev), "organizar");
    if (v !== "asistente" && v !== "voluntario" && v !== "speaker") throw new Aviso("Elige un papel.");
    await j.cambiarPapel(num(f, "persona"), ev, v, p.id);
    await c.anotar(p.id, "papel", `persona ${num(f, "persona")}, evento ${ev}: ${v}`);
    return "Papel guardado.";
  });
}
/** Sin refrescar: la lista de resultados contaría quién ganó antes que la animación. */
export async function sortear(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const ev = num(f, "evento");
    const p = await equipo(await comunidadDe("eventos", ev), "organizar");
    return { ganador: await j.sortear(ev, obligatorio(f, "premio", "premio", 80), num(f, "visto"), p.id) };
  }, false);
}
export async function marcarAusente(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const s = await una<{ id: number; evento_id: number }>("SELECT id, evento_id FROM sorteos WHERE id = ?", num(f, "sorteo"));
    const p = await equipo(s && await comunidadDe("eventos", s.evento_id), "organizar");
    await ejecutar("UPDATE sorteos SET ausente = 1 WHERE id = ?", s!.id);
    await c.anotar(p.id, "sorteo", `${s!.id}: no estaba`);
    return "Anotado. Ya puedes volver a sortear.";
  });
}
export async function guardarReto(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const id = num(f, "id");
    const comunidad = id ? await comunidadDe("retos", id) : num(f, "comunidad");
    await equipo(comunidad, "organizar");
    const [abre, cierra] = fechas(f, "abre", "cierra");
    const tipo = txt(f, "tipo"), momento = txt(f, "momento") === "evento" ? "evento" : "fuera";
    if (!["foto", "enlace", "codigo", "pregunta"].includes(tipo)) throw new Aviso("Elige el tipo de reto.");
    const ev = num(f, "evento") || null;
    if (ev && await comunidadDe("eventos", ev) !== comunidad) throw new Aviso("Ese evento es de otra comunidad.");
    if (momento === "evento" && !ev) throw new Aviso("Elige a qué evento pertenece.");
    const respuesta = tipo === "codigo" || tipo === "pregunta" ? obligatorio(f, "respuesta", "respuesta correcta") : "";
    const puntos = num(f, "puntos"), max = momento === "evento" ? 30 : 20;
    if (puntos < 1 || puntos > max) throw new Aviso(`Los puntos van de 1 a ${max} para este tipo de reto.`);
    const v = [obligatorio(f, "titulo", "título", 120), obligatorio(f, "descripcion", "instrucciones", 1500), tipo, respuesta, puntos, momento, abre, cierra, ev] as const;
    if (id) await ejecutar("UPDATE retos SET titulo=?,descripcion=?,tipo=?,respuesta=?,puntos=?,momento=?,abre=?,cierra=?,evento_id=? WHERE id=?", ...v, id);
    else await ejecutar("INSERT INTO retos (titulo,descripcion,tipo,respuesta,puntos,momento,abre,cierra,evento_id,comunidad_id) VALUES (?,?,?,?,?,?,?,?,?,?)", ...v, comunidad!);
    return id ? "Reto guardado." : "Reto creado.";
  });
}
export async function decidir(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const id = num(f, "envio");
    const p = await equipo((await una<{ c: number }>("SELECT r.comunidad_id c FROM envios x JOIN retos r ON r.id = x.reto_id WHERE x.id = ?", id))?.c, "organizar");
    const r = await j.revisar(id, p.id, txt(f, "decision") === "aprobar", txt(f, "motivo", 300));
    return txt(f, "decision") === "aprobar" ? logro(r, "Aprobado.") : "Rechazado, con tu motivo.";
  });
}
export async function ocultar(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const id = num(f, "envio");
    const p = await equipo((await una<{ c: number }>("SELECT r.comunidad_id c FROM envios x JOIN retos r ON r.id = x.reto_id WHERE x.id = ?", id))?.c, "organizar");
    await ejecutar("UPDATE envios SET compartir = 0 WHERE id = ?", id);
    await c.anotar(p.id, "ocultar del muro", `envío ${id}`);
    return "Quitado del muro.";
  });
}
export async function guardarArticulo(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const id = num(f, "id");
    const comunidad = id ? await comunidadDe("articulos", id) : num(f, "comunidad");
    const p = await equipo(comunidad, "organizar");
    const costo = num(f, "costo"), n = num(f, "existencias");
    if (costo < 1 || costo > 100000 || n < 0 || n > 100000) throw new Aviso("Revisa el costo y la cantidad.");
    const nombre = obligatorio(f, "nombre", "nombre", 80);
    const archivo = f.get("foto"), nueva = archivo instanceof File && archivo.size ? (await guardarFoto(archivo, 800, true)).foto : null;
    const previa = id ? (await una<{ foto: string | null }>("SELECT foto FROM articulos WHERE id = ?", id))?.foto : null;
    try {
      if (id) await ejecutar("UPDATE articulos SET nombre=?,costo=?,existencias=?,foto=coalesce(?,foto) WHERE id=?", nombre, costo, n, nueva, id);
      else await ejecutar("INSERT INTO articulos (comunidad_id,nombre,costo,existencias,foto) VALUES (?,?,?,?,?)", comunidad!, nombre, costo, n, nueva);
    } catch (e) {
      await borrarFoto(nueva);
      throw e;
    }
    if (nueva) await borrarFoto(previa);
    await c.anotar(p.id, "articulo", `${nombre}: ${costo} puntos, ${n} unidades`);
    return "Artículo guardado.";
  });
}
export async function entregar(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const id = num(f, "articulo");
    const p = await equipo(await comunidadDe("articulos", id), "atender");
    const r = await j.canjear(await porQr(f), id, p.id);
    return `Entrega registrada: ${r.articulo}. Le quedan ${r.queda} puntos.`;
  });
}
export async function crearBadge(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const comunidad = num(f, "comunidad");
    await equipo(comunidad, "organizar");
    const icono = txt(f, "icono"), color = txt(f, "color");
    if (!esIcono(icono) || !(COLORES as string[]).includes(color)) throw new Aviso("Elige dibujo y color.");
    await ejecutar("INSERT INTO badges (clave,nombre,descripcion,icono,color,comunidad_id,hasta) VALUES (?,?,?,?,?,?,?)",
      `c${comunidad}-${codigo(8)}`, obligatorio(f, "nombre", "nombre", 30), obligatorio(f, "descripcion", "descripción", 120), icono, color, comunidad, plazo(f));
    return "Badge creado.";
  });
}
const plazo = (f: FormData) => {
  const v = txt(f, "hasta", 10);
  if (v && !/^\d{4}-\d\d-\d\d$/.test(v)) throw new Aviso("Revisa la fecha límite.");
  return v || null;
};
export async function guardarBadge(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const b = await deTipo("badge", num(f, "id"));
    const p = await responsable("badge", b);
    const nombre = obligatorio(f, "nombre", "nombre", 30);
    await ejecutar("UPDATE badges SET nombre=?, descripcion=?, hasta=? WHERE id=?", nombre, obligatorio(f, "descripcion", "descripción", 120), plazo(f), b!.id);
    await c.anotar(p.id, "badge editado", nombre);
    return "Badge guardado.";
  });
}
export async function otorgarBadge(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const b = await una<{ id: number; c: number | null }>("SELECT id, comunidad_id c FROM badges WHERE id = ?", num(f, "badge"));
    const p = await equipo(b?.c ?? undefined, "organizar");
    await exigirConocida(p, num(f, "persona"), b!.c!);
    await j.darBadge(num(f, "persona"), b!.id, p.id);
    return "Badge entregado.";
  });
}
export async function ajustar(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const comunidad = num(f, "comunidad"), persona = num(f, "persona"), puntos = num(f, "puntos");
    const p = await equipo(comunidad, "organizar");
    if (persona === p.id) throw new Aviso("No puedes ajustar tus propios puntos.");
    await exigirConocida(p, persona, comunidad);
    if (!puntos || Math.abs(puntos) > 200) throw new Aviso("El ajuste va de -200 a 200 puntos.");
    const motivo = obligatorio(f, "motivo", "motivo", 120);
    const { zona } = (await una<{ zona: string }>("SELECT zona FROM comunidades WHERE id = ?", comunidad))!;
    await tx(async () => {
      if (await j.saldoEn(persona, comunidad) + puntos < 0) throw new Aviso("No puede quedar con saldo negativo.");
      await j.premiar({ persona, comunidad, accion: "ajuste", referencia: codigo(12), puntos, motivo: `Ajuste: ${motivo}`, por: p.id, zona });
    });
    await c.anotar(p.id, "ajuste", `persona ${persona}: ${puntos} (${motivo})`);
    return "Puntos ajustados.";
  });
}

/* ── Papelera: nada se elimina de verdad, solo deja de verse ── */

const TIPOS = {
  comunidad: ["comunidades", "x.id", "x.nombre"], evento: ["eventos", "x.comunidad_id", "x.titulo"], reto: ["retos", "x.comunidad_id", "x.titulo"],
  charla: ["charlas", "(SELECT comunidad_id FROM eventos WHERE id = x.evento_id)", "x.titulo"],
  articulo: ["articulos", "x.comunidad_id", "x.nombre"], badge: ["badges", "x.comunidad_id", "x.nombre"],
} as const;
export type Tipo = keyof typeof TIPOS;
type Cosa = { id: number; c: number | null; nombre: string };
const deTipo = (tipo: Tipo, id: number) => {
  const [tabla, comunidad, nombre] = TIPOS[tipo];
  return una<Cosa>(`SELECT x.id, ${comunidad} c, ${nombre} nombre FROM ${tabla} x WHERE x.id = ?`, id);
};
/** Las comunidades y los badges automáticos son cosa de administración; lo demás, de quien organiza. */
async function responsable(tipo: Tipo, x: Cosa | undefined) {
  if (!x) throw new Aviso("No encontramos eso. Vuelve a cargar la página.");
  return tipo === "comunidad" || x.c === null ? admin() : equipo(x.c, "organizar");
}
async function mover(f: FormData, fecha: string | null) {
  const tipo = txt(f, "tipo") as Tipo;
  if (!Object.hasOwn(TIPOS, tipo)) throw new Aviso("No encontramos eso. Vuelve a cargar la página.");
  const x = await deTipo(tipo, num(f, "id"));
  const p = await responsable(tipo, x);
  await ejecutar(`UPDATE ${TIPOS[tipo][0]} SET borrado_en = ? WHERE id = ?`, fecha, x!.id);
  await c.anotar(p.id, fecha ? "borrar" : "restaurar", `${tipo} ${x!.id}: ${x!.nombre}`);
  return x!.nombre;
}
export async function borrar(_: Estado, f: FormData): Promise<Estado> {
  const r = await hacer(async () => `Borrado: ${await mover(f, ahoraISO())}. Puedes restaurarlo desde la papelera.`);
  // Su propia página ya no existe para el equipo.
  if (r?.ok && f.get("tipo") === "reto") redirect("/equipo/retos");
  if (r?.ok && f.get("tipo") === "evento") redirect("/equipo");
  return r;
}
export async function restaurar(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => `Restaurado: ${await mover(f, null)}.`);
}

/* ── Administración ── */

async function admin() {
  const p = await exigirSesion("/equipo");
  if (!p.es_admin) throw new Aviso("Solo para administradores.");
  return p;
}
export async function crearComunidad(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const p = await admin();
    const nombre = obligatorio(f, "nombre", "nombre", 80);
    const ciudad = lugar(f);
    if (!ciudad) throw new Aviso("Falta: departamento.");
    await tx(async () => {
      const ya = await una<{ borrado_en: string | null }>("SELECT borrado_en FROM comunidades WHERE nombre = ?", nombre);
      if (ya) throw new Aviso(ya.borrado_en ? "Ya existe una comunidad con ese nombre en la papelera. Restáurala." : "Ya existe una comunidad con ese nombre.");
      await ejecutar("INSERT INTO comunidades (nombre,tipo,ciudad) VALUES (?,?,?)", nombre, txt(f, "tipo") === "student_group" ? "student_group" : "user_group", ciudad);
    });
    await c.anotar(p.id, "comunidad", nombre);
    return "Comunidad creada.";
  });
}
export async function asignarRol(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const comunidad = num(f, "comunidad"), rol = txt(f, "rol");
    const p = await equipo(comunidad, "organizar");
    const q = await una<{ id: number; nombre: string }>("SELECT id, nombre FROM personas WHERE correo = ?", txt(f, "correo").toLowerCase());
    if (!q) throw new Aviso("Ese correo no tiene cuenta. La persona tiene que registrarse antes.");
    if (q.id === p.id && !p.es_admin) throw new Aviso("No puedes cambiar tu propio rol.");
    if (rol === "quitar") await ejecutar("DELETE FROM membresias WHERE persona_id = ? AND comunidad_id = ?", q.id, comunidad);
    else if (rol === "organizador" || rol === "voluntario")
      await ejecutar("INSERT INTO membresias VALUES (?,?,?) ON CONFLICT (persona_id, comunidad_id) DO UPDATE SET rol = excluded.rol", q.id, comunidad, rol);
    else throw new Aviso("Elige un rol.");
    await c.anotar(p.id, "rol", `${q.nombre} (${q.id}) en comunidad ${comunidad}: ${rol}`);
    return `Rol guardado: ${q.nombre}.`;
  });
}
export async function enlaceDeAcceso(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const p = await admin();
    const id = num(f, "persona");
    if (!await una("SELECT 1 FROM personas WHERE id = ?", id)) throw new Aviso("Esa persona no existe.");
    await c.anotar(p.id, "enlace de acceso", `persona ${id}`);
    return { ok: "Envíaselo solo a esa persona. Vale 48 horas y se usa una vez.", enlace: `${await origen()}/acceso/${await c.crearAcceso(id)}` };
  });
}
export async function ponerEjemplos(_: Estado): Promise<Estado> {
  return hacer(async () => {
    const p = await admin();
    await cargarEjemplos();
    await c.anotar(p.id, "ejemplos", `cargados ${ahoraISO()}`);
    revalidatePath("/", "layout");
    return "Listo: ya hay personas, retos, muro y ranking de ejemplo.";
  });
}
export async function borrarEjemplos(_: Estado, f: FormData): Promise<Estado> {
  return hacer(async () => {
    const p = await admin();
    if (txt(f, "confirmar").toUpperCase() !== "BORRAR") throw new Aviso("Escribe BORRAR para confirmar.");
    // Si alguien real participó en un evento de ejemplo, su cuenta sigue y pierde solo esos puntos.
    const fotos = await todas<{ foto: string }>(
      `SELECT x.foto FROM envios x JOIN personas p ON p.id = x.persona_id JOIN retos r ON r.id = x.reto_id JOIN comunidades c ON c.id = r.comunidad_id
       WHERE x.foto IS NOT NULL AND (p.ejemplo = 1 OR c.ejemplo = 1)
       UNION ALL SELECT a.foto FROM articulos a JOIN comunidades c ON c.id = a.comunidad_id WHERE a.foto IS NOT NULL AND c.ejemplo = 1`);
    await tx(async () => {
      const tocadas = await todas<{ id: number }>("SELECT DISTINCT m.persona_id id FROM movimientos m JOIN comunidades c ON c.id = m.comunidad_id JOIN personas p ON p.id = m.persona_id WHERE c.ejemplo = 1 AND p.ejemplo = 0");
      await ejecutar("DELETE FROM comunidades WHERE ejemplo = 1");
      await ejecutar("DELETE FROM personas WHERE ejemplo = 1");
      for (const { id } of tocadas) await j.repasarBadges(id);
    });
    for (const x of fotos) await borrarFoto(x.foto);
    await c.anotar(p.id, "ejemplos", `borrados ${ahoraISO()}`);
    revalidatePath("/", "layout");
    return "Datos de ejemplo borrados. Las cuentas reales siguen ahí.";
  });
}
