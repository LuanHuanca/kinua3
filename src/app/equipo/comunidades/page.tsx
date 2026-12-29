import { Borrar, ElegirDepartamento } from "@/componentes/equipo";
import { Formulario } from "@/componentes/formulario";
import { Vacio } from "@/componentes/piezas";
import { asignarRol, borrarEjemplos, crearComunidad, ponerEjemplos } from "@/lib/acciones";
import { todas } from "@/lib/db";
import { exigirEquipo } from "@/lib/sesion";
export const metadata = { title: "Comunidades" };
export default async function Comunidades() {
  const { p, comunidades } = await exigirEquipo("organizar");
  const equipo = Map.groupBy(await todas<{ c: number; nombre: string; rol: string }>("SELECT m.comunidad_id c, p.nombre, m.rol FROM membresias m JOIN personas p ON p.id = m.persona_id ORDER BY m.rol, p.nombre"), (x) => x.c);
  return (
    <main className="pagina media">
      <section className="pila"><h1>Comunidades</h1></section>
      {!!p.es_admin && <details className="caja" open={!comunidades.length}><summary>Crear comunidad</summary><Formulario accion={crearComunidad} boton="Crear" limpiar><label>Nombre<input name="nombre" required maxLength={80} /></label><label>Tipo<select name="tipo"><option value="user_group">AWS User Group</option><option value="student_group">AWS Student Builder Group</option></select></label><ElegirDepartamento obligatorio /></Formulario></details>}
      {!comunidades.length && <Vacio>Crea la primera comunidad.</Vacio>}
      {comunidades.map((c) => <section className="caja" key={c.id}><p className="rotulo">{c.tipo === "user_group" ? "User Group" : "Student Builder Group"} · {c.ciudad}</p><h3>{c.nombre}</h3>
        <ul>{(equipo.get(c.id) ?? []).map((m, i) => <li key={i}>{m.nombre} <span className="tenue">· {m.rol}</span></li>)}</ul>
        <details><summary>Cambiar equipo</summary><Formulario accion={asignarRol} boton="Guardar rol" limpiar><input type="hidden" name="comunidad" value={c.id} /><label>Correo de su cuenta<input type="email" name="correo" required /></label><label>Rol<select name="rol"><option value="voluntario">Voluntario: puerta y swag</option><option value="organizador">Organizador: todo en esta comunidad</option><option value="quitar">Quitar del equipo</option></select></label></Formulario></details>
        {!!p.es_admin && <Borrar tipo="comunidad" id={c.id}>Se ocultan también sus eventos, retos, swag y muro. Cada persona conserva sus puntos y badges.</Borrar>}</section>)}
      {!!p.es_admin && !comunidades.some((c) => c.ejemplo) && <section className="caja" id="ejemplos"><h3>Ver la web llena</h3><p>Agrega personas, retos, fotos del muro y ranking inventados, en comunidades marcadas como ejemplo. Los ve todo el que entre y se borran desde aquí mismo.</p><Formulario accion={ponerEjemplos} boton="Cargar datos de ejemplo" tono="segundo" /></section>}
      {!!p.es_admin && comunidades.some((c) => c.ejemplo) && <details className="caja"><summary>Borrar los datos de ejemplo</summary><Formulario accion={borrarEjemplos} boton="Borrar ejemplos" tono="segundo"><p>Quita las comunidades, personas y eventos inventados. Las cuentas reales se quedan, sin los puntos de esos eventos.</p><label>Escribe BORRAR<input name="confirmar" autoComplete="off" /></label></Formulario></details>}
    </main>
  );
}
