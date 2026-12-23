/**
 * ibl.ai auth helper utilities.
 *
 * These are thin wrappers used by IblaiProviders. You can customise the
 * redirect behaviour here without touching the provider component.
 */

import {
  clearCurrentTenantCookie,
  handleTenantSwitch,
  isTenantSwitchInProgress,
} from "@iblai/iblai-js/web-utils";
import config from "./config";
import { SWITCHED_AT } from "./served-platform";
import { signInIfSessionEnded } from "./session-check";
import { currentTenantKey } from "./tenant";

/** What a sign-out removes. The platform stays, so a second refusal goes to the same address. */
const TOKENS = ["axd_token", "axd_token_expires", "dm_token", "dm_token_expires", "edx_jwt_token"];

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

/** Whether a tab is switching platform: it has cleared the session. A join only takes the lock. */
const switchUnderWay = () => isTenantSwitchInProgress() && !localStorage.getItem("userData");

/** Redirect the browser to the ibl.ai Auth SPA for login, or with `logout` to sign out first. */
export async function redirectToAuthSpa(
  redirectTo?: string,
  platformKey = currentTenantKey(),
  logout = false,
  saveRedirect = true,
) {
  if (switchUnderWay()) {
    // The switch brings a session of its own, which a sign-out would end: open again with that one.
    while (switchUnderWay()) await new Promise((done) => setTimeout(done, 500));
    window.location.reload();
    return;
  }
  const redirectOrigin = getRedirectOrigin();
  const path = redirectTo ?? (typeof window !== "undefined" ? here() : "/");

  if (saveRedirect) {
    localStorage.setItem("redirectTo", path);
  }
  if (logout) TOKENS.forEach((key) => localStorage.removeItem(key));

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

/** The landing's guard: appended to the origin, a path like `@evil.example` would leave it. */
export function safeRedirectPath(path: string): string {
  return /^\/(?![/\\])/.test(path) ? path : "/";
}

/** After a refusal: true when the session has ended, and the page is leaving to sign out. */
export function signOutIfEnded(): Promise<boolean> {
  return signInIfSessionEnded(config.dmUrl(), () => {
    void redirectToAuthSpa(undefined, undefined, true);
  });
}

/** Signs in again with no platform: the stored one refused the person. */
export async function signInWithoutPlatform() {
  localStorage.removeItem("tenant");
  localStorage.removeItem("current_tenant");
  clearCurrentTenantCookie();
  await redirectToAuthSpa(undefined, undefined, true);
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
