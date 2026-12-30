// Insígnias: calculadas a partir das estatísticas de cada pessoa (função user_stats no banco)
export const BADGES = [
  { id: 'primeira-review', name: 'Primeira review', desc: 'todo mundo começa de algum lugar', stat: 'reviews', min: 1, icon: 'pen', todo: ['review', 'reviews'] },
  { id: 'critico', name: 'Crítico', desc: 'escreveu 10 reviews', stat: 'reviews', min: 10, icon: 'pen', todo: ['review', 'reviews'], gives: 'moldura e cor Ouro' },
  { id: 'critico-ouro', name: 'Crítico de ouro', desc: 'escreveu 50 reviews', stat: 'reviews', min: 50, icon: 'pen', todo: ['review', 'reviews'], gives: 'moldura Lenda' },
  { id: 'popular', name: 'Voz da comunidade', desc: 'recebeu 25 curtidas nas reviews', stat: 'likes_received', min: 25, icon: 'people', todo: ['curtida', 'curtidas'], gives: 'moldura Voz' },
  { id: 'ajudante', name: 'Ajudante', desc: 'respondeu 10 dúvidas e posts', stat: 'replies', min: 10, icon: 'reply', todo: ['resposta', 'respostas'] },
  { id: 'mentor', name: 'Mentor', desc: 'teve 5 respostas escolhidas como a melhor', stat: 'best_answers', min: 5, icon: 'check', todo: ['melhor resposta', 'melhores respostas'], gives: 'moldura Mentor e cor Neon' },
  { id: 'colecionador', name: 'Colecionador', desc: 'zerou 25 jogos', stat: 'completed', min: 25, icon: 'flag', todo: ['jogo zerado', 'jogos zerados'] },
  { id: 'maratonista', name: 'Maratonista', desc: 'zerou 100 jogos', stat: 'completed', min: 100, icon: 'flag', todo: ['jogo zerado', 'jogos zerados'] },
  { id: 'platinador', name: 'Platinador', desc: 'platinou um jogo, conferido na Steam', stat: 'platinums', min: 1, icon: 'cup', todo: ['platina', 'platinas'], gives: 'trilha sonora no perfil, moldura e cor Platina' },
  { id: 'cacador', name: 'Caçador de troféus', desc: 'platinou 10 jogos', stat: 'platinums', min: 10, icon: 'cup', todo: ['platina', 'platinas'] },
  { id: 'influente', name: 'Influente', desc: 'tem 50 seguidores', stat: 'followers', min: 50, icon: 'people', todo: ['seguidor', 'seguidores'] },
];

export function earnedBadges(stats) {
  if (!stats) return [];
  return BADGES.filter((b) => (Number(stats[b.stat]) || 0) >= b.min);
}

// Mostra só a mais alta de cada tipo (quem é Crítico de ouro não precisa exibir "Primeira review")
export function bestBadges(earned) {
  const best = new Map();
  for (const b of earned) best.set(b.stat, b);
  return [...best.values()];
}

// As insígnias mais perto de sair
export function nextBadges(stats, limit = 2) {
  if (!stats) return [];
  return BADGES.filter((b) => (Number(stats[b.stat]) || 0) < b.min)
    // as de um passo só (primeira review, primeira platina) entram na frente das que estão longe
    .map((b) => ({ ...b, left: b.min - (Number(stats[b.stat]) || 0), done: b.min === 1 ? 0.15 : (Number(stats[b.stat]) || 0) / b.min }))
    .filter((b) => b.done >= 0.1)
    .sort((a, b) => b.done - a.done || a.min - b.min)
    .slice(0, limit);
}

// O que falta fazer para liberar algo: "10 reviews", "1 platina"
export function badgeHow(id) {
  const b = BADGES.find((x) => x.id === id);
  return b ? `${b.min} ${b.min === 1 ? b.todo[0] : b.todo[1]}` : id;
}

export async function loadStats(supabase, userId) {
  const { data, error } = await supabase.rpc('user_stats', { uid: userId });
  if (error) return null;
  return data;
}
