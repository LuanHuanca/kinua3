import Link from "next/link";
import { redirect } from "next/navigation";
import { ConGoogle } from "@/componentes/entrada";
import { Formulario } from "@/componentes/formulario";
import { entrar } from "@/lib/acciones";
import { rutaInterna, yo } from "@/lib/sesion";
export const metadata = { title: "Entrar" };
export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const { volver: v, google } = await searchParams, volver = rutaInterna(v);
  if (await yo()) redirect(volver);
  return (
    <main className="pagina angosta">
      <h1>Entrar</h1>
      {google && <p className="aviso mal">{google === "existe" ? "Ese correo ya tiene cuenta. Entra con tu contraseña." : "No se pudo entrar con Google. Vuelve a probar."}</p>}
      <section className="pila"><ConGoogle volver={volver} />
      <Formulario accion={entrar} boton="Entrar">
        <input type="hidden" name="volver" value={volver} />
        <label>Correo<input name="correo" type="email" autoComplete="email" required /></label>
        <label>Contraseña<input name="clave" type="password" autoComplete="current-password" required /></label>
      </Formulario>
      <p><Link href={`/recuperar?volver=${encodeURIComponent(volver)}`}>Olvidé mi contraseña</Link></p></section>
      <p>¿Es tu primera vez? <Link href={`/registro?volver=${encodeURIComponent(volver)}`}>Crea tu cuenta</Link></p>
    </main>
  );
}
