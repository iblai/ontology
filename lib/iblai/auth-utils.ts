/**
 * ibl.ai auth helper utilities.
 *
 * These are thin wrappers used by IblaiProviders. You can customise the
 * redirect behaviour here without touching the provider component.
 */

import { clearCurrentTenantCookie, handleTenantSwitch } from "@iblai/iblai-js/web-utils";
import config from "./config";
import { SWITCHED_AT } from "./served-platform";
import { signInIfSessionEnded } from "./session-check";
import { currentTenantKey } from "./tenant";

/** When a sign-in last landed in this tab. */
export const SIGNED_IN_AT = "ontology_signed_in_at";
/** A session refused this soon after a sign-in is not cured by renewing it. */
export const REFUSED_AGAIN_MS = 60_000;

/** Check if running inside a Tauri app. */
export function isTauri(): boolean {
  if (typeof window === "undefined") return false;
  return "__TAURI_INTERNALS__" in window || "__TAURI__" in window;
}

/** Check if running inside a Tauri mobile app (iOS/Android). */
export function isTauriMobile(): boolean {
  if (!isTauri()) return false;
  return /android|iphone|ipad|ipod/i.test(navigator.userAgent);
}

/** Get the redirect origin for the Auth SPA.
 *  - Mobile Tauri: custom scheme (e.g. `iblai-skills://`)
 *  - Desktop Tauri / Web: window.location.origin
 */
function getRedirectOrigin(): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  if (isTauriMobile()) {
    const scheme = config.tauriCustomScheme();
    if (scheme) return `${scheme}://`;
  }
  return origin;
}

/** The page to come back to, with its query. */
const here = () => `${window.location.pathname}${window.location.search}`;

/** Redirect the browser to the ibl.ai Auth SPA for login. */
export async function redirectToAuthSpa(
  redirectTo?: string,
  platformKey?: string,
  logout?: boolean,
  saveRedirect?: boolean,
) {
  const redirectOrigin = getRedirectOrigin();
  const path = redirectTo ?? (typeof window !== "undefined" ? here() : "/");

  if (saveRedirect) {
    localStorage.setItem("redirectTo", path);
  }

  let authUrl = `${config.authUrl()}/login?app=custom&redirect-to=${redirectOrigin}`;
  // With no platform the Auth SPA picks the user's own.
  if (platformKey) authUrl += `&tenant=${encodeURIComponent(platformKey)}`;
  if (logout) authUrl += "&logout=1";

  // All platforms (web, desktop Tauri, mobile Tauri): navigate the window
  // to the Auth SPA.  On desktop Tauri the auth page loads in-app, and
  // the Rust on_navigation filter opens OAuth providers (Google, Apple)
  // in a popup window automatically.
  window.location.href = authUrl;
}

/** Where an ended session is renewed: the Auth SPA mints new tokens, or shows its form. */
export function tokenRefreshUrl(): string {
  const params = new URLSearchParams({
    "redirect-to": getRedirectOrigin(),
    "redirect-path": here(),
  });
  const platform = currentTenantKey();
  if (platform) params.set("tenant", platform);
  return `${config.authUrl()}/login/complete?${params}`;
}

/** The landing's guard: appended to the origin, a path like `@evil.example` would leave it. */
export function safeRedirectPath(path: string): string {
  return /^\/(?![/\\])/.test(path) ? path : "/";
}

/** Renews an ended session and returns to this page. */
export function renewSession(): void {
  // Refused right after a sign-in: renewing again would loop, so sign out.
  if (Date.now() - Number(sessionStorage.getItem(SIGNED_IN_AT)) < REFUSED_AGAIN_MS) {
    void redirectToAuthSpa(undefined, undefined, true, true);
    return;
  }
  // The landing would prefer a path left here to this page's.
  localStorage.removeItem("redirectTo");
  window.location.href = tokenRefreshUrl();
}

/** Whether a stored token is past its date. */
function sessionExpired(): boolean {
  return ["axd_token_expires", "dm_token_expires"].some((key) => {
    const date = localStorage.getItem(key);
    return !!date && new Date(date) <= new Date();
  });
}

/** After a refusal: true when the session has ended, and the page is leaving to renew it. */
export async function renewIfEnded(): Promise<boolean> {
  if (!sessionExpired()) return signInIfSessionEnded(config.dmUrl(), renewSession);
  renewSession();
  return true;
}

/** The redirect given to the SDK, which would sign an ended session out: here it is renewed. */
export async function leaveForSignIn(...args: Parameters<typeof redirectToAuthSpa>) {
  const [, , logout] = args;
  if (logout && (await renewIfEnded())) return;
  await redirectToAuthSpa(...args);
}

/** Handle logout: clear state and redirect to the Auth SPA logout page, for `tenant`'s sign-in. */
export function handleLogout(tenant = currentTenantKey()) {
  const redirectOrigin = getRedirectOrigin();
  localStorage.clear();
  sessionStorage.removeItem(SWITCHED_AT);
  let url = `${config.authUrl()}/logout?redirect-to=${redirectOrigin}`;
  if (tenant) url += `&tenant=${encodeURIComponent(tenant)}`;
  window.location.href = url;
}

/** Switch to another platform: the SDK clears storage and signs in again through /login/complete. */
export async function switchPlatform(key: string, saveRedirect = false) {
  await handleTenantSwitch(key, {
    authUrl: config.authUrl(),
    redirectPathStorageKey: "redirectTo",
    saveRedirect,
    clearCurrentTenantCookie,
  });
}
