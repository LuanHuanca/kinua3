import Link from "next/link";
import { PedirCodigo } from "@/componentes/entrada";
import { rutaInterna } from "@/lib/sesion";
export const metadata = { title: "Recuperar contraseña" };
export default async function Recuperar({ searchParams }: PageProps<"/recuperar">) {
  const volver = rutaInterna((await searchParams).volver);
  return (
    <main className="pagina angosta">
      <h1>Recupera tu cuenta</h1>
      <p>Te enviamos un código a tu correo y eliges una contraseña nueva.</p>
      <PedirCodigo volver={volver} />
      <p><Link href={`/entrar?volver=${encodeURIComponent(volver)}`}>Volver a entrar</Link></p>
    </main>
  );
}
