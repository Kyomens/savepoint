// Estrelas desenhadas (inteiras e meia estrela)
const PATH = 'M12 2.4l2.95 6.2 6.8.86-5 4.7 1.29 6.74L12 17.6l-6.04 3.3 1.29-6.74-5-4.7 6.8-.86z';

export function StarIcon({ size = 14, color = 'currentColor', style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flex: 'none', ...style }}>
      <path d={PATH} fill={color} />
    </svg>
  );
}

// fill: 0 (vazia), 0.5 (meia) ou 1 (cheia)
export function PartialStar({ size = 14, fill = 1, color = 'currentColor', empty = 'var(--off)' }) {
  return (
    <span style={{ position: 'relative', width: size, height: size, display: 'inline-block', flex: 'none' }}>
      {fill < 1 && <span style={{ position: 'absolute', inset: 0 }}><StarIcon size={size} color={empty} /></span>}
      {fill > 0 && (
        <span style={{ position: 'absolute', left: 0, top: 0, height: size, width: fill >= 1 ? size : size / 2, overflow: 'hidden' }}>
          <StarIcon size={size} color={color} />
        </span>
      )}
    </span>
  );
}

// Mostra só as estrelas conquistadas (4 e meia = 4 cheias + 1 pela metade)
export default function Stars({ rating, size = 15 }) {
  if (!rating) return null;
  const full = Math.floor(rating / 2);
  const half = rating % 2 === 1;
  return (
    <span className="stars-row" role="img" aria-label={`${String(rating / 2).replace('.', ',')} de 5 estrelas`}>
      {Array.from({ length: full }, (_, i) => <StarIcon key={i} size={size} />)}
      {half && <PartialStar size={size} fill={0.5} />}
    </span>
  );
}
