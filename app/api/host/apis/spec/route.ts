// An OpenAPI document fetched by the host, as endpoints to choose from.

import { parse } from "yaml";
import { apiAddress } from "@/lib/host/address";
import {
  askForSpec,
  endpointsFromSpec,
  specHeader,
  specToken,
  type SpecMiss,
} from "@/lib/host/apis";
import { fail, HostError, json } from "@/lib/host/errors";
import { readEnv } from "@/lib/host/files";
import { asConsole } from "@/lib/host/guard";
import type { HostSpec } from "@/lib/host/types";
import { oauthInput, optionalText, readBody, text } from "../../body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CAP = 2 * 1024 * 1024;

const said = (miss: SpecMiss) =>
  "status" in miss ? `answered ${miss.status}` : `did not answer (${miss.reason})`;

export async function POST(request: Request) {
  try {
    return await asConsole(request, async () => {
      const body = await readBody(request);
      const url = text(body, "url").trim();
      // ponytail: the name is resolved again by fetch; pin the checked address if rebinding matters.
      await apiAddress(url);
      const auth = optionalText(body, "authHeader");
      const baseUrl = optionalText(body, "baseUrl");
      const oauth = oauthInput(body);
      const env = auth.trim() ? await readEnv() : {};
      // With OAuth, a header given beside it is a second key, sent with the token.
      const keyed = specHeader(url, baseUrl, auth, env);
      const signed = oauth ? await specToken(url, baseUrl, oauth) : null;
      const headers = { ...keyed.headers, ...signed?.headers };
      const withheld = keyed.withheld || Boolean(signed?.withheld);
      const secrets = Object.values(headers).filter(Boolean);
      const get = async (sent: Record<string, string>): Promise<Response | SpecMiss> => {
        try {
          const answer = await fetch(url, {
            headers: sent,
            redirect: "error",
            signal: AbortSignal.timeout(10_000),
          });
          if (answer.ok) return answer;
          await answer.body?.cancel();
          return { status: answer.status };
        } catch (error) {
          const cause =
            error instanceof Error && error.cause instanceof Error ? error.cause : error;
          const reason = cause instanceof Error ? cause.message : String(cause);
          // An invalid header value is quoted in fetch's own words.
          return {
            reason: secrets.reduce((r, secret) => r.replaceAll(secret, "********"), reason),
          };
        }
      };
      // With the auth header three times, then once without it.
      const { got, withAuth } = await askForSpec(get, headers);
      if (!(got instanceof Response)) {
        if (withAuth) {
          const tried = `${said(withAuth)} with the auth header, tried three times`;
          throw new HostError(400, `${url} ${tried}, and ${said(got)} without it.`);
        }
        if ("reason" in got) throw new HostError(400, `${url} did not answer: ${got.reason}`);
        const denied = got.status === 401 || got.status === 403;
        // Why no credential went with a request that was refused for want of one.
        let why = "";
        if (denied && withheld) why = " The auth header is sent only to the API’s own address.";
        else if (denied && oauth && oauth.grant === "refresh_token") {
          why = " With a refresh token, Fetch Spec sends no token, so none is spent before a save.";
        }
        throw new HostError(400, `${url} answered ${got.status}.${why}`);
      }
      const source = await readCapped(got);
      let document: unknown;
      try {
        document = JSON.parse(source);
      } catch {
        try {
          document = parse(source);
        } catch {
          throw new HostError(400, "The document is neither JSON nor YAML.");
        }
      }
      const spec: HostSpec = endpointsFromSpec(document);
      return json(withAuth ? { ...spec, withoutAuth: `${url} ${said(withAuth)}` } : spec);
    });
  } catch (error) {
    return fail(error);
  }
}

async function readCapped(answer: Response): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = answer.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > CAP) {
      await reader.cancel();
      throw new HostError(400, "The document is larger than 2 MB.");
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}
