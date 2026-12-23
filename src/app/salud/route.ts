import { una } from "@/lib/db";
export const dynamic = "force-dynamic";
/** Para el bot y systemd: no cuenta como uso de la web. */
export const GET = () => Response.json({ ok: !!una("SELECT 1") });
