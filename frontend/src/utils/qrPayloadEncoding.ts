/**
 * Pure QR payload encoders/decoders following ZXing WIFI:, IETF RFC 2426 (vCard 3.0),
 * IETF RFC 5545 (iCalendar VEVENT), and clean wallet address validation for USDT.
 */

export function escapeWifiField(value: string): string {
  return String(value ?? "").replace(/([\\;,:"])/g, "\\$1");
}

export function unescapeWifiField(value: string): string {
  return String(value ?? "").replace(/\\([\\;,:"])/g, "$1");
}

export function parseWifiPayload(str: string): {
  ssid: string;
  pass: string;
  type: string;
  hidden: boolean;
} {
  // Strip leading WIFI: prefix first so the first key (typically T:) matches reliably
  const body = String(str ?? "").trim().replace(/^wifi:/i, "");
  const getField = (prefix: string) => {
    const match = body.match(new RegExp(`(?:^|;)${prefix}:((?:[^;\\\\]|\\\\.)*)`, "i"));
    if (!match) return "";
    const unquoted = match[1].replace(/^"(.*)"$/, "$1");
    return unescapeWifiField(unquoted);
  };
  return {
    ssid: getField("S"),
    pass: getField("P"),
    type: getField("T") || "WPA",
    hidden: getField("H").toLowerCase() === "true",
  };
}

export function buildWifiPayload(data: {
  type: string;
  ssid: string;
  pass: string;
  hidden: boolean;
}): string {
  const safeType = data.type || "WPA";
  const safeSsid = escapeWifiField(data.ssid || "");
  const safePass = safeType === "nopass" ? "" : escapeWifiField(data.pass || "");
  return `WIFI:T:${safeType};S:${safeSsid};P:${safePass};H:${Boolean(data.hidden)};;`;
}

/**
 * Splits a string on an unescaped delimiter using a single-pass character loop
 * so trailing escaped backslashes (e.g. `Company\\;Title`) are never misclassified.
 */
export function splitUnescaped(value: string, delimiter: string = ";"): string[] {
  const parts: string[] = [];
  let current = "";
  let escaped = false;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (escaped) {
      current += "\\" + ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      continue;
    }
    if (ch === delimiter) {
      parts.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  if (escaped) current += "\\";
  parts.push(current);
  return parts;
}

export function escapeVCardField(value: string): string {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/([\\;,])/g, "\\$1")
    .replace(/\n/g, "\\n");
}

export function unescapeVCardField(value: string): string {
  let out = "";
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === "\\" && i + 1 < value.length) {
      const next = value[i + 1];
      if (next === "n" || next === "N") {
        out += "\n";
        i++;
        continue;
      }
      if (next === "\\" || next === ";" || next === ",") {
        out += next;
        i++;
        continue;
      }
    }
    out += ch;
  }
  return out;
}

export function escapeIcalText(value: string): string {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/([\\;,])/g, "\\$1")
    .replace(/\n/g, "\\n");
}

export function unescapeIcalText(value: string): string {
  return unescapeVCardField(value);
}

/**
 * Normalizes `<input type="datetime-local">` (`YYYY-MM-DDTHH:MM` or `YYYY-MM-DDTHH:MM:SS`)
 * into a floating local 15-character RFC 5545 timestamp (`YYYYMMDDTHHMMSS`) without `Z`.
 */
export function normalizeIcalLocalDateTime(val: string): string {
  const m = String(val ?? "")
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return "";
  const [, yyyy, mm, dd, hh, min, sec = "00"] = m;
  return `${yyyy}${mm}${dd}T${hh}${min}${sec}`;
}

export function formatIcalDateTimeForInput(val: string): string {
  const clean = String(val ?? "").trim().replace(/Z$/i, "");
  const m = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?$/);
  if (!m) return "";
  const [, yyyy, mm, dd, hh, min, sec] = m;
  if (sec && sec !== "00") {
    return `${yyyy}-${mm}-${dd}T${hh}:${min}:${sec}`;
  }
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function buildEventIcal(data: {
  title: string;
  loc: string;
  desc: string;
  start: string;
  end: string;
}): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GenerateCustomQR//EN",
    "BEGIN:VEVENT",
    `SUMMARY:${escapeIcalText(data.title || "")}`,
    `LOCATION:${escapeIcalText(data.loc || "")}`,
  ];
  if (data.desc && data.desc.trim()) {
    lines.push(`DESCRIPTION:${escapeIcalText(data.desc)}`);
  }
  lines.push(
    `DTSTART:${normalizeIcalLocalDateTime(data.start)}`,
    `DTEND:${normalizeIcalLocalDateTime(data.end)}`,
    "END:VEVENT",
    "END:VCALENDAR"
  );
  return lines.join("\r\n");
}

export function parseEventIcal(str: string): {
  title: string;
  loc: string;
  desc: string;
  start: string;
  end: string;
} {
  const unfolded = String(str ?? "").replace(/\r?\n[ \t]/g, "");
  const getField = (prefix: string) => {
    const match = unfolded.match(new RegExp(`^${prefix}(?:;[^:]*)?:([^\\r\\n]*)`, "mi"));
    return match ? match[1].trim() : "";
  };
  return {
    title: unescapeIcalText(getField("SUMMARY")),
    loc: unescapeIcalText(getField("LOCATION")),
    desc: unescapeIcalText(getField("DESCRIPTION")),
    start: formatIcalDateTimeForInput(getField("DTSTART")),
    end: formatIcalDateTimeForInput(getField("DTEND")),
  };
}

export type UsdtNetwork = "TRC-20" | "ERC-20" | "Solana";

export function validateUsdtAddress(address: string, network: UsdtNetwork): boolean {
  const addr = String(address ?? "").trim();
  if (!addr) return false;
  if (network === "TRC-20") return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(addr);
  if (network === "ERC-20") return /^0x[a-fA-F0-9]{40}$/.test(addr);
  if (network === "Solana") return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr) && !addr.startsWith("0x");
  return false;
}

export function detectUsdtNetworkFromAddress(address: string): UsdtNetwork | null {
  const addr = String(address ?? "").trim();
  if (/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(addr)) return "TRC-20";
  if (/^0x[a-fA-F0-9]{40}$/.test(addr)) return "ERC-20";
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr)) return "Solana";
  return null;
}
