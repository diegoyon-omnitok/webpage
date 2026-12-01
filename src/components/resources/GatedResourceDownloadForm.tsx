"use client";

/**
 * Formulario de descarga con entrega protegida (estudios con `gatedDownload`).
 *
 * A diferencia de ResourceDownloadForm, el PDF no tiene URL pública: el formulario envía los
 * datos a `POST /api/recursos/descarga`, que los registra en HubSpot desde el servidor y solo
 * si HubSpot confirma el envío devuelve un enlace firmado al archivo (vence en 24 horas).
 * Mientras tanto la descarga sigue bloqueada: un formulario incompleto, un correo personal o
 * un error de envío nunca habilitan el PDF.
 *
 * Campos: Nombre, Apellido y Correo corporativo (firstname, lastname, email), todos obligatorios.
 * Además viajan los utm_* de la URL y, desde el servidor, el recurso (`recurso_descargado`).
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, Download, Loader2 } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { EMAIL_PATTERN, isFreeEmail } from "@/lib/free-email-domains";
import { canonicalRoutes } from "@/lib/markets";
import type { GatedDownloadCopy } from "@/data/resources";

type FieldName = "firstname" | "lastname" | "email";
type Values = Record<FieldName, string>;

const FIELDS: { name: FieldName; label: string; type: string; autoComplete: string; placeholder: string; half?: boolean }[] = [
  { name: "firstname", label: "Nombre", type: "text", autoComplete: "given-name", placeholder: "Tu nombre", half: true },
  { name: "lastname", label: "Apellido", type: "text", autoComplete: "family-name", placeholder: "Tu apellido", half: true },
  { name: "email", label: "Correo corporativo", type: "email", autoComplete: "email", placeholder: "nombre@empresa.com" },
];

const EMPTY: Values = { firstname: "", lastname: "", email: "" };

const UTM_FIELDS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

function readHubSpotCookie(): string | undefined {
  const match = document.cookie.match(/(?:^|;\s*)hubspotutk=([^;]+)/);
  return match?.[1];
}

/** utm_* de la URL actual (solo los presentes), para atribuir la conversión a su campaña. */
function readCampaignParams(): Record<string, string> {
  const params = new URLSearchParams(window.location.search);
  return Object.fromEntries(UTM_FIELDS.flatMap((name) => (params.get(name) ? [[name, params.get(name) as string]] : [])));
}

export default function GatedResourceDownloadForm({
  slug,
  resourceTitle,
  copy,
}: {
  slug: string;
  resourceTitle: string;
  copy: GatedDownloadCopy;
}) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "error" | "ready">("idle");
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const started = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === "ready") successRef.current?.focus();
  }, [status]);

  function validate(v: Values) {
    const next: Partial<Record<FieldName, string>> = {};
    if (!v.firstname.trim()) next.firstname = "Ingresa tu nombre.";
    if (!v.lastname.trim()) next.lastname = "Ingresa tu apellido.";
    const email = v.email.trim();
    if (!email) next.email = copy.corporateEmailMessage;
    else if (!EMAIL_PATTERN.test(email)) next.email = "Revisa el formato del correo.";
    else if (isFreeEmail(email)) next.email = copy.corporateEmailMessage;
    return next;
  }

  function focusFirstInvalid(next: Partial<Record<FieldName, string>>) {
    const first = FIELDS.find((f) => next[f.name]);
    if (first) formRef.current?.querySelector<HTMLInputElement>(`#gated-${first.name}`)?.focus();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending" || status === "ready") return; // sin envíos dobles

    const next = validate(values);
    setErrors(next);
    if (Object.keys(next).length > 0) {
      trackEvent("ebook_form_error", { resource_slug: slug, reason: next.email === copy.corporateEmailMessage ? "corporate_email" : "validation" });
      focusFirstInvalid(next);
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch("/api/recursos/descarga", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          firstname: values.firstname.trim(),
          lastname: values.lastname.trim(),
          email: values.email.trim(),
          hutk: readHubSpotCookie(),
          pageUri: window.location.href,
          utm: readCampaignParams(),
        }),
      });

      const detail = (await response.json().catch(() => ({}))) as { code?: string; url?: string };

      // HubSpot confirmó el envío: el servidor devuelve el enlace firmado al PDF.
      if (response.ok && typeof detail.url === "string" && detail.url.startsWith("/api/recursos/descarga?")) {
        setFileUrl(detail.url);
        setStatus("ready");
        trackEvent("ebook_form_submit", { resource_slug: slug, resource_title: resourceTitle });
        return;
      }

      if (response.status === 422) {
        const message = detail.code === "invalid_email" ? "Revisa el formato del correo." : copy.corporateEmailMessage;
        const fieldErrors = { email: message };
        setErrors(fieldErrors);
        setStatus("idle");
        trackEvent("ebook_form_error", { resource_slug: slug, reason: detail.code ?? "email" });
        focusFirstInvalid(fieldErrors);
        return;
      }
      throw new Error(detail.code ?? `HTTP ${response.status}`);
    } catch (error) {
      setStatus("error");
      trackEvent("ebook_form_error", {
        resource_slug: slug,
        reason: error instanceof Error ? error.message.slice(0, 60) : "network",
      });
    }
  }

  if (status === "ready" && fileUrl) {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="rounded-3xl border border-gray-100 bg-white p-7 shadow-card outline-none lg:p-8"
      >
        <div
          className="inline-flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{ background: "rgba(255,106,170,0.12)", color: "#FF6AAA" }}
          aria-hidden="true"
        >
          <Download size={22} />
        </div>
        <h2 className="mt-5 text-2xl font-bold text-gray-900">{copy.successTitle}</h2>
        <a
          href={fileUrl}
          // "Abrir": el PDF se abre en otra pestaña (visor del navegador). Si no, se descarga.
          {...(copy.openInNewTab ? { target: "_blank", rel: "noopener" } : { download: copy.downloadName })}
          onClick={() => trackEvent("ebook_download", { resource_slug: slug, resource_title: resourceTitle })}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl gradient-brand px-6 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
        >
          {copy.openInNewTab ? <BookOpen size={16} aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}{" "}
          {copy.downloadLabel}
        </a>
        <p className="mt-4 text-sm leading-relaxed text-gray-600">{copy.fileNote}</p>
      </div>
    );
  }

  const inputBase =
    "w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-primary";

  return (
    <div className="rounded-3xl border border-gray-100 bg-white p-7 shadow-card lg:p-8">
      <h2 className="text-xl font-bold text-gray-900">{copy.formTitle}</h2>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        onFocus={() => {
          if (started.current) return;
          started.current = true;
          trackEvent("ebook_form_start", { resource_slug: slug, resource_title: resourceTitle });
        }}
        noValidate
        className="mt-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <div key={field.name} className={field.half ? "sm:col-span-1" : "sm:col-span-2"}>
              <label htmlFor={`gated-${field.name}`} className="mb-1.5 block text-[13px] font-semibold text-gray-700">
                {field.label}
              </label>
              <input
                id={`gated-${field.name}`}
                name={field.name}
                type={field.type}
                required
                autoComplete={field.autoComplete}
                placeholder={field.placeholder}
                value={values[field.name]}
                onChange={(event) => {
                  const value = event.target.value;
                  setValues((prev) => ({ ...prev, [field.name]: value }));
                  if (errors[field.name]) setErrors((prev) => ({ ...prev, [field.name]: undefined }));
                }}
                aria-invalid={errors[field.name] ? true : undefined}
                aria-describedby={errors[field.name] ? `gated-error-${field.name}` : undefined}
                className={`${inputBase} ${errors[field.name] ? "border-red-300 bg-red-50/40" : "border-gray-200"}`}
              />
              {errors[field.name] ? (
                <p id={`gated-error-${field.name}`} className="mt-1.5 text-xs font-medium text-red-600">
                  {errors[field.name]}
                </p>
              ) : null}
            </div>
          ))}
        </div>

        {status === "error" ? (
          <div role="alert" className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            No pudimos enviar tus datos. Vuelve a intentarlo en unos segundos.
          </div>
        ) : null}

        <button
          type="submit"
          disabled={status === "sending"}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl gradient-brand px-6 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {status === "sending" ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Enviando…
            </>
          ) : (
            copy.submitLabel
          )}
        </button>

        <p className="mt-4 text-xs leading-relaxed text-gray-500">
          Al enviar tus datos aceptas nuestra{" "}
          <Link
            href={canonicalRoutes.latam.privacyPolicy}
            className="font-semibold text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary"
          >
            política de privacidad
          </Link>
          .
        </p>
      </form>
    </div>
  );
}
