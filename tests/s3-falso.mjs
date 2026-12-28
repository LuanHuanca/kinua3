// Un S3 mínimo en memoria para probar sin cuenta de AWS: guardar, leer y borrar.
import { createServer } from "node:http";
export async function s3Falso() {
  const objetos = new Map();
  const srv = createServer(async (req, res) => {
    const clave = decodeURIComponent(new URL(req.url, "http://s3").pathname.slice(1));
    if (!req.headers.authorization?.startsWith("AWS4-HMAC-SHA256")) return res.writeHead(403).end();
    if (req.method === "PUT") {
      const partes = [];
      for await (const p of req) partes.push(p);
      objetos.set(clave, sinTrozos(Buffer.concat(partes), req.headers["content-encoding"]));
      return res.writeHead(200, { ETag: '"x"' }).end();
    }
    if (req.method === "DELETE") { objetos.delete(clave); return res.writeHead(204).end(); }
    const o = objetos.get(clave);
    if (!o) return res.writeHead(404, { "Content-Type": "application/xml" }).end("<Error><Code>NoSuchKey</Code><Message>no</Message></Error>");
    res.writeHead(200, { "Content-Type": "image/webp", "Content-Length": o.length }).end(o);
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${srv.address().port}`, objetos, cerrar: () => srv.close() };
}
/** El cliente de AWS puede mandar el cuerpo en trozos con su tamaño delante. */
function sinTrozos(b, codificacion = "") {
  if (!codificacion.includes("aws-chunked")) return b;
  const salida = [];
  for (let i = 0; ;) {
    const fin = b.indexOf("\r\n", i), n = parseInt(b.toString("latin1", i, fin), 16);
    if (!n) return Buffer.concat(salida);
    salida.push(b.subarray(fin + 2, fin + 2 + n));
    i = fin + 4 + n;
  }
}
