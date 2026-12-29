import { randomUUID } from "node:crypto";
import { connect as abrirPlano, type Socket } from "node:net";
import { connect as abrirSeguro } from "node:tls";
import { enNube } from "./db.ts";
import { GRUPO } from "./grupo.ts";
import { Aviso } from "./util.ts";

/* Correos por SMTP, en HTML y en texto. Por defecto, Gmail con una contraseña de aplicación; CORREO_SMTP apunta a otro servidor. */

export const hayCorreo = () => !!process.env.CORREO_USUARIO && !!process.env.CORREO_CLAVE;
const b64 = (t: string) => Buffer.from(t).toString("base64");

const html_ = (t: string) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export type Mensaje = { asunto: string; saludo: string; parrafos: string[]; codigo?: string; nota: string };

/** El mismo mensaje en texto y con la marca. Tablas y estilos en línea, porque es lo que entienden los programas de correo. */
export function plantilla(m: Mensaje, web: string) {
  const texto = [m.saludo, ...m.parrafos.slice(0, 1), ...(m.codigo ? [m.codigo] : []), ...m.parrafos.slice(1), m.nota, `${GRUPO.nombre} · ${GRUPO.lugar}\n${web}`].join("\n\n");
  const p = (t: string, estilo = "") => `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#24272e;${estilo}">${html_(t)}</p>`;
  const franja = ["#ff6200", "#6ee750", "#0578ff", "#b052ff", "#ff4d8b"].map((c) => `<td width="20%" height="6" bgcolor="${c}" style="height:6px;line-height:6px;font-size:0">&nbsp;</td>`).join("");
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${html_(m.asunto)}</title></head>
<body style="margin:0;padding:0;background:#f1f2f4;font-family:'IBM Plex Sans',-apple-system,'Segoe UI',Roboto,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f1f2f4"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:520px;border-radius:12px;overflow:hidden">
<tr><td bgcolor="#000000" style="padding:18px 24px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td><img src="${html_(web)}/marca/correo.png" width="88" height="44" alt="AWS" style="display:block;border:0;color:#ffffff"></td>
<td style="padding-left:14px;color:#ffffff;font-size:16px;font-weight:600;line-height:1.3">${html_(GRUPO.nombre)}<br><span style="color:#b9bec8;font-size:13px;font-weight:400">${html_(GRUPO.lugar)}</span></td></tr></table></td></tr>
<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${franja}</tr></table></td></tr>
<tr><td style="padding:28px 24px 12px"><h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;color:#0d0f13">${html_(m.saludo)}</h1>
${m.parrafos.slice(0, 1).map((t) => p(t)).join("")}
${m.codigo ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#fff1e8" style="padding:20px 8px;border-radius:10px;font-family:'IBM Plex Mono',Consolas,Menlo,monospace;font-size:34px;font-weight:700;letter-spacing:8px;color:#0d0f13">${html_(m.codigo)}</td></tr><tr><td height="20" style="height:20px;font-size:0">&nbsp;</td></tr></table>` : ""}
${m.parrafos.slice(1).map((t) => p(t)).join("")}${p(m.nota, "font-size:13px;color:#5f6673")}</td></tr>
<tr><td style="padding:16px 24px 24px;border-top:1px solid #e4e6ea;font-size:13px;line-height:1.6;color:#5f6673">${html_(GRUPO.lema)}<br><a href="${html_(web)}" style="color:#0d0f13">Abrir la web</a> &nbsp;·&nbsp; <a href="${html_(GRUPO.enlace)}" style="color:#0d0f13">Meetup</a></td></tr>
</table></td></tr></table></body></html>`;
  return { texto, html };
}

export async function enviarCorreo(para: string, m: Mensaje, web: string) {
  const { asunto } = m, { texto, html } = plantilla(m, web);
  if (!hayCorreo()) {
    if (enNube()) throw new Aviso("El envío de correos todavía no está activo. Avisa al equipo.");
    console.log(`[correo sin configurar] ${para} · ${asunto}\n${texto}`);
    return;
  }
  try {
    await smtp(para, asunto, texto, html);
  } catch (e) {
    console.error("No se pudo enviar el correo:", e instanceof Error ? e.message || (e as { code?: string }).code : e);
    throw new Aviso("No pudimos enviar el correo. Espera unos minutos y vuelve a probar.");
  }
}

async function smtp(para: string, asunto: string, texto: string, html: string) {
  const url = new URL(process.env.CORREO_SMTP || "smtps://smtp.gmail.com:465");
  const usuario = process.env.CORREO_USUARIO!, clave = process.env.CORREO_CLAVE!.replaceAll(" ", ""), de = process.env.CORREO_DE || usuario, corte = `kinua-${randomUUID()}`;
  const parte = (tipo: string, t: string) => [`--${corte}`, `Content-Type: text/${tipo}; charset=utf-8`, "Content-Transfer-Encoding: base64", "", ...b64(t).match(/.{1,76}/g)!];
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
      `From: ${GRUPO.nombre} <${de}>`, `To: <${para}>`, `Subject: =?UTF-8?B?${b64(asunto)}?=`, `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
      `Message-ID: <${randomUUID()}@${de.split("@")[1]}>`, "Auto-Submitted: auto-generated", "MIME-Version: 1.0",
      `Content-Type: multipart/alternative; boundary="${corte}"`, "", ...parte("plain", texto), ...parte("html", html), `--${corte}--`, ".",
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
