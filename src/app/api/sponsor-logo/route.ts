import { NextRequest, NextResponse } from 'next/server';

// In-memory cache: domain → { buffer, contentType, timestamp }
const logoCache = new Map<string, { buffer: Buffer; contentType: string; ts: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Logo sources — Google Favicon is most reliable from this server
const SOURCES: ((domain: string) => string)[] = [
  (d) => `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${d}&size=128`,
  (d) => `https://logo.clearbit.com/${d}`,
  (d) => `https://cdn.brandfetch.io/${d}/w/128/h/128/icon`,
];

export async function GET(req: NextRequest) {
  const domain = req.nextUrl.searchParams.get('domain');
  if (!domain) {
    return NextResponse.json({ error: 'domain query param required' }, { status: 400 });
  }

  // Check cache
  const cached = logoCache.get(domain);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return new NextResponse(cached.buffer, {
      headers: {
        'Content-Type': cached.contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        'Content-Length': String(cached.buffer.length),
      },
    });
  }

  // Try each source
  for (const makeUrl of SOURCES) {
    try {
      const url = makeUrl(domain);
      const res = await fetch(url, {
        signal: AbortSignal.timeout(5000),
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LogoProxy/1.0)',
        },
      });

      if (!res.ok) continue;

      const contentType = res.headers.get('content-type') || '';
      // Only accept image types
      if (!contentType.startsWith('image/')) continue;

      const arrayBuf = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);

      // Skip tiny images (< 100 bytes) — likely error placeholders
      if (buffer.length < 100) continue;

      // Cache it
      logoCache.set(domain, { buffer, contentType, ts: Date.now() });

      return new NextResponse(buffer, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400, s-maxage=86400',
          'Content-Length': String(buffer.length),
        },
      });
    } catch {
      continue;
    }
  }

  // No logo found — return a minimal 1x1 transparent PNG
  const notFound = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVQI12NgAAIABQAB' +
    'Nl7BcQAAAABJRU5ErkJggg==',
    'base64'
  );
  return new NextResponse(notFound, {
    status: 404,
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-cache' },
  });
}