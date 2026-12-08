import { cn } from '@/lib/utils';

type PlayerColorDotProps = {
  color: string | null | undefined;
  /** Names the color for screen readers. Without it, the dot is decorative. */
  label?: string | null;
  size?: 'sm' | 'md';
};

/** A player's army color, shown beside their name. */
export function PlayerColorDot({ color, label, size = 'sm' }: PlayerColorDotProps) {
  const isLabeled = Boolean(color && label);

  return (
    <span role={isLabeled ? 'img' : undefined} aria-label={isLabeled ? label ?? undefined : undefined} aria-hidden={isLabeled ? undefined : true}
      className={cn('shrink-0 rounded-full border border-foreground/20', size === 'md' ? 'size-3' : 'size-2.5')}
      style={{ backgroundColor: color ?? undefined }} />
  );
}
