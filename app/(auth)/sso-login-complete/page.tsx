"use client";

import { Suspense } from "react";
import { SsoLogin } from "@iblai/iblai-js/web-containers/next";
import { safeRedirectPath, SIGNED_IN_AT } from "@/lib/iblai/auth-utils";

/**
 * SSO Login Complete page.
 *
 * The Auth SPA redirects here after successful authentication with
 * user tokens in the query string. The SsoLogin component parses them,
 * stores them in localStorage, and redirects to the saved return path.
 */
export default function SsoLoginCompletePage() {
  return (
    <Suspense fallback={<div>Completing login…</div>}>
      <SsoLogin
        localStorageKeys={{
          CURRENT_TENANT: "current_tenant",
          USER_DATA: "userData",
          TENANTS: "tenants",
          AXD_TOKEN: "axd_token",
          AXD_TOKEN_EXPIRES: "axd_token_expires",
          DM_TOKEN: "dm_token",
          DM_TOKEN_EXPIRES: "dm_token_expires",
          EDX_TOKEN_KEY: "edx_jwt_token",
        }}
        redirectPathKey="redirectTo"
        defaultRedirectPath="/"
        onLoginSuccess={() => sessionStorage.setItem(SIGNED_IN_AT, String(Date.now()))}
        resolveRedirectPath={safeRedirectPath}
      />
    </Suspense>
  );
}
