// From iblai/base. A 401 or 403 can be a refusal or an ended session: the host answers both 401,
// and ibl.ai answers an ended session 403 on some calls (before DM 6.24.1, on most). This read
// answers an ended session 401 on every version, so sign in again only on that.

const CHECK_TIMEOUT_MS = 10_000;

let asking: Promise<boolean> | null = null;

/** One ask for the refusals that arrive together; true when it called `signIn`. */
export function signInIfSessionEnded(dmUrl: string, signIn: () => void): Promise<boolean> {
  asking ??= ask(dmUrl, signIn).finally(() => {
    asking = null;
  });
  return asking;
}

async function ask(dmUrl: string, signIn: () => void): Promise<boolean> {
  const platform = storedPlatform();
  const username = storedUsername();
  if (!platform || !username) return false;
  const token = window.localStorage.getItem("dm_token");
  const status = await fetch(
    `${dmUrl}/api/ai-mentor/orgs/${encodeURIComponent(platform)}/users/${encodeURIComponent(username)}/recently-accessed-mentors/`,
    {
      credentials: "omit",
      headers: token ? { Authorization: `Token ${token}` } : {},
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
    },
  ).then(
    (response) => response.status,
    () => 0,
  );
  if (status !== 401) return false;
  signIn();
  return true;
}

/** `current_tenant` (the SDK's JSON or a bare key), else `tenant`. */
function storedPlatform(): string {
  const raw = window.localStorage.getItem("current_tenant");
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed === "string") return parsed;
      if (
        parsed &&
        typeof parsed === "object" &&
        "key" in parsed &&
        typeof parsed.key === "string"
      ) {
        return parsed.key;
      }
    } catch {
      return raw;
    }
  }
  return window.localStorage.getItem("tenant") ?? "";
}

function storedUsername(): string {
  try {
    const name: unknown = JSON.parse(
      window.localStorage.getItem("userData") ?? "{}",
    )?.user_nicename;
    return typeof name === "string" ? name : "";
  } catch {
    return "";
  }
}
