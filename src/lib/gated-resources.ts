/**
 * SOLO SERVIDOR: lo importa únicamente `src/app/api/recursos/descarga/route.ts`.
 *
 * Recursos cuyo PDF se entrega SOLO después de que HubSpot confirma el envío del formulario.
 *
 * El repositorio es público, así que el PDF nunca se sube en claro: en `private/recursos/` va
 * cifrado (AES-256-GCM, extensión `.enc`) y la clave vive solo en la variable de entorno
 * `GATED_FILES_KEY` de Vercel (32 bytes en base64).
 *
 * Recorrido:
 *   1. `POST /api/recursos/descarga` comprueba que el PDF se puede descifrar, envía los datos a
 *      HubSpot desde el servidor y, solo si HubSpot confirma el envío, responde con un enlace
 *      firmado (`signDownloadLink`) que vence en 24 horas.
 *   2. `GET /api/recursos/descarga?recurso=<slug>&token=<firma>` valida la firma y entrega el
 *      PDF con su nombre real (se abre en el visor del navegador o se descarga).
 * `next.config.ts` incluye la carpeta en la función (outputFileTracingIncludes).
 *
 * Para agregar uno:
 *   1. node scripts/encrypt-gated-file.mjs <archivo.pdf> private/recursos/<slug>.pdf.enc --key-file <clave>
 *   2. Sumar la entrada aquí.
 *   3. En `src/data/resources.ts`, declarar `gatedDownload` y el `hubspotFormId` propio del recurso.
 */
import { createDecipheriv, createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

export type GatedFile = {
  /** Archivo cifrado dentro de `private/recursos/`. El nombre de descarga está en `gatedDownload`. */
  file: string;
};

export const GATED_FILES: Record<string, GatedFile> = {
  "black-friday-chile-2026": { file: "black-friday-chile-2026.pdf.enc" },
  "black-friday-peru-2026": { file: "black-friday-peru-2026.pdf.enc" },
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

/* ── Enlace de descarga firmado ──────────────────────────────────────────────
   Solo se emite después de que HubSpot confirma el envío. Firma HMAC-SHA256 de
   "<slug>.<vencimiento>" con una clave derivada de GATED_FILES_KEY (HKDF), así no
   hace falta otra variable de entorno. */

/** Vigencia del enlace: el visitante puede abrirlo durante 24 horas. */
export const DOWNLOAD_LINK_TTL_SECONDS = 24 * 60 * 60;

const TOKEN_PATTERN = /^(\d{9,12})\.([A-Za-z0-9_-]{43})$/;

function linkSignature(slug: string, expiresAt: number): Buffer {
  const signingKey = Buffer.from(hkdfSync("sha256", gatedFilesKey(), "omnitok-recursos", "enlace-descarga-v1", 32));
  return createHmac("sha256", signingKey).update(`${slug}.${expiresAt}`).digest();
}

/** Devuelve el token `<vencimiento>.<firma>` para el recurso. */
export function signDownloadLink(slug: string, now = Date.now()): string {
  const expiresAt = Math.floor(now / 1000) + DOWNLOAD_LINK_TTL_SECONDS;
  return `${expiresAt}.${linkSignature(slug, expiresAt).toString("base64url")}`;
}

/** true solo si el token es de este recurso, no venció y la firma coincide. */
export function verifyDownloadLink(slug: string, token: string, now = Date.now()): boolean {
  const match = TOKEN_PATTERN.exec(token);
  if (!match) return false;
  const expiresAt = Number(match[1]);
  if (expiresAt * 1000 < now) return false;
  const given = Buffer.from(match[2], "base64url");
  const expected = linkSignature(slug, expiresAt);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Content-Disposition con nombre ASCII de respaldo y el nombre real en UTF-8 (RFC 6266/5987). */
export function contentDisposition(type: "inline" | "attachment", fileName: string): string {
  const ascii = fileName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]|["\\]/g, "_");
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}
