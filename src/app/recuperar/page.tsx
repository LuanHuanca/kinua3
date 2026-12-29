import Link from "next/link";
import { PedirCodigo } from "@/componentes/entrada";
import { rutaInterna } from "@/lib/sesion";
export const metadata = { title: "Recuperar contraseña" };
export default async function Recuperar({ searchParams }: PageProps<"/recuperar">) {
  const volver = rutaInterna((await searchParams).volver);
  return (
    <main className="pagina angosta">
      <h1>Recibe un código</h1>
      <p>Te llega al correo. Si ya tienes cuenta, eliges una contraseña nueva; si no, la creas.</p>
      <PedirCodigo volver={volver} />
      <p><Link href={`/entrar?volver=${encodeURIComponent(volver)}`}>Volver a entrar</Link></p>
    </main>
  );
}
