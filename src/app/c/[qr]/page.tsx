import { notFound, redirect } from "next/navigation";
import { Formulario } from "@/componentes/formulario";
import { Avatar, Vacio } from "@/componentes/piezas";
import { checkin, entregar } from "@/lib/acciones";
import { comunidadesDe } from "@/lib/cuentas";
import { todas, una } from "@/lib/db";
import { enCurso, eventosDeComunidad, saldoEn } from "@/lib/juego";
import { exigirSesion } from "@/lib/sesion";
export const metadata = { title: "Ficha" };
export default async function Ficha({ params }: PageProps<"/c/[qr]">) {
  const qr = (await params).qr.toUpperCase();
  const p = await exigirSesion(`/c/${qr}`);
  const x = una<{ id: number; nombre: string; foto: string | null; ocupacion: string; slug: string; publico: number }>("SELECT id, nombre, foto, ocupacion, slug, publico FROM personas WHERE qr = ?", qr);
  if (!x) notFound();
  const comunidades = comunidadesDe(p, "atender");
  if (!comunidades.length) { if (x.publico) redirect(`/p/${x.slug}`); notFound(); }
  const eventos = comunidades.flatMap((c) => eventosDeComunidad(c.id)).filter((e) => e.publicado && enCurso(e));
  return (
    <main className="pagina">
      <section className="fila"><Avatar nombre={x.nombre} foto={x.foto} lado={84} /><div className="crece"><h1>{x.nombre}</h1>{x.ocupacion && <p className="tenue">{x.ocupacion}</p>}</div></section>
      <section className="pila"><h2>Check-in</h2>{!eventos.length && <Vacio>No hay ningún evento abierto ahora.</Vacio>}
        {eventos.map((e) => <div className="caja" key={e.id}><h3>{e.titulo}</h3>{una("SELECT 1 FROM participaciones WHERE persona_id = ? AND evento_id = ?", x.id, e.id) ? <p className="aviso">Ya está adentro.</p> : <Formulario accion={checkin} boton="Hacer check-in"><input type="hidden" name="persona" value={x.id} /><input type="hidden" name="evento" value={e.id} /></Formulario>}</div>)}</section>
      {comunidades.map((c) => { const saldo = saldoEn(x.id, c.id), arts = todas<{ id: number; nombre: string; costo: number; existencias: number }>("SELECT * FROM articulos WHERE comunidad_id = ? AND existencias > 0 ORDER BY costo", c.id);
        return arts.length > 0 && <section className="pila" key={c.id}><div className="fila entre"><h2>Swag</h2><span className="chapa si">Saldo {saldo}</span></div><p className="tenue">{c.nombre}</p>
          {saldo >= arts[0]!.costo ? <Formulario accion={entregar} boton="Entregar y descontar"><input type="hidden" name="persona" value={x.id} /><label>Artículo<select name="articulo" required defaultValue=""><option value="" disabled>Elige…</option>{arts.map((a) => <option key={a.id} value={a.id} disabled={a.costo > saldo}>{a.nombre} · {a.costo} puntos</option>)}</select></label></Formulario> : <p>Todavía no le alcanza para ningún artículo.</p>}</section>; })}
    </main>
  );
}
