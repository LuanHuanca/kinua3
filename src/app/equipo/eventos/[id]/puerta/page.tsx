import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Formulario } from "@/componentes/formulario";
import { Avatar, Qr } from "@/componentes/piezas";
import { checkin } from "@/lib/acciones";
import { puede } from "@/lib/cuentas";
import { todas, una } from "@/lib/db";
import { enCurso, evento } from "@/lib/juego";
import { exigirEquipo, origen } from "@/lib/sesion";
import { idDe, normalizar } from "@/lib/util";

export default async function Puerta({ params, searchParams }: PageProps<"/equipo/eventos/[id]/puerta">) {
  const { p } = await exigirEquipo();
  const e = await evento(idDe((await params).id));
  if (!e || e.borrado || !await puede(p, e.comunidad_id, "atender")) notFound();
  const q = String((await searchParams).q ?? "").trim().slice(0, 60), n = normalizar(q);
  const abierto = enCurso(e), organiza = await puede(p, e.comunidad_id, "organizar");
  const gente = n.length < 2 ? [] : (await todas<{ id: number; nombre: string; foto: string | null; qr: string; correo: string; ya: number }>(
    "SELECT p.id, p.nombre, p.foto, p.qr, p.correo, EXISTS (SELECT 1 FROM participaciones WHERE persona_id = p.id AND evento_id = ?) ya FROM personas p ORDER BY p.nombre", e.id))
    .filter((x) => normalizar(x.nombre).includes(n) || x.qr === q.toUpperCase() || x.correo === n).slice(0, 15);
  const dentro = (await una<{ n: number }>("SELECT count(*) n FROM participaciones WHERE evento_id = ?", e.id))!.n;
  return (
    <main className="pagina media">
      <section className="pila"><p>{organiza ? <Link href={`/equipo/eventos/${e.id}`}>← Volver al evento</Link> : <Link href="/equipo">← Equipo</Link>}</p><h1>Puerta</h1><p>{e.titulo}</p><p><span className="chapa si">{dentro} adentro</span></p>
        {!abierto && <p className="aviso mal">El check-in abre 3 horas antes y cierra 2 horas después.{organiza && " Como organizador, puedes registrar a mano si el evento ya empezó."}</p>}</section>
      <section className="caja"><h2>Escanear</h2><p>Abre la cámara de tu teléfono y apunta al QR de la persona. Se abre su ficha con el botón de check-in.</p></section>
      <section className="pila"><h2>Buscar</h2>
        <Form action="" className="linea"><label className="crece">Nombre, código o correo completo<input name="q" defaultValue={q} autoComplete="off" /></label><button>Buscar</button></Form>
        <ul className="puestos">{gente.map((x) => <li key={x.id} style={{ flexWrap: "wrap" }}><Avatar nombre={x.nombre} foto={x.foto} /><b className="crece">{x.nombre}</b>{x.ya ? <span className="chapa bien">Adentro</span> : <Formulario accion={checkin} boton="Check-in" className="linea"><input type="hidden" name="persona" value={x.id} /><input type="hidden" name="evento" value={e.id} />{!abierto && organiza && <input type="hidden" name="manual" value="1" />}</Formulario>}</li>)}</ul>
        {n.length >= 2 && !gente.length && <p>Nadie con ese dato. Puede crear su cuenta con el QR de abajo.</p>}</section>
      <section className="pila" style={{ textAlign: "center" }}><h2>¿Primera vez?</h2><p>Escanea para crear la cuenta:</p><Qr texto={`${await origen()}/registro?volver=/qr`} /></section>
    </main>
  );
}
