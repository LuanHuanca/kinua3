import { FotoSwag, Vacio } from "@/componentes/piezas";
import { todas } from "@/lib/db";
import { saldos } from "@/lib/juego";
import { exigirSesion } from "@/lib/sesion";
export const metadata = { title: "Swag" };
export default async function Swag() {
  const p = await exigirSesion("/swag");
  const [misSaldos, arts, mov] = await Promise.all([saldos(p.id), todas<{ id: number; nombre: string; costo: number; existencias: number; foto: string | null; c: number; comunidad: string }>(
    "SELECT a.id, a.nombre, a.costo, a.existencias, a.foto, c.id c, c.nombre comunidad FROM articulos a JOIN comunidades c ON c.id = a.comunidad_id WHERE a.borrado_en IS NULL AND c.borrado_en IS NULL ORDER BY c.nombre, a.costo"),
    todas<{ id: number; motivo: string; saldo: number; dia: string }>("SELECT id, motivo, saldo, dia FROM movimientos WHERE persona_id = ? AND saldo <> 0 ORDER BY id DESC LIMIT 40", p.id)]);
  const mios = new Map(misSaldos.map((s) => [s.id, s.saldo])), grupos = Map.groupBy(arts, (a) => a.c);
  return (
    <main className="pagina">
      <section className="pila"><h1>Swag</h1><p>Elige, muestra tu QR en la mesa y el equipo te lo entrega. Canjear no baja tu puesto en el ranking.</p><p className="tenue">Cada comunidad compra su swag, así que los puntos se canjean donde los ganaste.</p></section>
      {!grupos.size && <Vacio>Todavía no hay swag cargado.</Vacio>}
      {[...grupos].map(([id, lista]) => { const s = mios.get(id) ?? 0; return (
        <section className="pila" key={id}><div className="fila entre"><h2>{lista[0]!.comunidad}</h2><span className="chapa si">Tienes {s}</span></div>
          <div className="dos vitrina par">{lista.map((a) => <div className="caja" key={a.id}><FotoSwag a={a} /><h3>{a.nombre}</h3><p className="fila entre"><b>{a.costo} puntos</b>{a.existencias < 1 ? <span className="chapa">Agotado</span> : s >= a.costo ? <span className="chapa bien">Te alcanza</span> : <span className="tenue">te faltan {a.costo - s}</span>}</p></div>)}</div></section>); })}
      <section className="pila"><h2>Movimientos</h2>{mov.length ? <ul className="puestos">{mov.map((m) => <li key={m.id}><p className="crece">{m.motivo}<br /><span className="tenue">{m.dia}</span></p><b>{m.saldo > 0 && "+"}{m.saldo}</b></li>)}</ul> : <Vacio>Tus puntos aparecerán aquí.</Vacio>}</section>
    </main>
  );
}
