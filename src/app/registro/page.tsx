import Link from "next/link";
import { redirect } from "next/navigation";
import { Formulario } from "@/componentes/formulario";
import { registrarse } from "@/lib/acciones";
import { rutaInterna, yo } from "@/lib/sesion";
export const metadata = { title: "Crear cuenta" };
export default async function Registro({ searchParams }: PageProps<"/registro">) {
  const volver = rutaInterna((await searchParams).volver);
  if (await yo()) redirect(volver);
  return (
    <main className="pagina">
      <h1>Crea tu cuenta</h1>
      <p>Una sola vez. Sirve para todos los eventos.</p>
      <Formulario accion={registrarse} boton="Crear cuenta">
        <input type="hidden" name="volver" value={volver} />
        <label>Nombre y apellido<input name="nombre" autoComplete="name" required maxLength={80} /></label>
        <label>Correo<input name="correo" type="email" autoComplete="email" required /></label>
        <label>Contraseña (8 caracteres o más)<input name="clave" type="password" autoComplete="new-password" minLength={8} required /></label>
        <label className="opcion"><input type="checkbox" name="ranking" /> Quiero aparecer en el ranking con mi nombre. Lo puedo cambiar después.</label>
        <label className="opcion"><input type="checkbox" name="acepto" required /><span>Leí y acepto el <Link href="/privacidad" target="_blank">aviso de privacidad</Link>.</span></label>
      </Formulario>
      <p>¿Ya tienes cuenta? <Link href={`/entrar?volver=${encodeURIComponent(volver)}`}>Entra aquí</Link></p>
    </main>
  );
}
