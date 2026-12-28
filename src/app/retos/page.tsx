import { Pestanas, TarjetaReto, Vacio } from "@/componentes/piezas";
import { todas } from "@/lib/db";
import { estadoReto, retosVisibles, TOPE_EVENTO, TOPE_FUERA_MES } from "@/lib/juego";
import { exigirSesion } from "@/lib/sesion";
export const metadata = { title: "Retos" };
export default async function Retos({ searchParams }: PageProps<"/retos">) {
  const p = await exigirSesion("/retos");
  const ver = (await searchParams).ver === "mios" ? "mios" : "abiertos";
  const estados = new Map((await todas<{ reto_id: number; estado: string }>("SELECT reto_id, estado FROM envios WHERE persona_id = ?", p.id)).map((x) => [x.reto_id, x.estado]));
  const retos = (await retosVisibles()).filter((r) => (ver === "mios" ? estados.has(r.id) : estadoReto(r) !== "cerrado" && !["aprobado", "pendiente"].includes(estados.get(r.id) ?? "")));
  const grupo = (m: string) => retos.filter((r) => r.momento === m);
  return (
    <main className="pagina">
      <h1>Retos</h1>
      <Pestanas items={[["/retos", "Abiertos"], ["/retos?ver=mios", "Los míos"]]} actual={ver === "mios" ? "/retos?ver=mios" : "/retos"} />
      {!retos.length && <Vacio>{ver === "mios" ? "Todavía no enviaste ningún reto." : "No hay retos abiertos ahora."}</Vacio>}
      {grupo("fuera").length > 0 && <section className="pila"><h2>Desde casa</h2><p className="tenue">Los puede hacer cualquiera. Suman hasta {TOPE_FUERA_MES} puntos al mes.</p><div className="dos">{grupo("fuera").map((r) => <TarjetaReto key={r.id} r={r} estado={estados.get(r.id)} />)}</div></section>}
      {grupo("evento").length > 0 && <section className="pila"><h2>En el evento</h2><p className="tenue">Para quienes hicieron check-in. Suman hasta {TOPE_EVENTO} puntos por evento.</p><div className="dos">{grupo("evento").map((r) => <TarjetaReto key={r.id} r={r} estado={estados.get(r.id)} />)}</div></section>}
    </main>
  );
}
