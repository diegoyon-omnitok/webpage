/**
 * Proveedores de correo gratuitos más comunes en LATAM, Brasil y EE. UU.
 *
 * Se usa en los formularios que piden correo corporativo (p. ej. la descarga de estudios).
 * Es una primera barrera, en el navegador y en el servidor: la regla definitiva es la del
 * propio formulario de HubSpot ("Bloquear proveedores de correo gratuitos"), que mantiene
 * una lista más amplia. Si HubSpot rechaza un dominio que no está aquí, el formulario
 * muestra el mismo mensaje.
 */
const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "hotmail.com",
  "hotmail.es",
  "hotmail.cl",
  "hotmail.com.ar",
  "hotmail.com.mx",
  "hotmail.com.br",
  "hotmail.co",
  "outlook.com",
  "outlook.es",
  "outlook.cl",
  "outlook.com.ar",
  "outlook.com.br",
  "live.com",
  "live.cl",
  "live.com.ar",
  "live.com.mx",
  "msn.com",
  "yahoo.com",
  "yahoo.es",
  "yahoo.cl",
  "yahoo.com.ar",
  "yahoo.com.mx",
  "yahoo.com.br",
  "ymail.com",
  "rocketmail.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "protonmail.com",
  "proton.me",
  "pm.me",
  "gmx.com",
  "gmx.net",
  "mail.com",
  "yandex.com",
  "yandex.ru",
  "zoho.com",
  "tutanota.com",
  "tuta.io",
  "fastmail.com",
  "hey.com",
  "inbox.com",
  "bol.com.br",
  "uol.com.br",
  "terra.com.br",
  "terra.cl",
  "ig.com.br",
  "mail.ru",
  "qq.com",
  "163.com",
  "126.com",
]);

/** Dominio del correo en minúsculas ("" si no tiene arroba). */
export function emailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  return at === -1 ? "" : email.slice(at + 1).trim().toLowerCase();
}

export function isFreeEmail(email: string): boolean {
  return FREE_EMAIL_DOMAINS.has(emailDomain(email));
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
