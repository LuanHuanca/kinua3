import { Formulario } from "@/componentes/formulario";
import { borrarCuenta, guardarPerfil } from "@/lib/acciones";
import { faltaEnPerfil } from "@/lib/cuentas";
import { exigirSesion } from "@/lib/sesion";
export const metadata = { title: "Editar perfil" };
export default async function Editar() {
  const p = await exigirSesion("/perfil/editar");
  const e = JSON.parse(p.enlaces) as Record<string, string>;
  const falta = faltaEnPerfil(p);
  return (
    <main className="pagina">
      <h1>Editar perfil</h1>
      {falta.length > 0 && <p>Para ganar el badge <b>Perfil completo</b> te falta: {falta.join(", ")}.</p>}
      <Formulario accion={guardarPerfil} boton="Guardar">
        <label>Foto<input type="file" name="foto" accept="image/jpeg,image/png,image/webp" /></label>
        <label>Nombre y apellido<input name="nombre" defaultValue={p.nombre} required maxLength={80} /></label>
        <label>A qué te dedicas<input name="ocupacion" defaultValue={p.ocupacion} maxLength={80} /></label>
        <label>Ciudad<input name="ciudad" autoComplete="address-level2" defaultValue={p.ciudad} maxLength={60} /></label>
        <label>Fecha de nacimiento (no se muestra a nadie)<input type="date" name="nacimiento" autoComplete="bday" defaultValue={p.nacimiento ?? ""} min="1900-01-01" /></label>
        {([["builder", "AWS Builder Center"], ["linkedin", "LinkedIn"], ["github", "GitHub"], ["web", "Tu web"]] as const).map(([k, t]) => <label key={k}>{t}<input type="url" name={k} defaultValue={e[k] ?? ""} placeholder="https://" maxLength={500} /></label>)}
        <fieldset><legend>Privacidad</legend>
          <label className="opcion"><input type="checkbox" name="publico" defaultChecked={!!p.publico} />Mi perfil es público: cualquiera con el enlace ve mis badges y eventos</label>
          <label className="opcion"><input type="checkbox" name="ranking" defaultChecked={!!p.en_ranking} />Quiero aparecer en el ranking</label>
          <label>Alias para el ranking (opcional, oculta tu nombre y foto)<input name="alias" defaultValue={p.alias} maxLength={40} /></label></fieldset>
      </Formulario>
      <section className="caja"><h3>Mis datos</h3><p><a href="/perfil/datos" download>Descargar todo lo que guardamos de mí</a></p>
        <details><summary>Borrar mi cuenta</summary><Formulario accion={borrarCuenta} boton="Borrar para siempre" tono="segundo"><p>Se borran tus datos, fotos, puntos y badges. No se puede deshacer.</p><label>Escribe BORRAR<input name="confirmar" autoComplete="off" /></label></Formulario></details></section>
    </main>
  );
}
