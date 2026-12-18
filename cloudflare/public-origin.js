// Exact public frontend origins. Do not authorize wildcard subdomains.
export const LEGACY_ORIGIN = "https://tonysigan-rgb.github.io";
export const CUSTOM_ORIGIN = "https://pluffyminis.tonysiganlapok.com";
export const PREVIEW_ORIGIN = "https://pluffyminis.pages.dev";
export const isPublicOrigin = origin => origin === LEGACY_ORIGIN || origin === CUSTOM_ORIGIN;
export function siteForOrigin(origin) {
  if (origin === CUSTOM_ORIGIN) return CUSTOM_ORIGIN + "/";
  if (origin === LEGACY_ORIGIN) return LEGACY_ORIGIN + "/tony-sigan-portfolio/";
  throw new Error("Unapproved return origin");
}
// Called only for public viewer routes; never for Stripe webhooks or creator/admin routes.
// The Pages preview may read public catalogues, but cannot sign in or use checkout.
export function publicCors(req, response, previewRead = false) {
  const origin = req.headers.get("Origin"), headers = new Headers(response.headers);
  if (isPublicOrigin(origin) || (previewRead && req.method === "GET" && origin === PREVIEW_ORIGIN)) {
    headers.set("Access-Control-Allow-Origin", origin);
  } else if (origin) {
    headers.delete("Access-Control-Allow-Origin");
  }
  const vary = headers.get("Vary") || "";
  if (!vary.split(",").some(v => v.trim().toLowerCase() === "origin" || v.trim() === "*")) headers.set("Vary", vary ? vary + ", Origin" : "Origin");
  return new Response(response.body, {status:response.status, statusText:response.statusText, headers});
}
