"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { sortear } from "@/lib/acciones";
import { COLORES, TEMAS } from "@/lib/tema";

const GIRO = 3200; // milisegundos entre la respuesta y el nombre
const Papelitos = () => <div className="papelitos" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, background: TEMAS[COLORES[i % 5]!], animationDelay: `${(i % 9) * 0.12}s`, animationDuration: `${2.2 + (i % 5) * 0.35}s` }} />)}</div>;

/** Lo que se proyecta. Quién gana lo decide el servidor; aquí solo se le pone emoción. */
export function Sorteo({ evento, visto, nombres, premios }: { evento: number; visto: number; nombres: string[]; premios: string[] }) {
  const [estado, enviar] = useActionState(sortear, null), [girando, setGirando] = useState(false), [i, setI] = useState(0);
  // El premio se conserva: si quien ganó no está, se vuelve a sortear el mismo.
  const [premio, setPremio] = useState(""), [poniendo, alDia] = useTransition();
  const router = useRouter();
  useEffect(() => {
    if (!estado) return;
    if (!estado.ganador) { setGirando(false); alDia(() => router.refresh()); return; }
    const t = setTimeout(() => { setGirando(false); alDia(() => router.refresh()); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : GIRO);
    return () => clearTimeout(t);
  }, [estado, router]);
  useEffect(() => {
    if (!girando) return;
    const t = setInterval(() => setI((n) => n + 1), 90);
    return () => clearInterval(t);
  }, [girando]);
  const g = !girando && estado?.ganador;
  return (
    <form action={enviar} className="sorteo" onSubmit={() => setGirando(true)}>
      <div className="bombo" aria-live="polite">
        {girando ? <p className="nombre" aria-hidden="true">{nombres[i % nombres.length] ?? "…"}</p>
          : g ? <><Papelitos key={visto} /><p className="rotulo">Ganó: {g.premio}</p><p className="nombre gana">{g.nombre}</p></>
            : <><p className="rotulo">Participan</p><p className="nombre">{nombres.length ? "¿Quién será?" : "Nadie por ahora"}</p></>}
      </div>
      <input type="hidden" name="evento" value={evento} /><input type="hidden" name="visto" value={visto} />
      <div className="linea"><label className="crece">Premio<input name="premio" value={premio} onChange={(x) => setPremio(x.target.value)} list="premios" required maxLength={80} autoComplete="off" /></label><button disabled={girando || poniendo || !nombres.length}>{girando ? "Girando…" : "Sortear"}</button></div>
      <datalist id="premios">{premios.map((p) => <option key={p} value={p} />)}</datalist>
      <div aria-live="polite">{!girando && estado?.error && <p className="aviso mal">{estado.error}</p>}</div>
    </form>
  );
}
