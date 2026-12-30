import { toggleFollow } from '@/app/social-actions';
import SubmitButton from './SubmitButton';

export default function FollowButton({ targetId, following, path, label = 'Seguir', className = 'btn' }) {
  return (
    <form action={toggleFollow}>
      <input type="hidden" name="target_id" value={targetId} />
      <input type="hidden" name="following" value={following ? '1' : '0'} />
      <input type="hidden" name="path" value={path} />
      <SubmitButton pendingText="…" className={`${className} ${following ? '' : 'btn-solid'}`} aria-pressed={following}>
        {following ? 'Seguindo' : label}
      </SubmitButton>
    </form>
  );
}
