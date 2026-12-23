import Link from "next/link";
import { redirect } from "next/navigation";
import { Formulario } from "@/componentes/formulario";
import { entrar } from "@/lib/acciones";
import { rutaInterna, yo } from "@/lib/sesion";
export const metadata = { title: "Entrar" };
export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const volver = rutaInterna((await searchParams).volver);
  if (await yo()) redirect(volver);
  return (
    <main className="pagina">
      <h1>Entrar</h1>
      <Formulario accion={entrar} boton="Entrar">
        <input type="hidden" name="volver" value={volver} />
        <label>Correo<input name="correo" type="email" autoComplete="email" required /></label>
        <label>Contraseña<input name="clave" type="password" autoComplete="current-password" required /></label>
      </Formulario>
      <p>¿Es tu primera vez? <Link href={`/registro?volver=${encodeURIComponent(volver)}`}>Crea tu cuenta</Link></p>
      <p className="tenue">¿Olvidaste tu contraseña? Pide un enlace nuevo a un administrador de la comunidad.</p>
    </main>
  );
}
