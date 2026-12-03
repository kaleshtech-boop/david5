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
  // Some cameras answer 403 instead of 401 to a request without login; retry with the login either way.
  if ((first.status !== 401 && first.status !== 403) || !user) return first;
  const challenge = first.headers.get("www-authenticate") ?? "";
  const authorization = /^digest/i.test(challenge)
    ? digestHeader(challenge, "GET", url, user, pass ?? "")
    : `Basic ${btoa(`${user}:${pass ?? ""}`)}`;
  return fetch(url, { headers: { Authorization: authorization }, signal: AbortSignal.timeout(timeoutMs), redirect: "manual" });
}

/** Like deviceFetch, but the timeout only covers connecting, so a never-ending video body keeps flowing. */
export async function deviceStream(target: string, user: string | null, pass: string | null, abort: AbortSignal, connectMs = 10000) {
  const url = new URL(target);
  const open = async (headers: Record<string, string>) => {
    const controller = new AbortController();
    const stop = () => controller.abort();
    abort.addEventListener("abort", stop, { once: true });
    const timer = setTimeout(stop, connectMs);
    try {
      return await fetch(url, { headers, signal: controller.signal, redirect: "manual" });
    } finally {
      clearTimeout(timer);
    }
  };
  const first = await open({});
  // Some cameras answer 403 instead of 401 to a request without login; retry with the login either way.
  if ((first.status !== 401 && first.status !== 403) || !user) return first;
  await first.body?.cancel();
  const challenge = first.headers.get("www-authenticate") ?? "";
  const authorization = /^digest/i.test(challenge)
    ? digestHeader(challenge, "GET", url, user, pass ?? "")
    : `Basic ${btoa(`${user}:${pass ?? ""}`)}`;
  return open({ Authorization: authorization });
}

/** Continuous MJPEG video path per brand (the device's sub stream must be set to MJPEG). */
export function mjpegPath(brand: string, channel: number) {
  if (brand === "hikvision" || brand === "hifocus") return `/ISAPI/Streaming/channels/${channel}02/httpPreview`;
  if (brand === "cpplus") return `/cgi-bin/mjpg/video.cgi?channel=${channel}&subtype=1`;
  return null;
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

async function sha1Base64(bytes: Uint8Array<ArrayBuffer>) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-1", bytes));
  return btoa(String.fromCharCode(...digest));
}

/** ONVIF WS-Security UsernameToken (PasswordDigest = Base64(SHA1(nonce + created + password))). */
export async function onvifSecurityHeader(user: string, pass: string, nonce: Uint8Array<ArrayBuffer>, created: string) {
  const tail = new TextEncoder().encode(created + pass);
  const joined = new Uint8Array(nonce.length + tail.length);
  joined.set(nonce);
  joined.set(tail, nonce.length);
  const digest = await sha1Base64(joined);
  const nonceText = btoa(String.fromCharCode(...nonce));
  return `<s:Header><Security s:mustUnderstand="1" xmlns="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd"><UsernameToken><Username>${user}</Username><Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordDigest">${digest}</Password><Nonce EncodingType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary">${nonceText}</Nonce><Created xmlns="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd">${created}</Created></UsernameToken></Security></s:Header>`;
}

async function onvifCall(url: string, user: string, pass: string, body: string) {
  const header = await onvifSecurityHeader(user, pass, crypto.getRandomValues(new Uint8Array(16)), new Date().toISOString());
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/soap+xml; charset=utf-8" },
    body: `<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope">${header}<s:Body>${body}</s:Body></s:Envelope>`,
    signal: AbortSignal.timeout(8000),
  });
  const text = await response.text();
  if (/NotAuthorized|not authorized/i.test(text)) throw new Error("Camera login failed. Check the username and password.");
  return text;
}

const onvifSnapshotCache = new Map<string, string>();

/** Picks the main video profile of a recorder channel (NVRs list one or more profiles per channel). */
export function pickOnvifProfile(tokens: string[], channel: number) {
  const numbered = tokens.filter((token) => new RegExp(`ch0*${channel}(?!\\d)`, "i").test(token));
  if (numbered.length) return numbered[0];
  return tokens[channel - 1] ?? (channel === 1 ? tokens[0] : undefined);
}

async function onvifProfileToken(base: string, user: string | null, pass: string | null, channel = 1) {
  const media = `${base}/onvif/media_service`;
  const profiles = await onvifCall(media, user ?? "", pass ?? "", '<GetProfiles xmlns="http://www.onvif.org/ver10/media/wsdl"/>');
  const tokens = [...profiles.matchAll(/<[^>]*Profiles[^>]*\stoken="([^"]+)"/g)].map((match) => match[1]!);
  const token = pickOnvifProfile(tokens, channel);
  if (!token) throw new Error("Camera did not report any video profile");
  return { media, token };
}

/** Discovers the camera's RTSP video address through standard ONVIF. */
export async function onvifStreamUrl(base: string, user: string | null, pass: string | null) {
  const { media, token } = await onvifProfileToken(base, user, pass);
  const reply = await onvifCall(media, user ?? "", pass ?? "", `<GetStreamUri xmlns="http://www.onvif.org/ver10/media/wsdl"><StreamSetup><Stream xmlns="http://www.onvif.org/ver10/schema">RTP-Unicast</Stream><Transport xmlns="http://www.onvif.org/ver10/schema"><Protocol>RTSP</Protocol></Transport></StreamSetup><ProfileToken>${token}</ProfileToken></GetStreamUri>`);
  const found = /<[^>]*Uri>([^<]+)<\/[^>]*Uri>/.exec(reply)?.[1]?.replace(/&amp;/g, "&");
  if (!found) throw new Error("Camera does not offer ONVIF video");
  return found;
}

/** Sends a go2rtc management request without exposing its login to the browser. */
export async function go2rtcRequest(base: string, user: string | null, pass: string | null, path: string, params: URLSearchParams, method = "GET") {
  const headers: Record<string, string> = {};
  if (user) headers["Authorization"] = `Basic ${btoa(`${user}:${pass ?? ""}`)}`;
  return fetch(`${deviceBaseUrl(base)}${path}?${params}`, {
    method,
    headers,
    signal: AbortSignal.timeout(25000),
    redirect: "manual",
  });
}

/** Finds the camera's picture address through the standard ONVIF protocol (works for most brands). */
export async function onvifSnapshotUrl(base: string, user: string | null, pass: string | null, channel = 1) {
  const key = `${base}|${user ?? ""}|${channel}`;
  const cached = onvifSnapshotCache.get(key);
  if (cached) return cached;
  const { media, token } = await onvifProfileToken(base, user, pass, channel);
  const reply = await onvifCall(media, user ?? "", pass ?? "", `<GetSnapshotUri xmlns="http://www.onvif.org/ver10/media/wsdl"><ProfileToken>${token}</ProfileToken></GetSnapshotUri>`);
  const found = /<[^>]*Uri>([^<]+)<\/[^>]*Uri>/.exec(reply)?.[1]?.replace(/&amp;/g, "&");
  if (!found) throw new Error("Camera does not offer ONVIF snapshots");
  // Cameras often report their private address; keep the public one we reached them on.
  const reported = new URL(found);
  const reachable = new URL(base);
  reported.protocol = reachable.protocol;
  reported.host = reachable.host;
  onvifSnapshotCache.set(key, reported.toString());
  return reported.toString();
}

/** Recorders often answer ONVIF on a second port (8000 on HiFocus/Hikvision clones), so try the saved address first, then that port. */
export async function onvifSnapshotAnyPort(base: string, user: string | null, pass: string | null, channel: number) {
  const alternate = new URL(base);
  alternate.protocol = "http:";
  alternate.port = "8000";
  let lastError: unknown;
  for (const candidate of [base, alternate.origin]) {
    try {
      return await onvifSnapshotUrl(candidate, user, pass, channel);
    } catch (caught) {
      lastError = caught;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Recorder does not offer ONVIF pictures");
}
