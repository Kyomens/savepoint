'use client';
import { useEffect } from 'react';
import { markNoticesSeen } from '@/app/social-actions';

// Ao abrir a página, marca tudo como visto (as bolinhas continuam até a próxima visita)
export default function MarkSeen() {
  useEffect(() => {
    markNoticesSeen();
  }, []);
  return null;
}
