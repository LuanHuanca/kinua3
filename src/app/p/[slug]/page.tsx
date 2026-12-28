import { notFound } from "next/navigation";
import { Pasaporte } from "@/componentes/pasaporte";
import { CAMPOS, type Persona } from "@/lib/cuentas";
import { una } from "@/lib/db";
export default async function Publico({ params }: PageProps<"/p/[slug]">) {
  const p = await una<Persona>(`SELECT ${CAMPOS} FROM personas p WHERE p.slug = ? AND p.publico = 1`, (await params).slug);
  if (!p) notFound();
  return <main className="pagina"><Pasaporte p={p} propio={false} /></main>;
}
