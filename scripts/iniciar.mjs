// Arranca la web solo en localhost: hacia fuera la publica tailscale serve. Lee .env si existe.
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
if (existsSync(".env")) process.loadEnvFile(".env");
const h = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", process.env.ESCUCHA || "127.0.0.1", "-p", process.env.PORT || process.env.PUERTO || "3000"], { stdio: "inherit" });
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => h.kill(s));
h.on("exit", (c) => process.exit(c ?? 1));
