import { md5 } from "js-md5";

export type DeviceBrand = "hikvision" | "hifocus" | "cpplus" | "frigate" | "go2rtc" | "generic";

/** Turns "192.168.1.10", "1.2.3.4:8080" or a full URL into a base URL without trailing slash. */
export function deviceBaseUrl(address: string) {
  const trimmed = address.trim().replace(/\/$/, "");
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

function digestHeader(challenge: string, method: string, url: URL, user: string, pass: string) {
  const field = (name: string) => new RegExp(`${name}="?([^",]+)"?`, "i").exec(challenge)?.[1] ?? "";
  const realm = field("realm");
  const nonce = field("nonce");
  const opaque = field("opaque");
  const qop = field("qop").split(",")[0]?.trim() ?? "";
  const uri = url.pathname + url.search;
  const ha1 = md5(`${user}:${realm}:${pass}`);
  const ha2 = md5(`${method}:${uri}`);
  const nc = "00000001";
  const cnonce = md5(String(Date.now())).slice(0, 16);
  const response = qop ? md5(`${ha1}:${nonce}:${nc}:${cnonce}:${qop}:${ha2}`) : md5(`${ha1}:${nonce}:${ha2}`);
  let header = `Digest username="${user}", realm="${realm}", nonce="${nonce}", uri="${uri}", response="${response}"`;
  if (qop) header += `, qop=${qop}, nc=${nc}, cnonce="${cnonce}"`;
  if (opaque) header += `, opaque="${opaque}"`;
  return header;
}

/** GET with automatic Basic or Digest authentication (Hikvision, HiFocus and CP Plus use Digest). */
export async function deviceFetch(target: string, user: string | null, pass: string | null, timeoutMs = 8000) {
  const url = new URL(target);
  const first = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: "manual" });
  if (first.status !== 401 || !user) return first;
  const challenge = first.headers.get("www-authenticate") ?? "";
  const authorization = /^digest/i.test(challenge)
    ? digestHeader(challenge, "GET", url, user, pass ?? "")
    : `Basic ${btoa(`${user}:${pass ?? ""}`)}`;
  return fetch(url, { headers: { Authorization: authorization }, signal: AbortSignal.timeout(timeoutMs), redirect: "manual" });
}

export function snapshotPath(brand: string, channel: number) {
  if (brand === "hikvision" || brand === "hifocus") return `/ISAPI/Streaming/channels/${channel}01/picture`;
  if (brand === "cpplus") return `/cgi-bin/snapshot.cgi?channel=${channel}`;
  return null;
}

export async function discoverChannelCount(brand: string, base: string, user: string | null, pass: string | null) {
  try {
    if (brand === "hikvision" || brand === "hifocus") {
      const response = await deviceFetch(`${base}/ISAPI/ContentMgmt/InputProxy/channels`, user, pass);
      if (!response.ok) return null;
      const count = ((await response.text()).match(/<InputProxyChannel[\s>]/g) ?? []).length;
      return count || null;
    }
    if (brand === "cpplus") {
      const response = await deviceFetch(`${base}/cgi-bin/magicBox.cgi?action=getProductDefinition&name=MaxRemoteInputChannels`, user, pass);
      if (!response.ok) return null;
      const count = Number(/=(\d+)/.exec(await response.text())?.[1] ?? 0);
      return count || null;
    }
  } catch {
    return null;
  }
  return null;
}

export async function imageAsDataUrl(response: Response) {
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || !type.startsWith("image/")) {
    throw new Error(response.status === 401 ? "Camera login failed. Check the username and password." : `Camera returned HTTP ${response.status}`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > 8000000) throw new Error("Snapshot is larger than 8 MB");
  let binary = "";
  for (let index = 0; index < bytes.length; index += 8192) binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
  return `data:${type.split(";")[0]};base64,${btoa(binary)}`;
}
