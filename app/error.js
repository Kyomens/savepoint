'use client';

export default function Error({ error, reset }) {
  return (
    <main className="container page stack narrow" style={{ gap: 18, paddingTop: 80 }}>
      <h1 className="display title">Deu ruim aqui</h1>
      <p className="lead">{error?.message && !/Server Components/.test(error.message) ? error.message : 'A página não carregou. Costuma ser coisa de alguns segundos.'}</p>
      <div><button className="btn btn-solid" onClick={() => reset()}>Tentar de novo</button></div>
    </main>
  );
}
