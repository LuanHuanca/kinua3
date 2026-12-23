import Link from "next/link";
export default function NoEsta() {
  return <main className="pagina"><h1>No encontramos esta página</h1><p>Puede que el enlace esté incompleto o que el contenido sea privado.</p><p><Link className="boton" href="/">Ir al inicio</Link></p></main>;
}
