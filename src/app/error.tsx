"use client";
export default function Fallo({ reset }: { reset: () => void }) {
  return <main className="pagina"><h1>Algo falló</h1><p>No se guardó el último cambio. Vuelve a intentarlo.</p><p><button onClick={reset}>Reintentar</button></p></main>;
}
