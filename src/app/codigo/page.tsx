import Link from "next/link";
import { redirect } from "next/navigation";
import { Aceptas } from "@/componentes/entrada";
import { Formulario } from "@/componentes/formulario";
import { completarCuenta, confirmarCodigo } from "@/lib/acciones";
import { verTramite } from "@/lib/cuentas";
import { rutaInterna, tramite } from "@/lib/sesion";
export const metadata = { title: "Tu código" };
export default async function Codigo({ searchParams }: PageProps<"/codigo">) {
  const volver = rutaInterna((await searchParams).volver), otra = `/recuperar?volver=${encodeURIComponent(volver)}`;
  const k = await verTramite(await tramite());
  if (!k) redirect(otra);
  if (!k.confirmado) return (
    <main className="pagina angosta">
      <h1>Revisa tu correo</h1>
      <p>Enviamos un código de 6 números a <b>{k.correo}</b>. Vale 15 minutos.</p>
      <Formulario key="codigo" accion={confirmarCodigo} boton="Confirmar">
        <label>Código<input name="codigo" inputMode="numeric" autoComplete="one-time-code" required maxLength={9} /></label>
      </Formulario>
      <p className="tenue">¿No llega? Mira en correo no deseado o <Link href={otra}>pide otro</Link>.</p>
    </main>
  );
  return (
    <main className="pagina angosta">
      <h1>{k.nombre ? `Hola, ${k.nombre.split(" ")[0]}` : "Ya casi está"}</h1>
      <p>{k.nombre ? "Elige una contraseña nueva. Se cerrará tu sesión en otros dispositivos." : "Correo confirmado. Dinos cómo te llamas y elige una contraseña."}</p>
      <Formulario key="cuenta" accion={completarCuenta} boton={k.nombre ? "Guardar y entrar" : "Crear cuenta"}>
        <input type="hidden" name="volver" value={volver} />
        {!k.nombre && <label>Nombre y apellido<input name="nombre" autoComplete="name" required maxLength={80} /></label>}
        <label>Contraseña (8 caracteres o más)<input name="clave" type="password" autoComplete="new-password" minLength={8} required /></label>
      </Formulario>
      {!k.nombre && <Aceptas />}
    </main>
  );
}
