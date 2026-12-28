import { redirect } from "next/navigation";
import { hayGoogle, urlDeGoogle } from "@/lib/google";
import { guardarIda, origen, rutaInterna } from "@/lib/sesion";
import { token } from "@/lib/util";
export async function GET(req: Request) {
  if (!hayGoogle()) redirect("/entrar");
  const ida = { estado: token(), nonce: token(), secreto: token(), volver: rutaInterna(new URL(req.url).searchParams.get("volver")) };
  await guardarIda(JSON.stringify(ida));
  redirect(urlDeGoogle(ida, `${await origen()}/entrar/google/vuelta`));
}
