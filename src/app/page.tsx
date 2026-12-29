import Link from "next/link";
import { DibujoBadge, Mosaico, TarjetaEvento, TarjetaReto, Vacio } from "@/componentes/piezas";
import { comunidadesDe, faltaEnPerfil } from "@/lib/cuentas";
import { todas } from "@/lib/db";
import { GRUPO } from "@/lib/grupo";
import { badgesDe, enCurso, estadoReto, eventosPublicados, nivelDe, PUNTOS, retosVisibles, saldos, xpDelAnio, type Evento } from "@/lib/juego";
import { comoUsuario, yo } from "@/lib/sesion";
import { estiloTema } from "@/lib/tema";
import { horaLocal } from "@/lib/util";

/** Los que vienen; si no hay, los últimos que hubo. */
function Agenda({ eventos, ahora }: { eventos: Evento[]; ahora: string }) {
  const proximos = eventos.filter((e) => e.fin >= ahora).reverse(), lista = proximos.length ? proximos : eventos;
  return <section className="pila"><div className="fila entre"><h2>{proximos.length || !lista.length ? "Próximos eventos" : "Últimos eventos"}</h2><Link href={proximos.length ? "/eventos" : "/eventos?ver=pasados"}>Ver todos</Link></div>
    {lista.length ? <div className="dos">{lista.slice(0, 6).map((e) => <TarjetaEvento key={e.id} e={e} />)}</div> : <Vacio>Todavía no hay eventos anunciados.</Vacio>}</section>;
}

export default async function Inicio() {
  const p = await yo();
  const ahora = horaLocal();
  const eventos = await eventosPublicados();
  if (!p) return (
    <main className="pagina">
      <section className="portada">
        <div className="pila">
          <p className="rotulo">{GRUPO.nombre} · {GRUPO.lugar}</p>
          <h1>Tu año en la comunidad, en un solo lugar</h1>
          <p className="guia">Asiste a los eventos, cumple retos y colecciona badges. Todo suma en un perfil que es tuyo.</p>
          <div className="fila"><Link className="boton" href="/registro">Crear mi cuenta</Link><Link className="boton segundo" href="/entrar">Ya tengo cuenta</Link></div>
        </div>
        <Mosaico />
      </section>
      <Agenda eventos={eventos} ahora={ahora} />
    </main>
  );

  const anio = ahora.slice(0, 4);
  const hoy = eventos.find((e) => enCurso(e));
  const [xp, misSaldos, envios, idas, badges, retos, usuario, atiende] = await Promise.all([
    xpDelAnio(p.id, anio), saldos(p.id), todas<{ reto_id: number; estado: string }>("SELECT reto_id, estado FROM envios WHERE persona_id = ?", p.id),
    todas<{ e: number }>("SELECT evento_id e FROM participaciones WHERE persona_id = ?", p.id), badgesDe(p.id), retosVisibles(), comoUsuario(), comunidadesDe(p, "atender"),
  ]);
  const nivel = nivelDe(xp), saldo = misSaldos.reduce((s, x) => s + x.saldo, 0), falta = faltaEnPerfil(p), ganados = badges.filter((b) => b.en);
  const estados = new Map(envios.map((x) => [x.reto_id, x.estado])), mios = new Set(idas.map((x) => x.e)), presente = !!hoy && mios.has(hoy.id);
  const equipo = !usuario && (!!p.es_admin || atiende.length > 0);
  const abiertos = retos.filter((r) => estadoReto(r) === "abierto" && !["aprobado", "pendiente"].includes(estados.get(r.id) ?? "") && (r.momento === "fuera" || mios.has(r.evento_id!)));
  return (
    <main className="pagina">
      <h1>Hola, {p.nombre.split(" ")[0]}</h1>
      {equipo && <section className="caja bloque"><div className="fila entre"><div><h2>Eres del equipo</h2><p>Crea eventos, retos, badges y swag desde el panel.</p></div><Link className="boton" href="/equipo">Abrir el panel</Link></div></section>}
      {hoy && (
        <section className="caja bloque" style={estiloTema(hoy.color)}>
          <p className="rotulo">Hoy</p><h2>{hoy.titulo}</h2>
          <p>{presente ? "Ya estás dentro. Escanea el QR de cada charla." : `Muestra tu QR en la puerta y gana ${PUNTOS.checkin} puntos.`}</p>
          <div className="fila"><Link className="boton" href={presente ? `/eventos/${hoy.id}` : "/qr"}>{presente ? "Ver charlas" : "Mostrar mi QR"}</Link></div>
        </section>
      )}
      <div className="tablero">
        <aside className="pila">
          <section className="caja">
            <div className="fila entre"><h2>Nivel {nivel.nombre}</h2>{nivel.siguiente && <span className="tenue">{nivel.siguiente.xp - xp} para {nivel.siguiente.nombre}</span>}</div>
            <div className="avance"><i style={{ width: `${nivel.avance}%` }} /></div>
            <dl className="cifras"><div><dt>XP {anio}</dt><dd>{xp}</dd></div><div><dt>Saldo</dt><dd>{saldo}</dd></div><div><dt>Eventos</dt><dd>{mios.size}</dd></div></dl>
            <div className="fila"><Link className="boton segundo crece" href="/swag">Swag</Link><Link className="boton segundo crece" href="/ranking">Ranking</Link></div>
          </section>
          {falta.length > 0 && <section className="caja"><h2>Completa tu perfil</h2>
            <p>Llevas {4 - falta.length} de 4. Te falta: {falta.join(", ")}.</p><div className="avance"><i style={{ width: `${(4 - falta.length) * 25}%` }} /></div>
            <div className="fila"><Link className="boton segundo" href="/perfil/editar">Completar y ganar un badge</Link></div></section>}
          <section className="caja"><div className="fila entre"><h2>Badges</h2><Link href="/perfil">{ganados.length} de {badges.length}</Link></div>
            <div className="mini">{badges.slice(0, 8).map((b) => <DibujoBadge key={b.id} icono={b.icono} color={b.color} ganado={!!b.en} titulo={`${b.nombre}${b.en ? "" : ", pendiente"}`} />)}</div></section>
        </aside>
        <div className="pila centro">
          <section className="pila"><div className="fila entre"><h2>Retos abiertos</h2><Link href="/retos">Ver todos</Link></div>
            {abiertos.length ? <div className="dos">{abiertos.slice(0, 4).map((r) => <TarjetaReto key={r.id} r={r} estado={estados.get(r.id)} />)}</div> : <Vacio>Estás al día. Pronto habrá más retos.</Vacio>}</section>
          <Agenda eventos={eventos} ahora={ahora} />
        </div>
      </div>
    </main>
  );
}
