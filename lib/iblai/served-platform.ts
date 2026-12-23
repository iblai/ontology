// What a session does on a server that serves one platform (ONTOLOGY_PLATFORM).

/** sessionStorage: when this tab last switched to the served platform. */
export const SWITCHED_AT = "ontology_switched_at";

/** A second switch within this time means the first did not hold. */
export const SWITCH_AGAIN_MS = 60_000;

export type Entry = "open" | "switch" | "logout" | "stuck";

/** Whether the session opens, moves to the served platform, or is signed out of it. */
export function entryTo(
  served: string,
  session: { current: string; platforms: string[]; switchedAt: number; now: number },
): Entry {
  if (!session.platforms.includes(served)) return "logout";
  if (session.current === served) return "open";
  return session.now - session.switchedAt < SWITCH_AGAIN_MS ? "stuck" : "switch";
}

/** The platform the server names, or null for any. Throws the server's own words when it refuses. */
export async function fetchServedPlatform(): Promise<string | null> {
  const response = await fetch("/api/host/platform", { cache: "no-store" });
  const body = (await response.json().catch(() => null)) as {
    platform?: string | null;
    error?: string;
  } | null;
  if (!response.ok || body?.platform === undefined) {
    throw new Error(body?.error ?? `The server did not name its platform (${response.status}).`);
  }
  return body.platform;
}
