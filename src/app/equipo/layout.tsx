import { MenuEquipo } from "@/componentes/menu";
import { comunidadesDe } from "@/lib/cuentas";
import { comoUsuario, yo } from "@/lib/sesion";
export default async function Panel({ children }: { children: React.ReactNode }) {
  const p = await yo();
  const organiza = p && !await comoUsuario() && (p.es_admin || (await comunidadesDe(p, "organizar")).length > 0);
  return <>{organiza && <MenuEquipo />}{children}</>;
}
