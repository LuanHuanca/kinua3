import Link from "next/link";
import { redirect } from "next/navigation";
import { Aceptas, ConGoogle, PedirCodigo } from "@/componentes/entrada";
import { rutaInterna, yo } from "@/lib/sesion";
export const metadata = { title: "Crear cuenta" };
export default async function Registro({ searchParams }: PageProps<"/registro">) {
  const volver = rutaInterna((await searchParams).volver);
  if (await yo()) redirect(volver);
  return (
    <main className="pagina angosta">
      <h1>Crea tu cuenta</h1>
      <p>Una sola vez. Sirve para todos los eventos.</p>
      <section className="pila"><ConGoogle volver={volver} /><PedirCodigo volver={volver} /><Aceptas /></section>
      <p>¿Ya tienes cuenta? <Link href={`/entrar?volver=${encodeURIComponent(volver)}`}>Entra aquí</Link></p>
    </main>
  );
}
