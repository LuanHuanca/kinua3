import { Formulario } from "@/componentes/formulario";
import { Qr } from "@/componentes/piezas";
import { marcarCharla } from "@/lib/acciones";
import { exigirSesion, origen } from "@/lib/sesion";
export const metadata = { title: "Mi QR" };
export default async function MiQr() {
  const p = await exigirSesion("/qr");
  return (
    <main className="pagina media">
      <section className="pila" style={{ textAlign: "center" }}><h1>Mi QR</h1><p>Muéstralo en la puerta y en la mesa de swag.</p>
        <Qr texto={`${await origen()}/c/${p.qr}`} /><p className="codigo">{p.qr}</p></section>
      <section className="caja"><h2>Marcar una charla</h2>
        <p>Abre la cámara de tu teléfono y apunta al QR de la pantalla. Si no funciona, escribe el código:</p>
        <Formulario accion={marcarCharla} boton="Marcar asistencia" limpiar><label>Código de la charla<input name="codigo" required maxLength={6} autoComplete="off" autoCapitalize="characters" /></label></Formulario></section>
    </main>
  );
}
