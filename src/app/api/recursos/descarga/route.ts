import { NextResponse } from "next/server";
import { getResourceBySlug, resourcePath } from "@/data/resources";
import { EMAIL_PATTERN, isFreeEmail } from "@/lib/free-email-domains";
import {
  GATED_FILES,
  GatedFileError,
  contentDisposition,
  readGatedFile,
  signDownloadLink,
  verifyDownloadLink,
} from "@/lib/gated-resources";
import { HUBSPOT_RESOURCE_FIELD, resolveResourceFormConfig } from "@/lib/hubspot-forms";
import { SITE_URL } from "@/lib/markets";

/**
 * /api/recursos/descarga — estudios protegidos por formulario (ver src/lib/gated-resources.ts).
 *
 * POST
 * 1. Valida los tres campos (nombre, apellido, correo corporativo).
 * 2. Lee y descifra el PDF privado ANTES de enviar nada: si faltara el archivo o la clave
 *    (GATED_FILES_KEY), falla sin registrar un lead.
 * 3. Envía los datos al formulario del recurso con la API oficial de envíos de HubSpot, junto con
 *    el campo oculto `recurso_descargado` y los utm_* de la URL (como el formulario genérico).
 * 4. Solo si HubSpot responde que el envío quedó registrado, devuelve un enlace firmado al PDF.
 *    Respuestas de error (JSON): 400 datos inválidos · 422 correo no corporativo o inválido ·
 *    429 demasiados intentos · 502 HubSpot rechazó o no respondió · 503 recurso sin formulario.
 *
 * GET ?recurso=<slug>&token=<firma>
 *    Con una firma válida y vigente entrega el PDF con su nombre real. Si la firma venció o no es
 *    válida, redirige al formulario de la landing.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Base de la API de envíos de HubSpot. Solo para pruebas locales se puede apuntar a un
 * simulador con HUBSPOT_FORMS_SUBMIT_BASE (en .env.local); en producción no se define.
 */
const HUBSPOT_SUBMIT_BASE = process.env.HUBSPOT_FORMS_SUBMIT_BASE ?? "https://api.hsforms.com";

const MAX_BODY_BYTES = 8_000;
const MAX_FIELD_LENGTH = 120;
const UTM_FIELDS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
const MAX_UTM_LENGTH = 200;

/* Límite de intentos por IP (por instancia del servidor): frena abusos simples. */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 12;
const attempts = new Map<string, { count: number; since: number }>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.since > WINDOW_MS) {
    attempts.set(key, { count: 1, since: now });
    if (attempts.size > 5000) attempts.clear();
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

function clientIp(request: Request): string | undefined {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "";
  return /^[0-9a-fA-F:.]{3,45}$/.test(ip) ? ip : undefined;
}

function jsonError(status: number, code: string, reason?: string) {
  return NextResponse.json(
    { ok: false, code, ...(reason ? { reason } : {}) },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

type HubSpotField = { objectTypeId: "0-1"; name: string; value: string };
type HubSpotError = { errorType?: string; message?: string };

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return jsonError(413, "too_large");

  const ip = clientIp(request);
  if (rateLimited(ip ?? "unknown")) return jsonError(429, "rate_limited");

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, "invalid_body");

  const text = (key: string) => String(body[key] ?? "").trim().slice(0, MAX_FIELD_LENGTH);
  const slug = text("slug");
  const firstname = text("firstname");
  const lastname = text("lastname");
  const email = text("email").toLowerCase();

  const resource = getResourceBySlug(slug);
  const gated = GATED_FILES[slug];
  if (!resource || !gated || !resource.gatedDownload) return jsonError(404, "unknown_resource");
  if (!firstname || !lastname || !email) return jsonError(400, "missing_fields");
  if (!EMAIL_PATTERN.test(email)) return jsonError(422, "invalid_email");
  if (isFreeEmail(email)) return jsonError(422, "corporate_email");

  // El recurso necesita su formulario propio: sin él no se entrega nada.
  if (!resource.hubspotFormId.trim()) return jsonError(503, "form_not_configured");
  const config = resolveResourceFormConfig(resource.hubspotFormId);

  try {
    await readGatedFile(gated);
  } catch (error) {
    const failure = error instanceof GatedFileError ? error : null;
    console.error(`[recursos] El PDF protegido de "${slug}" no está disponible: ${failure?.message ?? "error al leer el archivo"}.`);
    // `reason` (missing_key, missing_file…) no revela nada sensible y permite diagnosticar sin logs.
    return jsonError(500, "file_unavailable", failure?.reason);
  }

  // La URL de la conversión es siempre la canónica, pero conserva la query de campaña (utm_*)
  // de la página donde se llenó el formulario, para que HubSpot la asocie a su campaña.
  let pageUri = `${SITE_URL}${resourcePath(slug)}`;
  try {
    const visited = new URL(String(body.pageUri ?? ""));
    if (visited.pathname.replace(/\/$/, "") === resourcePath(slug) && visited.search.length <= 400) pageUri += visited.search;
  } catch {
    // pageUri ausente o inválida: queda la canónica.
  }
  const hutk = /^[a-f0-9]{32}$/i.test(text("hutk")) ? text("hutk") : undefined;

  const field = (name: string, value: string): HubSpotField => ({ objectTypeId: "0-1", name, value });
  const required = [field("firstname", firstname), field("lastname", lastname), field("email", email)];
  // Opcionales, como en el formulario genérico: el recurso (no lo escribe el visitante) y los
  // utm_* que traía la URL. Si HubSpot rechaza alguno, se reenvía sin ese campo para no perder el lead.
  const utm = (body.utm && typeof body.utm === "object" ? body.utm : {}) as Record<string, unknown>;
  const optional = [
    ...(resource.ebookIdentifier ? [field(HUBSPOT_RESOURCE_FIELD, resource.ebookIdentifier)] : []),
    ...UTM_FIELDS.flatMap((name) => {
      const value = typeof utm[name] === "string" ? (utm[name] as string).trim().slice(0, MAX_UTM_LENGTH) : "";
      return value ? [field(name, value)] : [];
    }),
  ];

  const submit = (fields: HubSpotField[]) =>
    fetch(`${HUBSPOT_SUBMIT_BASE}/submissions/v3/integration/submit/${config.portalId}/${config.formId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        submittedAt: Date.now(),
        fields,
        context: {
          pageUri,
          pageName: resource.landingTitle ?? resource.title,
          ...(hutk ? { hutk } : {}),
          ...(ip ? { ipAddress: ip } : {}),
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });

  let hubspot: Response;
  try {
    hubspot = await submit([...required, ...optional]);
    if (hubspot.status === 400 && optional.length > 0) {
      const errors = ((await hubspot.clone().json().catch(() => ({}))) as { errors?: HubSpotError[] }).errors ?? [];
      const mentions = (f: HubSpotField) => errors.some((e) => (e.message ?? "").includes(`fields.${f.name}`));
      const rejected = optional.filter(mentions);
      // Solo si TODOS los errores son de campos opcionales: se reenvía sin esos campos.
      if (rejected.length > 0 && errors.every((e) => rejected.some((f) => (e.message ?? "").includes(`fields.${f.name}`)))) {
        console.warn(`[recursos] HubSpot no aceptó ${rejected.map((f) => f.name).join(", ")} en "${slug}"; se reenvía sin ellos.`);
        hubspot = await submit([...required, ...optional.filter((f) => !rejected.includes(f))]);
      }
    }
  } catch {
    console.error(`[recursos] HubSpot no respondió al envío de "${slug}".`);
    return jsonError(502, "hubspot_unreachable");
  }

  if (!hubspot.ok) {
    const detail = (await hubspot.json().catch(() => ({}))) as { errors?: HubSpotError[] };
    const errors = detail.errors ?? [];
    // Sin datos personales en el registro: solo el tipo de error de HubSpot.
    console.error(
      `[recursos] HubSpot rechazó el envío de "${slug}" (${hubspot.status}): ${errors.map((e) => e.errorType).join(", ") || "sin detalle"}`,
    );
    const emailError = errors.find((e) => /EMAIL/i.test(e.errorType ?? ""));
    if (emailError) {
      const blocked = /BLOCKED|FREE/i.test(`${emailError.errorType} ${emailError.message ?? ""}`);
      return jsonError(422, blocked ? "corporate_email" : "invalid_email");
    }
    return jsonError(502, "hubspot_rejected");
  }

  // HubSpot confirmó el envío: recién ahora se emite el enlace firmado al PDF.
  const url = `/api/recursos/descarga?recurso=${encodeURIComponent(slug)}&token=${signDownloadLink(slug)}`;
  return NextResponse.json({ ok: true, url }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const slug = (params.get("recurso") ?? "").slice(0, MAX_FIELD_LENGTH);
  const token = (params.get("token") ?? "").slice(0, 80);

  const resource = getResourceBySlug(slug);
  const gated = GATED_FILES[slug];
  if (!resource || !gated || !resource.gatedDownload) return jsonError(404, "unknown_resource");

  let valid = false;
  try {
    valid = verifyDownloadLink(slug, token);
  } catch (error) {
    const failure = error instanceof GatedFileError ? error : null;
    console.error(`[recursos] No se pudo validar el enlace de "${slug}": ${failure?.message ?? "error"}.`);
    return jsonError(500, "file_unavailable", failure?.reason);
  }
  // Enlace vencido o alterado: de vuelta al formulario para pedirlo otra vez.
  if (!valid) return NextResponse.redirect(new URL(`${resourcePath(slug)}#formulario`, request.url), 303);

  let pdf: Buffer;
  try {
    pdf = await readGatedFile(gated);
  } catch (error) {
    const failure = error instanceof GatedFileError ? error : null;
    console.error(`[recursos] El PDF protegido de "${slug}" no está disponible: ${failure?.message ?? "error al leer el archivo"}.`);
    return jsonError(500, "file_unavailable", failure?.reason);
  }

  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(pdf.length),
      // inline: se abre en el visor del navegador; el botón de descarga del sitio usa el
      // atributo `download` cuando el recurso prefiere bajar el archivo.
      "Content-Disposition": contentDisposition("inline", resource.gatedDownload.downloadName),
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
