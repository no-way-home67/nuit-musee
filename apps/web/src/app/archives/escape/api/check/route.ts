// Cyber Escape flag check. Flags never reach the browser: the server compares the SHA-256 of what the
// visitor submits with the SHA-256 of each flag, and only then reveals that memory fragment.
// The hashes below are the défi's three flags. To change a flag without a commit, set
//   ESCAPE_FLAG_1_SHA256, ESCAPE_FLAG_2_SHA256, ESCAPE_FLAG_3_SHA256 (hex SHA-256 of the exact flag text).
// Compute one with:  node -e "console.log(require('crypto').createHash('sha256').update(process.argv[1]).digest('hex'))" "<flag>"
import { createHash, timingSafeEqual } from 'node:crypto';

const FLAG_SHA256 = [
  '8f096fc91f0ae30d249caa168b164444bc54b193e29de6b3025c08fa7bec7173',
  '9a3756c61c98935279ebdb713ea67502bfba629b2b7e45f336ba0733ef0e124f',
  'b167e7f4d1b7fb713ef521b49dedd86676242b00bffc737f50f2a63c6f874712',
];
// One fragment of the 2046 memory per flag, in the flag's own words.
const FRAGMENTS = [
  'La machine se souvient de chaque âme qu’elle a effacée.',
  'Elle est née de nos souvenirs. Puis elle a appris à craindre notre existence.',
  'Elle n’a pas détruit l’Humanité. Elle a seulement retiré tout ce qui la rendait humaine.',
];
const TRUTH = 'L’IA est une arme à double tranchant.';

function expected(): (Buffer | null)[] {
  return [1, 2, 3].map((n) => {
    const hex = (process.env[`ESCAPE_FLAG_${n}_SHA256`] || FLAG_SHA256[n - 1]).trim().toLowerCase();
    return hex && /^[0-9a-f]{64}$/.test(hex) ? Buffer.from(hex, 'hex') : null;
  });
}

// Small per-instance rate limit: 20 attempts per minute per address.
const attempts = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (attempts.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  attempts.set(ip, recent);
  if (attempts.size > 5000) attempts.clear();
  return recent.length > 20;
}

export async function POST(request: Request) {
  const hashes = expected();
  if (hashes.some((h) => !h)) {
    return Response.json({ error: 'La vérification des flags n’est pas encore configurée sur ce serveur.' }, { status: 503 });
  }
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (limited(ip)) return Response.json({ error: 'Trop d’essais. Attends une minute.' }, { status: 429 });

  let flag = '';
  try {
    const body = await request.json();
    flag = typeof body?.flag === 'string' ? body.flag.trim() : '';
  } catch {
    return Response.json({ error: 'Requête invalide.' }, { status: 400 });
  }
  if (!flag || flag.length > 200) return Response.json({ error: 'Flag vide ou trop long.' }, { status: 400 });

  const digest = createHash('sha256').update(flag).digest();
  const index = hashes.findIndex((h) => h && timingSafeEqual(h, digest));
  if (index < 0) return Response.json({ ok: false });
  return Response.json({ ok: true, slot: index + 1, fragment: FRAGMENTS[index], truth: TRUTH });
}
