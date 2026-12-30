'use client';

// Abre o bate-papo já na conversa com essa pessoa (e, se quiser, com um texto pronto)
export default function OpenChatButton({ username, text = '', className = 'btn', children = 'Mensagem' }) {
  return (
    <button type="button" className={className}
      onClick={() => window.dispatchEvent(new CustomEvent('savepoint:chat', { detail: { username, text } }))}>
      {children}
    </button>
  );
}
