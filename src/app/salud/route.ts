import { una } from "@/lib/db";
export const dynamic = "force-dynamic";
/** Para el bot y systemd: no cuenta como uso de la web. */
export const GET = async () => Response.json({ ok: !!await una("SELECT 1") });
