// The one platform this server serves, or null for any. No sign-in: the console asks before it
// opens, so that it can switch the session there.

import { ownPlatform } from "@/lib/host/env";
import { fail, json } from "@/lib/host/errors";
import type { HostPlatform } from "@/lib/host/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  try {
    const answer: HostPlatform = { platform: ownPlatform() };
    return json(answer);
  } catch (error) {
    return fail(error);
  }
}
