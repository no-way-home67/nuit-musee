// Small text helpers (port of ai_engine/textutils.py).

const TAG_RE = /<[^>]+>/g;
const BLOCK_BREAK_RE = /<\s*(?:br\s*\/?|\/p|\/li|\/div|\/h[1-6])\s*>/gi;
const AR_DIACRITICS_RE = /[ؐ-ًؚ-ٰٟۖ-ۭ]/g;
const LETTER_HYPHEN_RE = /(?<=\p{L})-(?=\p{L})/gu;
const SPACES_RE = /[ \t  ]+/g;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function unescapeHtml(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

/** Lowercase, remove Latin accents and Arabic diacritics, unify spaces. */
export function normalize(text: string | null | undefined): string {
  if (!text) return "";
  let t = String(text).normalize("NFKD").replace(/\p{M}/gu, "");
  t = t.replace(AR_DIACRITICS_RE, "");
  t = t.replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ـ/g, "").replace(/’/g, "'").replace(/œ/g, "oe");
  t = t.toLowerCase();
  t = t.replace(LETTER_HYPHEN_RE, " ");
  t = t.replace(/_/g, " ");
  return t.replace(SPACES_RE, " ").trim();
}

/** Remove HTML tags/entities, keeping paragraph breaks as newlines. */
export function stripHtml(text: string | null | undefined): string {
  if (!text) return "";
  let t = String(text).replace(BLOCK_BREAK_RE, "\n");
  t = t.replace(TAG_RE, "");
  t = unescapeHtml(t);
  return t
    .split(/\r\n|\r|\n/)
    .map((ln) => ln.replace(SPACES_RE, " ").trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

export function cleanLine(text: string | null | undefined): string {
  return stripHtml(text).replace(/\n/g, " ").replace(SPACES_RE, " ").trim();
}

export function splitLines(text: string | null | undefined): string[] {
  return stripHtml(text)
    .split("\n")
    .map((ln) => ln.trim())
    .filter(Boolean);
}

/** Order-preserving, case-insensitive de-duplication (empty items dropped). */
export function dedupe(items: Iterable<unknown>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    if (typeof item !== "string") continue;
    const key = item.trim().toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      out.push(item.trim());
    }
  }
  return out;
}

export function firstSentences(text: string | null | undefined, count = 2, maxChars = 320): string {
  const flat = cleanLine(text);
  if (!flat) return "";
  const parts = flat.split(/(?<=[.!?])\s+/);
  let out = parts.slice(0, count).join(" ").trim();
  if (out.length > maxChars) out = out.slice(0, maxChars - 1).replace(/[ ,;:]+$/, "") + "…";
  return out;
}

export function truncate(text: string, maxChars: number): string {
  const t = text.trim();
  if (t.length <= maxChars) return t;
  return t.slice(0, maxChars - 1).replace(/[ ,;:.]+$/, "") + "…";
}

/** Parse "1 299,90", "1,299.90", "1.299", "12", "12.5" into a number. */
export function parseNumber(raw: string | null | undefined): number | null {
  if (raw == null) return null;
  let s = String(raw).trim().replace(/[  ]/g, " ");
  if (!s || !/^\d[\d .,]*$/.test(s)) return null;
  s = s.replace(/ /g, "");
  if (s.includes(",") && s.includes(".")) {
    s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (s.includes(",") || s.includes(".")) {
    const sep = s.includes(",") ? "," : ".";
    const at = s.lastIndexOf(sep);
    const head = s.slice(0, at);
    const tail = s.slice(at + 1);
    if (s.split(sep).length - 1 > 1) s = s.split(sep).join("");
    else if (tail.length === 3 && /^\d+$/.test(head) && head.length >= 1 && head.length <= 3 && !head.startsWith("0")) s = head + tail;
    else s = `${head}.${tail}`;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Python-like "{:g}" for the small numbers used here (10.5 -> "10.5", 12.0 -> "12"). */
export function fmtG(n: number): string {
  return String(Number(n.toPrecision(6)));
}
