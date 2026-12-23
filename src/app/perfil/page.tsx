import Link from "next/link";
import { Pasaporte } from "@/componentes/pasaporte";
import { salir } from "@/lib/acciones";
import { exigirSesion } from "@/lib/sesion";
export const metadata = { title: "Mi perfil" };
export default async function Perfil() {
  const p = await exigirSesion("/perfil");
  return (
    <main className="pagina">
      <Pasaporte p={p} propio><div className="fila" style={{ justifyContent: "center" }}><Link className="boton" href="/perfil/editar">Editar perfil</Link>{p.publico ? <Link className="boton segundo" href={`/p/${p.slug}`}>Ver enlace público</Link> : <span className="chapa">Perfil privado</span>}</div></Pasaporte>
      <form action={salir}><button className="segundo">Cerrar sesión</button></form>
    </main>
  );
}
