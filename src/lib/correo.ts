import { randomUUID } from "node:crypto";
import { connect as abrirPlano, type Socket } from "node:net";
import { connect as abrirSeguro } from "node:tls";
import { enNube } from "./db.ts";
import { Aviso } from "./util.ts";

/* Un correo de texto por SMTP. Por defecto, Gmail con una contraseña de aplicación; CORREO_SMTP apunta a otro servidor. */

export const hayCorreo = () => !!process.env.CORREO_USUARIO && !!process.env.CORREO_CLAVE;
const b64 = (t: string) => Buffer.from(t).toString("base64");

export async function enviarCorreo(para: string, asunto: string, texto: string) {
  if (!hayCorreo()) {
    if (enNube()) throw new Aviso("El envío de correos todavía no está activo. Avisa al equipo.");
    console.log(`[correo sin configurar] ${para} · ${asunto}\n${texto}`);
    return;
  }
  try {
    await smtp(para, asunto, texto);
  } catch (e) {
    console.error("No se pudo enviar el correo:", e instanceof Error ? e.message || (e as { code?: string }).code : e);
    throw new Aviso("No pudimos enviar el correo. Espera unos minutos y vuelve a probar.");
  }
}

async function smtp(para: string, asunto: string, texto: string) {
  const url = new URL(process.env.CORREO_SMTP || "smtps://smtp.gmail.com:465");
  const usuario = process.env.CORREO_USUARIO!, clave = process.env.CORREO_CLAVE!.replaceAll(" ", ""), de = process.env.CORREO_DE || usuario;
  // Sin cifrar solo se acepta en la propia máquina, para las pruebas.
  if (url.protocol !== "smtps:" && url.hostname !== "127.0.0.1") throw new Error("CORREO_SMTP tiene que empezar con smtps://");
  const s: Socket = url.protocol === "smtps:"
    ? abrirSeguro({ host: url.hostname, port: Number(url.port || 465), servername: url.hostname })
    : abrirPlano({ host: url.hostname, port: Number(url.port) });
  try {
    s.setTimeout(15_000, () => s.destroy(new Error("el servidor de correo no responde")));
    s.setEncoding("utf8");
    const lineas = respuestas(s);
    const decir = async (orden: string | null, espera: number, nombre = orden) => {
      if (orden !== null) s.write(`${orden}\r\n`);
      const { value: r } = await lineas.next();
      if (!r?.startsWith(String(espera))) throw new Error(`${nombre}: ${r ?? "conexión cerrada"}`);
    };
    await decir(null, 220, "saludo");
    await decir("EHLO kinua", 250);
    await decir(`AUTH PLAIN ${b64(`\0${usuario}\0${clave}`)}`, 235, "AUTH");
    await decir(`MAIL FROM:<${de}>`, 250);
    await decir(`RCPT TO:<${para}>`, 250, "RCPT");
    await decir("DATA", 354);
    await decir([
      `From: Kinua <${de}>`, `To: <${para}>`, `Subject: =?UTF-8?B?${b64(asunto)}?=`, `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
      `Message-ID: <${randomUUID()}@${de.split("@")[1]}>`, "Auto-Submitted: auto-generated", "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", ...b64(texto).match(/.{1,76}/g)!, ".",
    ].join("\r\n"), 250, "mensaje");
    s.write("QUIT\r\n");
  } finally {
    s.end();
    setTimeout(() => s.destroy(), 1000).unref();
  }
}

/** Una respuesta puede ocupar varias líneas: «250-…» sigue y «250 …» termina. */
async function* respuestas(s: Socket) {
  let resto = "";
  for await (const trozo of s) {
    resto += trozo;
    for (let i; (i = resto.indexOf("\r\n")) >= 0;) {
      const linea = resto.slice(0, i);
      resto = resto.slice(i + 2);
      if (linea[3] !== "-") yield linea;
    }
  }
}
