'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon from './Icons';
import { getBrowserClient } from '@/lib/supabase/client';

// Sininho: confere os avisos ao trocar de página e a cada minuto
export default function NoticeBell() {
  const [n, setN] = useState(0);
  const path = usePathname();

  const check = useCallback(async () => {
    if (document.visibilityState !== 'visible' || window.location.pathname === '/avisos') return;
    const { data, error } = await getBrowserClient().rpc('my_notice_count');
    if (!error) setN(data || 0);
  }, []);

  useEffect(() => {
    if (path === '/avisos') setN(0);
    else check();
  }, [path, check]);
  useEffect(() => {
    const t = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', check);
    };
  }, [check]);

  return (
    <Link href="/avisos" className="icon-btn" aria-label={n ? `Avisos: ${n} ${n === 1 ? 'novo' : 'novos'}` : 'Avisos'} title="Avisos">
      <Icon name="bell" />
      {n > 0 && <span className="count">{n > 99 ? '99+' : n}</span>}
    </Link>
  );
}
