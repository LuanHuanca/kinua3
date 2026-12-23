import Link from "next/link";
import { DibujoBadge, TarjetaEvento, TarjetaReto, Vacio } from "@/componentes/piezas";
import { todas, una } from "@/lib/db";
import { enCurso, estadoReto, eventosPublicados, nivelDe, PUNTOS, retosVisibles, saldos, xpDelAnio } from "@/lib/juego";
import { yo } from "@/lib/sesion";
import { estiloTema } from "@/lib/tema";
import { horaLocal } from "@/lib/util";

export default async function Inicio() {
  const p = await yo();
  const ahora = horaLocal();
  const eventos = eventosPublicados();
  const proximos = eventos.filter((e) => e.fin >= ahora).reverse();
  if (!p) return (
    <main className="pagina">
      <section className="pila">
        <p className="rotulo">User Groups + Student Builder Groups</p>
        <h1>Tu año en la comunidad, en un solo lugar</h1>
        <p>Asiste a los eventos, cumple retos y colecciona badges. Todo suma en un perfil que es tuyo.</p>
        <div className="fila"><Link className="boton" href="/registro">Crear mi cuenta</Link><Link className="boton segundo" href="/entrar">Ya tengo cuenta</Link></div>
      </section>
      <div className="fila" style={{ justifyContent: "center" }} aria-hidden="true">
        {([["cohete", "naranja"], ["fuego", "coral"], ["camara", "rosa"], ["microfono", "lavanda"]] as const).map(([i, c]) => <div key={i} style={{ width: 70 }}><DibujoBadge icono={i} color={c} /></div>)}
      </div>
      <section className="pila"><h2>Próximos eventos</h2>{proximos.length ? <div className="dos">{proximos.slice(0, 4).map((e) => <TarjetaEvento key={e.id} e={e} />)}</div> : <Vacio>Todavía no hay eventos anunciados.</Vacio>}</section>
    </main>
  );

  const anio = ahora.slice(0, 4);
  const xp = xpDelAnio(p.id, anio), nivel = nivelDe(xp);
  const saldo = saldos(p.id).reduce((s, x) => s + x.saldo, 0);
  const asistidos = una<{ n: number }>("SELECT count(*) n FROM participaciones WHERE persona_id = ?", p.id)!.n;
  const hoy = eventos.find((e) => enCurso(e));
  const presente = hoy && una("SELECT 1 FROM participaciones WHERE persona_id = ? AND evento_id = ?", p.id, hoy.id);
  const estados = new Map(todas<{ reto_id: number; estado: string }>("SELECT reto_id, estado FROM envios WHERE persona_id = ?", p.id).map((x) => [x.reto_id, x.estado]));
  const mios = new Set(todas<{ e: number }>("SELECT evento_id e FROM participaciones WHERE persona_id = ?", p.id).map((x) => x.e));
  const abiertos = retosVisibles().filter((r) => estadoReto(r) === "abierto" && !["aprobado", "pendiente"].includes(estados.get(r.id) ?? "") && (r.momento === "fuera" || mios.has(r.evento_id!)));
  return (
    <main className="pagina">
      <h1>Hola, {p.nombre.split(" ")[0]}</h1>
      {hoy && (
        <section className="caja bloque" style={estiloTema(hoy.color)}>
          <p className="rotulo">Hoy</p><h2>{hoy.titulo}</h2>
          <p>{presente ? "Ya estás dentro. Escanea el QR de cada charla." : `Muestra tu QR en la puerta y gana ${PUNTOS.checkin} puntos.`}</p>
          <div className="fila"><Link className="boton" href={presente ? `/eventos/${hoy.id}` : "/qr"}>{presente ? "Ver charlas" : "Mostrar mi QR"}</Link></div>
        </section>
      )}
      <section className="pila">
        <dl className="cifras"><div><dt>XP {anio}</dt><dd>{xp}</dd></div><div><dt>Saldo</dt><dd>{saldo}</dd></div><div><dt>Eventos</dt><dd>{asistidos}</dd></div></dl>
        <div className="fila entre"><b>Nivel {nivel.nombre}</b>{nivel.siguiente && <span className="tenue">{nivel.siguiente.xp - xp} para {nivel.siguiente.nombre}</span>}</div>
        <div className="avance"><i style={{ width: `${nivel.avance}%` }} /></div>
        <div className="fila"><Link className="boton segundo crece" href="/swag">Swag</Link><Link className="boton segundo crece" href="/ranking">Ranking</Link></div>
      </section>
      <section className="pila"><div className="fila entre"><h2>Retos abiertos</h2><Link href="/retos">Ver todos</Link></div>
        {abiertos.length ? <div className="dos">{abiertos.slice(0, 4).map((r) => <TarjetaReto key={r.id} r={r} estado={estados.get(r.id)} />)}</div> : <Vacio>Estás al día. Pronto habrá más retos.</Vacio>}</section>
      <section className="pila"><h2>Próximos eventos</h2>
        {proximos.length ? <div className="dos">{proximos.slice(0, 4).map((e) => <TarjetaEvento key={e.id} e={e} />)}</div> : <Vacio>Todavía no hay eventos anunciados.</Vacio>}</section>
    </main>
  );
}
