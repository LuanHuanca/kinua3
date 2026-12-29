import { Borrar, ElegirComunidad } from "@/componentes/equipo";
import { Formulario } from "@/componentes/formulario";
import { FotoSwag, Vacio } from "@/componentes/piezas";
import { guardarArticulo } from "@/lib/acciones";
import { lista, todas } from "@/lib/db";
import { exigirEquipo } from "@/lib/sesion";
export const metadata = { title: "Swag del equipo" };
type Art = { id: number; nombre: string; costo: number; existencias: number; foto: string | null };
const Campos = ({ a }: { a?: Art }) => <><label>Nombre<input name="nombre" required maxLength={80} defaultValue={a?.nombre} /></label><div className="dos"><label>Costo en puntos<input type="number" name="costo" min={1} required defaultValue={a?.costo} /></label><label>Unidades<input type="number" name="existencias" min={0} required defaultValue={a?.existencias} /></label></div><label>{a?.foto ? "Cambiar la foto" : "Foto (opcional, se recorta en cuadrado)"}<input type="file" name="foto" accept="image/jpeg,image/png,image/webp" /></label></>;
export default async function SwagEquipo({ searchParams }: PageProps<"/equipo/swag">) {
  const crear = !!(await searchParams).crear;
  const { comunidades } = await exigirEquipo("organizar");
  const ids = lista(comunidades.map((c) => c.id));
  const arts = await todas<Art & { comunidad: string; entregados: number }>(`SELECT a.*, c.nombre comunidad, (SELECT count(*) FROM canjes WHERE articulo_id = a.id) entregados FROM articulos a JOIN comunidades c ON c.id = a.comunidad_id WHERE c.id IN (${ids}) AND a.borrado_en IS NULL ORDER BY c.nombre, a.costo`);
  return (
    <main className="pagina">
      <section className="pila"><h1>Swag</h1><p>Para entregar, escanea el QR de la persona con tu cámara.</p></section>
      <details className="caja" id="crear" key={String(crear)} open={crear || !arts.length}><summary>Agregar artículo</summary><Formulario accion={guardarArticulo} boton="Agregar" limpiar><ElegirComunidad lista={comunidades} /><Campos /></Formulario></details>
      {!arts.length && <Vacio>Todavía no hay artículos.</Vacio>}
      <div className="dos vitrina">{arts.map((a) => <article className="caja" key={a.id}><FotoSwag a={a} /><h3>{a.nombre}</h3><p>{a.costo} puntos · quedan {a.existencias} · {a.entregados} entregados</p><p className="tenue">{a.comunidad}</p><details><summary>Editar</summary><Formulario accion={guardarArticulo} boton="Guardar"><input type="hidden" name="id" value={a.id} /><Campos a={a} /></Formulario></details><Borrar tipo="articulo" id={a.id}>Deja de ofrecerse. Lo ya entregado no cambia.</Borrar></article>)}</div>
    </main>
  );
}
