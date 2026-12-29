// Un servidor de correo y un Google de mentira, para probar sin cuentas reales.
import { createHash } from "node:crypto";
import { createServer as http } from "node:http";
import { createServer as tcp } from "node:net";

const escuchar = async (s) => { await new Promise((r) => s.listen(0, "127.0.0.1", r)); return s.address().port; };

/** Guarda el último mensaje de cada dirección. `falla` simula que rechaza los envíos. */
export async function correoFalso() {
  const buzon = new Map(), estado = { falla: false };
  const srv = tcp((s) => {
    let resto = "", para = "", datos = null;
    s.on("error", () => {});
    s.write("220 prueba\r\n");
    s.on("data", (b) => {
      resto += b;
      for (let i; (i = resto.indexOf("\r\n")) >= 0;) {
        const l = resto.slice(0, i); resto = resto.slice(i + 2);
        if (datos) {
          if (l !== ".") { datos.push(l); continue; }
          const crudo = datos.join("\r\n"), parte = (t) => Buffer.from(crudo.split(`Content-Type: text/${t}`)[1].split("\r\n\r\n")[1].split("\r\n--")[0], "base64").toString(), asunto = datos.find((x) => x.startsWith("Subject:")).match(/\?B\?(.*)\?=/)[1];
          buzon.set(para, { asunto: Buffer.from(asunto, "base64").toString(), texto: parte("plain"), html: parte("html") });
          datos = null; s.write("250 ok\r\n");
        } else if (l.startsWith("EHLO")) s.write("250-prueba\r\n250 AUTH PLAIN\r\n");
        else if (l.startsWith("AUTH")) s.write(Buffer.from(l.split(" ")[2], "base64").toString() === "\0kinua@prueba.test\0abcdefgh" ? "235 ok\r\n" : "535 no\r\n");
        else if (l.startsWith("RCPT")) { para = l.match(/<(.*)>/)[1]; s.write(estado.falla ? "550 no\r\n" : "250 ok\r\n"); }
        else if (l === "DATA") { datos = []; s.write("354 dale\r\n"); }
        else if (l === "QUIT") s.end("221 chau\r\n");
        else s.write("250 ok\r\n");
      }
    });
  });
  const url = `smtp://127.0.0.1:${await escuchar(srv)}`;
  return { url, estado, buzon, codigo: (c) => buzon.get(c)?.texto.match(/\b\d{6}\b/)[0], cerrar: () => srv.close() };
}

/** `quien` es la cuenta con la que se entra. Comprueba el secreto y PKCE como el de verdad. */
export async function googleFalso() {
  const estado = { quien: null, cambios: {} }, idas = new Map();
  const srv = http(async (req, res) => {
    const u = new URL(req.url, "http://g");
    if (u.pathname.endsWith("/auth")) {
      const q = u.searchParams, codigo = `c${idas.size}`;
      idas.set(codigo, Object.fromEntries(q));
      return res.writeHead(302, { Location: `${q.get("redirect_uri")}?${new URLSearchParams({ code: codigo, state: q.get("state") })}` }).end();
    }
    let t = ""; for await (const b of req) t += b;
    const q = new URLSearchParams(t), ida = idas.get(q.get("code"));
    idas.delete(q.get("code"));
    if (!ida || q.get("client_secret") !== "secreto" || q.get("redirect_uri") !== ida.redirect_uri || createHash("sha256").update(q.get("code_verifier")).digest("base64url") !== ida.code_challenge) return res.writeHead(400).end("{}");
    const d = { iss: "https://accounts.google.com", aud: ida.client_id, nonce: ida.nonce, exp: Math.floor(Date.now() / 1000) + 600, email_verified: true, ...estado.quien, ...estado.cambios };
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ id_token: `x.${Buffer.from(JSON.stringify(d)).toString("base64url")}.x` }));
  });
  const url = `http://127.0.0.1:${await escuchar(srv)}`;
  return { url, estado, cerrar: () => { srv.close(); srv.closeAllConnections(); } };
}
