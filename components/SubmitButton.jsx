'use client';
import { useFormStatus } from 'react-dom';

export default function SubmitButton({ children, pendingText = 'Salvando…', className = 'btn btn-solid', ...rest }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} {...rest}>
      {pending ? pendingText : children}
    </button>
  );
}
