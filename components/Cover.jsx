/* eslint-disable @next/next/no-img-element */
export default function Cover({ game, width, style, tag, alt = true }) {
  return (
    <span className="cover" style={{ width, ...style }}>
      {game?.cover_url ? (
        <img src={game.cover_url} alt={alt ? `Capa de ${game.name}` : ''} loading="lazy" />
      ) : (
        <span className="cover-fallback">{game?.name}</span>
      )}
      {tag ? <span className="cover-tag">{tag}</span> : null}
    </span>
  );
}
