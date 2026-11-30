// Cifra un PDF para la descarga protegida de recursos (AES-256-GCM).
//
// El repositorio es público: los PDF protegidos solo se suben cifrados a private/recursos/ y la
// clave vive en la variable de entorno GATED_FILES_KEY de Vercel. El formato debe coincidir con
// readGatedFile() en src/lib/gated-resources.ts.
//
// Uso:
//   Crear una clave nueva (se escribe en un archivo, nunca en pantalla):
//     node scripts/encrypt-gated-file.mjs --new-key <archivo-clave>
//   Cifrar (la clave se lee de --key-file o, si no, de GATED_FILES_KEY):
//     node scripts/encrypt-gated-file.mjs <entrada.pdf> private/recursos/<slug>.pdf.enc --key-file <archivo-clave>
//
// Guarda la clave en un gestor de contraseñas: Vercel no deja volver a leerla.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const MAGIC = Buffer.from("OMNIGF01", "ascii");
const args = process.argv.slice(2);

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

if (args[0] === "--new-key") {
  const target = args[1] ?? fail("indica el archivo donde guardar la clave");
  if (existsSync(target)) fail(`${target} ya existe; no se sobrescribe`);
  writeFileSync(target, randomBytes(32).toString("base64") + "\n", { mode: 0o600 });
  console.log(`Clave nueva guardada en ${target} (no se muestra en pantalla).`);
  process.exit(0);
}

const [input, output] = args;
if (!input || !output) fail("uso: node scripts/encrypt-gated-file.mjs <entrada.pdf> <salida.enc> [--key-file <archivo>]");
const keyFileIndex = args.indexOf("--key-file");
const rawKey = keyFileIndex > -1 ? readFileSync(args[keyFileIndex + 1], "utf8") : process.env.GATED_FILES_KEY;
const key = Buffer.from((rawKey ?? "").trim(), "base64");
if (key.length !== 32) fail("la clave debe ser de 32 bytes en base64 (usa --new-key para crear una)");

const pdf = readFileSync(input);
if (!pdf.subarray(0, 5).equals(Buffer.from("%PDF-"))) fail(`${input} no parece un PDF`);

const iv = randomBytes(12);
const cipher = createCipheriv("aes-256-gcm", key, iv);
cipher.setAAD(MAGIC);
const encrypted = Buffer.concat([cipher.update(pdf), cipher.final()]);
const file = Buffer.concat([MAGIC, iv, cipher.getAuthTag(), encrypted]);

// Verificación de ida y vuelta antes de escribir.
const decipher = createDecipheriv("aes-256-gcm", key, iv);
decipher.setAAD(MAGIC);
decipher.setAuthTag(file.subarray(20, 36));
const roundTrip = Buffer.concat([decipher.update(file.subarray(36)), decipher.final()]);
const sha = (b) => createHash("sha256").update(b).digest("hex");
if (sha(roundTrip) !== sha(pdf)) fail("la verificación de descifrado no coincide");

writeFileSync(output, file);
console.log(`Cifrado: ${output} (${file.length} bytes). Original sha256 ${sha(pdf)} verificado.`);
