import { Formulario } from "./formulario";
import { borrar, guardarEvento, guardarReto, type Tipo } from "@/lib/acciones";
import type { Comunidad } from "@/lib/cuentas";
import type { Evento, Reto } from "@/lib/juego";
import { Dibujo } from "./piezas";
import { NOMBRES_DIBUJO } from "@/lib/dibujos";
import { DEPARTAMENTOS } from "@/lib/grupo";
import { COLORES, estiloTema, GLIFOS, type NombreGlifo } from "@/lib/tema";
import { horaLocal, sumarMin } from "@/lib/util";

export function ElegirComunidad({ lista }: { lista: Comunidad[] }) {
  if (lista.length === 1) return <input type="hidden" name="comunidad" value={lista[0]!.id} />;
  return <label>Comunidad<select name="comunidad" required>{lista.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></label>;
}
/** Dos toques: abrir y confirmar. */
export const Borrar = ({ tipo, id, children }: { tipo: Tipo; id: number; children: React.ReactNode }) =>
  <details><summary>Borrar</summary><Formulario accion={borrar} boton="Sí, borrar" tono="segundo"><input type="hidden" name="tipo" value={tipo} /><input type="hidden" name="id" value={id} /><p>{children} Se puede restaurar desde la papelera.</p></Formulario></details>;
export const ElegirColor = ({ valor }: { valor?: string }) =>
  <fieldset><legend>Color</legend><div className="muestras">{COLORES.map((c) => <label key={c} title={c}><input type="radio" name="color" value={c} aria-label={c} defaultChecked={c === (valor ?? "naranja")} /><span className="glifo" style={estiloTema(c)} /></label>)}</div></fieldset>;
export const ElegirGlifo = () =>
  <fieldset><legend>Dibujo</legend><div className="muestras">{[...Object.entries(NOMBRES_DIBUJO), ...(Object.keys(GLIFOS) as NombreGlifo[]).map((g, i) => [g, `Glifo ${i + 1}`] as const)].map(([g, nombre], i) => <label key={g} title={nombre}><input type="radio" name="icono" value={g} aria-label={nombre} defaultChecked={!i} /><Dibujo g={g} c={COLORES[i % 5]!} /></label>)}</div></fieldset>;
/** Los departamentos de Bolivia. Si ya había otro texto guardado, se respeta. */
export const ElegirDepartamento = ({ valor = "", obligatorio = false }: { valor?: string; obligatorio?: boolean }) =>
  <label>Departamento<select name="ciudad" defaultValue={valor} required={obligatorio}><option value="">Elige…</option>{valor && !(DEPARTAMENTOS as readonly string[]).includes(valor) && <option>{valor}</option>}{DEPARTAMENTOS.map((d) => <option key={d}>{d}</option>)}</select></label>;

export function FormEvento({ e, comunidades = [] }: { e?: Evento; comunidades?: Comunidad[] }) {
  return (
    <Formulario accion={guardarEvento} boton={e ? "Guardar cambios" : "Crear evento"}>
      {e ? <input type="hidden" name="id" value={e.id} /> : <ElegirComunidad lista={comunidades} />}
      <label>Título<input name="titulo" defaultValue={e?.titulo} required maxLength={120} /></label>
      <div className="dos"><label>Empieza<input type="datetime-local" name="inicio" defaultValue={e?.inicio} required /></label><label>Termina<input type="datetime-local" name="fin" defaultValue={e?.fin} required /></label></div>
      <label>Lugar<input name="lugar" defaultValue={e?.lugar} maxLength={200} /></label>
      <label>Enlace de inscripción (Meetup u otro)<input type="url" name="enlace" defaultValue={e?.enlace} placeholder="https://" /></label>
      <label>Descripción<textarea name="descripcion" defaultValue={e?.descripcion} maxLength={2000} /></label>
      <ElegirColor valor={e?.color} />
      <label className="opcion"><input type="checkbox" name="publicado" defaultChecked={!!e?.publicado} />Publicado: todos lo pueden ver</label>
    </Formulario>
  );
}

export function FormReto({ r, comunidades, eventos }: { r?: Reto; comunidades: Comunidad[]; eventos: Evento[] }) {
  const ahora = horaLocal();
  return (
    <Formulario accion={guardarReto} boton={r ? "Guardar cambios" : "Crear reto"} limpiar={!r}>
      {r ? <input type="hidden" name="id" value={r.id} /> : <ElegirComunidad lista={comunidades} />}
      <label>Título<input name="titulo" defaultValue={r?.titulo} required maxLength={120} /></label>
      <label>Instrucciones<textarea name="descripcion" defaultValue={r?.descripcion} required maxLength={1500} /></label>
      <fieldset><legend>¿Dónde se hace?</legend>
        <label className="opcion"><input type="radio" name="momento" value="evento" required defaultChecked={r?.momento === "evento"} />En el evento: solo quienes hicieron check-in (1 a 30 puntos)</label>
        <label className="opcion"><input type="radio" name="momento" value="fuera" defaultChecked={r?.momento === "fuera"} />Desde casa: cualquiera (1 a 20 puntos)</label></fieldset>
      <label>Evento (opcional si es desde casa)<select name="evento" defaultValue={r?.evento_id ?? ""}><option value="">Ninguno</option>{eventos.map((e) => <option key={e.id} value={e.id}>{e.titulo} · {e.inicio.slice(0, 10)}</option>)}</select></label>
      <div className="dos"><label>Cómo se comprueba<select name="tipo" defaultValue={r?.tipo ?? "foto"}><option value="foto">Foto, la revisa el equipo</option><option value="enlace">Enlace, lo revisa el equipo</option><option value="codigo">Código secreto, automático</option><option value="pregunta">Pregunta, automática</option></select></label>
        <label>Puntos<input type="number" name="puntos" min={1} max={30} defaultValue={r?.puntos ?? 10} required /></label></div>
      <label>Respuesta correcta (solo código o pregunta)<input name="respuesta" defaultValue={r?.respuesta} autoComplete="off" /></label>
      <div className="dos"><label>Abre<input type="datetime-local" name="abre" defaultValue={r?.abre ?? ahora} required /></label><label>Cierra<input type="datetime-local" name="cierra" defaultValue={r?.cierra ?? sumarMin(ahora, 7 * 1440)} required /></label></div>
    </Formulario>
  );
}
