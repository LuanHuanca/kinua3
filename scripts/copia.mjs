// Copia coherente de la base con la web encendida. Las fotos se copian aparte.
import { chmodSync, existsSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
if (existsSync(".env")) process.loadEnvFile(".env");
const dir = process.env.KINUA_DATOS || "./datos";
const destino = join(dir, `copia-${new Date().toISOString().slice(0, 19).replaceAll(":", "")}.db`);
const db = new DatabaseSync(join(dir, "kinua.db"));
db.prepare("VACUUM INTO ?").run(destino);
db.close();
chmodSync(destino, 0o600);
console.log(destino);
