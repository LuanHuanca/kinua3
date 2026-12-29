"use client";
import { useEffect, useRef, useState } from "react";
import type { Tarjeta } from "@/lib/tarjetas";
import { COLORES, TEMAS, tema } from "@/lib/tema";

const ANCHO = 1080, MARGEN = 72, SANS = '"IBM Plex Sans", sans-serif', MONO = '"IBM Plex Mono", monospace';
const FORMATOS = { cuadrada: ["Cuadrada", 1080, 430], historia: ["Historia", 1920, 940] } as const;
type Formato = keyof typeof FORMATOS;
type Datos = { t: Tarjeta; svg: string; grupo: string; lugar: string; enlace: string };

const imagen = (src: string) => new Promise<HTMLImageElement | null>((r) => {
  const i = new Image();
  i.onload = () => r(i);
  i.onerror = () => r(null);
  i.src = src;
});

/** Parte el texto en líneas que quepan. Una palabra larguísima se corta. */
function partir(c: CanvasRenderingContext2D, texto: string, ancho: number): string[] {
  const lineas: string[] = [];
  let linea = "";
  for (const palabra of texto.split(/\s+/)) {
    if (c.measureText(`${linea} ${palabra}`.trim()).width <= ancho) { linea = `${linea} ${palabra}`.trim(); continue; }
    if (linea) lineas.push(linea);
    linea = palabra;
    while (c.measureText(linea).width > ancho) {
      let n = linea.length - 1;
      while (n > 1 && c.measureText(linea.slice(0, n)).width > ancho) n--;
      lineas.push(linea.slice(0, n));
      linea = linea.slice(n);
    }
  }
  return linea ? [...lineas, linea] : lineas;
}
/** La letra más grande con la que el texto cabe en su caja. */
function ajustar(c: CanvasRenderingContext2D, texto: string, alto: number, max: number, min: number, fuente: string) {
  for (let px = max; ; px -= 4) {
    c.font = `600 ${px}px ${fuente}`;
    const lineas = partir(c, texto, ANCHO - 2 * MARGEN), caben = Math.max(1, Math.floor(alto / (px * 1.14)));
    if (lineas.length <= caben) return { px, lineas };
    if (px <= min) return { px, lineas: [...lineas.slice(0, caben - 1), `${lineas[caben - 1]!.slice(0, -1)}…`] };
  }
}

async function pintar(lienzo: HTMLCanvasElement, { t, svg, grupo, lugar, enlace }: Datos, formato: Formato, conFoto: boolean) {
  const [, alto, bloque] = FORMATOS[formato], color = tema(t.color), n = COLORES.indexOf(t.color as never);
  const [dibujo, aws, cuadros, foto] = await Promise.all([
    imagen(`data:image/svg+xml,${encodeURIComponent(svg)}`), imagen("/marca/aws.png"), imagen("/marca/cuadros.svg"),
    conFoto && t.foto ? imagen(`/fotos/${t.foto}`) : null,
    document.fonts.load(`600 40px ${SANS}`), document.fonts.load(`400 40px ${SANS}`), document.fonts.load(`500 40px ${MONO}`),
  ]);
  lienzo.width = ANCHO;
  lienzo.height = alto;
  const c = lienzo.getContext("2d")!;
  c.textBaseline = "alphabetic";
  c.fillStyle = "#0c0d10"; c.fillRect(0, 0, ANCHO, alto);
  c.fillStyle = color; c.fillRect(0, 0, ANCHO, bloque);
  const lado = bloque * 0.8;
  if (dibujo) c.drawImage(dibujo, (ANCHO - lado) / 2, (bloque - lado) / 2, lado, lado);
  // La escalera de cuadros del kit, en las esquinas del bloque.
  const q = 72, chica = formato === "historia" ? 42 : 34;
  for (const [x, y, i] of [[14, 0, 1], [13, 0, 2], [14, 1, 3], [0, 0, 3], [0, 1, 4], [1, 0, 1]] as const) {
    c.fillStyle = TEMAS[COLORES[(Math.max(0, n) + i) % 5]!];
    c.fillRect(x * q, bloque - (y + 1) * q, q, q);
  }
  // De abajo arriba: marca, persona; el título ocupa lo que queda.
  const pie = alto - MARGEN - (formato === "historia" ? 120 : 0), marca = 76;
  if (aws) { c.fillStyle = "#000"; c.fillRect(MARGEN, pie - marca, marca, marca); c.drawImage(aws, MARGEN, pie - marca, marca, marca); }
  c.imageSmoothingEnabled = false;
  if (cuadros) c.drawImage(cuadros, MARGEN + marca, pie - marca, marca, marca);
  c.imageSmoothingEnabled = true;
  c.fillStyle = "#fff"; c.font = `600 32px ${SANS}`; c.fillText(grupo, MARGEN + marca * 2 + 24, pie - 44);
  c.fillStyle = "#a3aab6"; c.font = `400 26px ${SANS}`; c.fillText(lugar, MARGEN + marca * 2 + 24, pie - 8);
  c.textAlign = "right"; c.font = `500 26px ${MONO}`; c.fillText(new URL(enlace).host, ANCHO - MARGEN, pie - 8); c.textAlign = "left";
  const persona = pie - marca - 44, r = 42;
  let x = MARGEN;
  if (foto) {
    c.save(); c.beginPath(); c.arc(x + r, persona - r, r, 0, 7); c.clip(); c.drawImage(foto, x, persona - 2 * r, 2 * r, 2 * r); c.restore();
    x += 2 * r + 24;
  }
  c.fillStyle = "#fff"; c.font = `600 42px ${SANS}`; c.fillText(partir(c, t.nombre, ANCHO - MARGEN - x)[0] ?? "", x, persona - 28);
  let y = bloque + (formato === "historia" ? 110 : 76);
  c.fillStyle = color; c.fillRect(MARGEN, y - 25, 26, 26);
  c.fillStyle = "#dfe2e7"; c.font = `500 ${chica}px ${MONO}`; c.fillText(t.rotulo, MARGEN + 44, y);
  c.font = `400 ${chica}px ${SANS}`;
  const detalle = partir(c, t.detalle, ANCHO - 2 * MARGEN).slice(0, formato === "historia" ? 3 : 1), techo = persona - 2 * r - 36 - detalle.length * chica * 1.3;
  const { px, lineas } = ajustar(c, t.titulo, techo - y - 24, formato === "historia" ? 116 : 76, 40, SANS);
  y += 24;
  c.fillStyle = "#fff"; c.font = `600 ${px}px ${SANS}`;
  for (const l of lineas) c.fillText(l, MARGEN, (y += px * 1.14) - px * 0.2);
  c.fillStyle = "#a3aab6"; c.font = `400 ${chica}px ${SANS}`;
  for (const l of detalle) c.fillText(l, MARGEN, (y += chica * 1.3));
  return new Promise<Blob | null>((ok) => lienzo.toBlob(ok, "image/png"));
}

export function Lienzo(d: Datos) {
  const [formato, setFormato] = useState<Formato>("cuadrada"), [conFoto, setConFoto] = useState(true);
  const [archivo, setArchivo] = useState<File>(), [aviso, setAviso] = useState("");
  const ref = useRef<HTMLCanvasElement>(null), { t } = d, texto = `${t.rotulo}: ${t.titulo}`;
  // La imagen queda lista antes de tocar el botón: el iPhone solo deja compartir justo después del toque.
  useEffect(() => {
    let vigente = true;
    // Sin esto, justo tras quitar la foto se podría compartir la imagen anterior.
    setArchivo(undefined);
    setAviso("");
    const lienzo = document.createElement("canvas");
    pintar(lienzo, d, formato, conFoto).then((b) => {
      if (!vigente || !b || !ref.current) return;
      ref.current.width = lienzo.width;
      ref.current.height = lienzo.height;
      ref.current.getContext("2d")!.drawImage(lienzo, 0, 0);
      setArchivo(new File([b], "kinua.png", { type: "image/png" }));
    }).catch(() => vigente && setAviso("No pudimos crear la imagen. Vuelve a cargar la página."));
    return () => { vigente = false; };
  }, [formato, conFoto, t.titulo, t.detalle, t.nombre, t.foto]);

  function descargar() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(archivo!);
    a.download = "kinua.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  async function compartir() {
    const datos = { files: [archivo!], text: `${texto}\n${d.enlace}` };
    if (!navigator.canShare?.(datos)) { descargar(); setAviso("Este navegador no comparte imágenes: la descargamos para que la subas tú."); return; }
    try { await navigator.share(datos); } catch (e) { if ((e as Error).name !== "AbortError") setAviso("No se pudo compartir. Prueba con Descargar."); }
  }
  return (
    <section className="pila tarjeta">
      <div className="pestanas" role="group" aria-label="Formato">{(Object.keys(FORMATOS) as Formato[]).map((f) => <button key={f} type="button" className={f === formato ? "" : "segundo"} aria-pressed={f === formato} onClick={() => setFormato(f)}>{FORMATOS[f][0]}</button>)}</div>
      <canvas ref={ref} className={formato} width={ANCHO} height={FORMATOS[formato][1]} role="img" aria-label={`${texto}. ${t.detalle}. ${t.nombre}.`} />
      {t.foto && <label className="opcion"><input type="checkbox" checked={conFoto} onChange={(e) => setConFoto(e.target.checked)} />Incluir mi foto</label>}
      <div className="fila"><button type="button" disabled={!archivo} onClick={compartir}>Compartir</button><button type="button" className="segundo" disabled={!archivo} onClick={descargar}>Descargar</button></div>
      <p aria-live="polite" className="tenue">{aviso}</p>
    </section>
  );
}
