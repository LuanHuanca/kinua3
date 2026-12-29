import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

// Una migración publicada no se toca, ni sus saltos de línea: Amplify detendría el despliegue. Para cambiar algo, crea otra y anota aquí su huella.
const PUBLICADAS: Record<string, string> = {
  "20261228220000_esquema_inicial.sql": "f892a0f96ec0458f113692c4a07a72491023aa008905a8a0588d2319c610e42a",
  "20261228233000_borrado_logico.sql": "c21ce93219d4bdb5c516afd74452a97f9eb2edbb4914defbd6835b12949e4be8",
  "20261228234500_admin_inicial.sql": "c41fb9f075ebb57a2156219d304e55d9e4b96c9c4392f401105bc06852e065ee",
  "20261229010000_correo_verificado.sql": "f3db80f4987535f8539b92874382961f154b50b830dda83bcf574029076c75a3",
  "20261229040000_grupo_la_paz.sql": "999a97b133b33336799712d1e300079d1e2611e08ed8798f36e752c6b5b272a5",
  "20261229140000_fotos_de_swag.sql": "8c41494d171712f1fddc34b6060f39bc55c8a11d35ca38419db7efdaf08aa539",
  "20261229200000_sorteos.sql": "1dbeec223678408c14f0cf3352d07108de33c663c7ff0900f93a0325d13ab6da",
  "20261229210000_indices.sql": "b470a1d1afc95bf8a1260fb738270f158cb010e242c9cdf93c4df145b572119b",
};
test("las migraciones publicadas no cambian", () => {
  assert.deepEqual(Object.fromEntries(readdirSync("migrations").filter((f) => f in PUBLICADAS).map((f) => [f, createHash("sha256").update(readFileSync(`migrations/${f}`)).digest("hex")])), PUBLICADAS);
});
