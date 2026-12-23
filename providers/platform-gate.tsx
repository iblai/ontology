"use client";

/**
 * On a server that serves one platform, holds the console back until the session is in it: a
 * member is switched there, anyone else is signed out. Runs before TenantProvider, which would
 * try to join the person to the platform instead.
 */

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useLazyUserPlatformsQuery } from "@iblai/iblai-js/data-layer";
import { isTenantSwitchInProgress } from "@iblai/iblai-js/web-utils";
import { LoadingScreen } from "@/components/loading-screen";
import { handleLogout, signOutIfEnded, switchPlatform } from "@/lib/iblai/auth-utils";
import { entryTo, fetchServedPlatform, SWITCHED_AT } from "@/lib/iblai/served-platform";
import { currentTenantKey } from "@/lib/iblai/tenant";
import { relaying } from "@/lib/server-address";

const ServedPlatform = createContext<string | null>(null);

/** The one platform this server serves, or null for any. */
export const useServedPlatform = () => useContext(ServedPlatform);

type State = { served: string | null } | { error: string } | null;

export function PlatformGate({ username, children }: { username: string; children: ReactNode }) {
  // Pages hosted elsewhere have a server per platform, so they follow the sign-in.
  const [state, setState] = useState<State>(() => (relaying() ? { served: null } : null));
  const [fetchPlatforms] = useLazyUserPlatformsQuery();

  useEffect(() => {
    if (state) return;
    let left = false;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const enter = async () => {
      const served = await fetchServedPlatform();
      if (left) return;
      if (served === null) return setState({ served });
      // Asked anew: the stored list is as old as the last page load.
      const platforms = await fetchPlatforms({ username }).unwrap();
      if (left) return;
      const entry = entryTo(served, {
        current: currentTenantKey(),
        platforms: platforms.map((p) => p.key),
        switchedAt: Number(sessionStorage.getItem(SWITCHED_AT)),
        now: Date.now(),
      });
      if (entry === "open") return setState({ served });
      if (entry === "logout") return handleLogout(served);
      if (isTenantSwitchInProgress()) {
        // Another tab is switching: look again once it has landed.
        retry = setTimeout(run, 1000);
        return;
      }
      if (entry === "stuck") {
        return setState({
          error: `This server serves “${served}”, and ibl.ai keeps signing you in to “${currentTenantKey()}”.`,
        });
      }
      sessionStorage.setItem(SWITCHED_AT, String(Date.now()));
      // The SDK does not switch to the platform `tenant` already names.
      localStorage.removeItem("tenant");
      await switchPlatform(served, true);
    };

    const run = () => {
      enter().catch(async (error: unknown) => {
        const { status, message } = (error ?? {}) as { status?: unknown; message?: unknown };
        // An ended session: the loading screen stays while the page leaves to sign out.
        if (status === 401 || (status === 403 && (await signOutIfEnded()))) return;
        if (left) return;
        setState({
          error: typeof message === "string" ? message : "ibl.ai did not list your platforms.",
        });
      });
    };
    run();
    return () => {
      left = true;
      clearTimeout(retry);
    };
  }, [state, fetchPlatforms, username]);

  if (!state) return <LoadingScreen />;
  if ("error" in state) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <p role="alert" className="text-destructive max-w-md text-sm">
          {state.error}
        </p>
      </div>
    );
  }
  return <ServedPlatform.Provider value={state.served}>{children}</ServedPlatform.Provider>;
}
