/**
 * SOLO SERVIDOR: lo importa únicamente `src/app/api/recursos/descarga/route.ts`.
 *
 * Recursos cuyo PDF se entrega SOLO después de que HubSpot confirma el envío del formulario.
 *
 * El repositorio es público, así que el PDF nunca se sube en claro: en `private/recursos/` va
 * cifrado (AES-256-GCM, extensión `.enc`) y la clave vive solo en la variable de entorno
 * `GATED_FILES_KEY` de Vercel (32 bytes en base64). La ruta `POST /api/recursos/descarga`
 * descifra el archivo, envía los datos a HubSpot desde el servidor y, únicamente si HubSpot
 * responde que el envío quedó registrado, devuelve el PDF en la misma respuesta.
 * `next.config.ts` incluye la carpeta en la función (outputFileTracingIncludes).
 *
 * Para agregar uno:
 *   1. node scripts/encrypt-gated-file.mjs <archivo.pdf> private/recursos/<slug>.pdf.enc --key-file <clave>
 *   2. Sumar la entrada aquí.
 *   3. En `src/data/resources.ts`, declarar `gatedDownload` y el `hubspotFormId` propio del recurso.
 */
import { createDecipheriv } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

export type GatedFile = {
  /** Archivo cifrado dentro de `private/recursos/`. */
  file: string;
  /** Nombre con el que se descarga. */
  downloadName: string;
};

export const GATED_FILES: Record<string, GatedFile> = {
  "black-friday-chile-2026": {
    file: "black-friday-chile-2026.pdf.enc",
    downloadName: "Black Friday Chile 2026 - corte al 30.pdf",
  },
};

/** Formato del archivo cifrado: "OMNIGF01" (8 bytes) + IV (12) + etiqueta GCM (16) + datos. */
const MAGIC = Buffer.from("OMNIGF01", "ascii");
const IV_BYTES = 12;
const TAG_BYTES = 16;
const HEADER_BYTES = MAGIC.length + IV_BYTES + TAG_BYTES;

/** Causa del fallo, sin datos sensibles: la API la devuelve para poder diagnosticar desde fuera. */
export type GatedFileFailure = "missing_key" | "invalid_key" | "missing_file" | "bad_format" | "decrypt_failed";

/** Error sin datos sensibles: el mensaje se puede registrar tal cual. */
export class GatedFileError extends Error {
  readonly reason: GatedFileFailure;

  constructor(reason: GatedFileFailure, message: string) {
    super(message);
    this.reason = reason;
  }
}

function gatedFilesKey(): Buffer {
  const raw = process.env.GATED_FILES_KEY?.trim();
  if (!raw) throw new GatedFileError("missing_key", "falta la variable de entorno GATED_FILES_KEY");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new GatedFileError("invalid_key", "GATED_FILES_KEY no es una clave de 32 bytes en base64");
  return key;
}

/** Lee y descifra el PDF de un recurso protegido. Falla con GatedFileError si algo no cuadra. */
export async function readGatedFile(gated: GatedFile): Promise<Buffer> {
  const key = gatedFilesKey();
  let data: Buffer;
  try {
    data = await readFile(path.join(process.cwd(), "private", "recursos", gated.file));
  } catch {
    throw new GatedFileError("missing_file", `no se encontró private/recursos/${gated.file}`);
  }
  if (data.length <= HEADER_BYTES || !data.subarray(0, MAGIC.length).equals(MAGIC)) {
    throw new GatedFileError("bad_format", `private/recursos/${gated.file} no tiene el formato cifrado esperado`);
  }

  try {
    const decipher = createDecipheriv("aes-256-gcm", key, data.subarray(MAGIC.length, MAGIC.length + IV_BYTES));
    decipher.setAAD(MAGIC);
    decipher.setAuthTag(data.subarray(MAGIC.length + IV_BYTES, HEADER_BYTES));
    const pdf = Buffer.concat([decipher.update(data.subarray(HEADER_BYTES)), decipher.final()]);
    if (!pdf.subarray(0, 5).equals(Buffer.from("%PDF-"))) throw new Error("no es un PDF");
    return pdf;
  } catch {
    throw new GatedFileError("decrypt_failed", `no se pudo descifrar private/recursos/${gated.file} (¿clave distinta?)`);
  }
}
