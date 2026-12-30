/* eslint-disable @next/next/no-img-element */
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { excerpt, pct } from '@/lib/format';

// As imagens de compartilhar: 1080x1350 (Instagram, WhatsApp) e 1200x630 (prévia do link)
const BG = '#17181a';
const INK = '#eeece6';
const SOFT = '#a9a79f';

let fonts;
async function loadFonts() {
  if (!fonts) {
    const [titulo, texto, forte] = await Promise.all([
      readFile(join(process.cwd(), 'assets/archivo-titulo.ttf')),
      readFile(join(process.cwd(), 'assets/archivo-texto.ttf')),
      readFile(join(process.cwd(), 'assets/archivo-forte.ttf')),
    ]);
    fonts = [
      { name: 'Titulo', data: titulo, weight: 800, style: 'normal' },
      { name: 'Texto', data: texto, weight: 500, style: 'normal' },
      { name: 'Texto', data: forte, weight: 700, style: 'normal' },
    ];
  }
  return fonts;
}

// Baixa a arte antes: se ela falhar, a imagem sai sem arte em vez de dar erro
async function picture(url) {
  if (!url || !url.startsWith('https://images.igdb.com/')) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000), next: { revalidate: 604800 } });
    const type = res.headers.get('content-type') || '';
    if (!res.ok || !/image\/(jpeg|png)/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
  } catch {
    return null;
  }
}

const STAR = 'M12 2.4l2.95 6.2 6.8.86-5 4.7 1.29 6.74L12 17.6l-6.04 3.3 1.29-6.74-5-4.7 6.8-.86z';
const HALF = 'M12 2.4v15.2l-6.04 3.3 1.29-6.74-5-4.7 6.8-.86z';
function Stars({ rating, size }) {
  if (!rating) return null;
  const full = Math.floor(rating / 2);
  return (
    <div style={{ display: 'flex' }}>
      {Array.from({ length: full }, (_, i) => <svg key={i} width={size} height={size} viewBox="0 0 24 24"><path d={STAR} fill={INK} /></svg>)}
      {rating % 2 === 1 && <svg width={size} height={size} viewBox="0 0 24 24"><path d={STAR} fill="#5a5b5e" /><path d={HALF} fill={INK} /></svg>}
    </div>
  );
}

const respond = async (el, width, height) =>
  new ImageResponse(el, { width, height, fonts: await loadFonts(), headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400' } });

export async function reviewCard({ review, spoiler, scope, rating, author, game }, link) {
  const [w, h] = link ? [1200, 630] : [1080, 1350];
  const art = await picture(game.artwork_url || game.cover_url);
  const quote = spoiler ? `Tem spoiler${scope ? ` até: ${scope}` : ''}. Só lendo lá.` : excerpt(review, link ? 150 : 260).text;
  const n = quote.length;
  const size = link ? (n > 100 ? 38 : n > 60 ? 46 : 56) : n > 200 ? 46 : n > 130 ? 54 : n > 70 ? 66 : 82;
  const text = (
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, padding: link ? '48px 52px' : '52px 64px 56px' }}>
      <div style={{ display: 'flex', fontSize: size, lineHeight: 1.22 }}>{quote}</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: link ? 420 : 700 }}>
          <div style={{ display: 'flex', fontSize: link ? 26 : 34, fontWeight: 700 }}>{author}</div>
          <div style={{ display: 'flex', fontSize: link ? 24 : 30, color: SOFT, marginBottom: 10 }}>sobre {excerpt(game.name, 40).text}</div>
          <Stars rating={rating} size={link ? 32 : 44} />
        </div>
        <div style={{ display: 'flex', fontFamily: 'Titulo', fontWeight: 800, fontSize: link ? 36 : 50 }}>savepoint</div>
      </div>
    </div>
  );
  return respond(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: link ? 'row-reverse' : 'column', background: BG, color: INK, fontFamily: 'Texto', fontWeight: 500 }}>
      {art
        ? <img src={art} alt="" width={link ? 540 : w} height={link ? h : 640} style={{ width: link ? 540 : w, height: link ? h : 640, objectFit: 'cover' }} />
        : <div style={{ display: 'flex', alignItems: 'flex-end', width: link ? 540 : w, height: link ? h : 640, background: '#2b2c2f', padding: 52, fontFamily: 'Titulo', fontWeight: 800, fontSize: 110, lineHeight: 0.9, textTransform: 'uppercase' }}>{excerpt(game.name, 40).text}</div>}
      {text}
    </div>, w, h);
}

export async function profileCard({ name, username, numbers, favorites, rarest }, link) {
  const [w, h] = link ? [1200, 630] : [1080, 1350];
  const covers = await Promise.all(favorites.slice(0, 3).map((g) => picture(g.cover_url)));
  const size = Math.min(link ? 130 : 230, Math.floor((link ? 560 : 950) / Math.max(3, name.length * 0.44)));
  const sizes = link ? [230, 172, 172] : [400, 262, 262];
  return respond(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: link ? 'row' : 'column', justifyContent: 'space-between', background: BG, color: INK, fontFamily: 'Texto', fontWeight: 500, padding: link ? 52 : 64 }}>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', ...(link ? { flex: 1 } : {}) }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontFamily: 'Titulo', fontWeight: 800, fontSize: size, lineHeight: 0.95 }}>{name}</div>
          <div style={{ display: 'flex', fontSize: link ? 26 : 34, color: SOFT, marginTop: 10 }}>@{username}</div>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: link ? 28 : 42, marginTop: link ? 28 : 44, lineHeight: 1.4 }}>
            {numbers.map((t) => <div key={t} style={{ display: 'flex' }}>{t}</div>)}
            {rarest && <div style={{ display: 'flex' }}>{`Platina mais rara: ${excerpt(rarest.name, 26).text}${rarest.rarity != null ? `, ${pct(rarest.rarity)} têm` : ''}`}</div>}
          </div>
        </div>
        {link && <div style={{ display: 'flex', fontFamily: 'Titulo', fontWeight: 800, fontSize: 36 }}>savepoint</div>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {covers.some(Boolean) && (
          <div style={{ display: 'flex', alignItems: 'flex-end', ...(link ? { height: '100%' } : {}) }}>
            {covers.map((c, i) => (c ? <img key={i} src={c} alt="" width={sizes[i]} height={(sizes[i] * 4) / 3} style={{ width: sizes[i], height: (sizes[i] * 4) / 3, objectFit: 'cover', marginLeft: i ? 14 : 0 }} /> : null))}
          </div>
        )}
        {!link && <div style={{ display: 'flex', fontFamily: 'Titulo', fontWeight: 800, fontSize: 56, marginTop: 44 }}>savepoint</div>}
      </div>
    </div>, w, h);
}
