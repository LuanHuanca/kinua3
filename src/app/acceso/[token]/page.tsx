import { Formulario } from "@/componentes/formulario";
import { elegirClave } from "@/lib/acciones";
import { verAcceso } from "@/lib/cuentas";
export const metadata = { title: "Elegir contraseña", referrer: "no-referrer" as const };
export default async function Acceso({ params }: PageProps<"/acceso/[token]">) {
  const { token } = await params;
  const p = await verAcceso(token);
  if (!p) return <main className="pagina angosta"><h1>Este enlace ya no sirve</h1><p>Se usa una sola vez y vence a las 48 horas. Pide otro a un administrador.</p></main>;
  return (
    <main className="pagina angosta">
      <h1>Hola, {p.nombre.split(" ")[0]}</h1>
      <p>Elige tu contraseña para entrar.</p>
      <Formulario accion={elegirClave} boton="Guardar y entrar">
        <input type="hidden" name="token" value={token} />
        <label>Contraseña nueva (8 caracteres o más)<input name="clave" type="password" autoComplete="new-password" minLength={8} required /></label>
      </Formulario>
    </main>
  );
}
