import { Add01Icon, FitToScreenIcon, Maximize01Icon, Minimize01Icon, MinusSignIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';


type BoardViewportControlsProps = {
  viewportId: string;
  isExpanded: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onToggleExpand: () => void;
};

export function BoardViewportControls({
  viewportId, isExpanded, canZoomIn, canZoomOut, onZoomIn, onZoomOut, onResetZoom, onToggleExpand,
}: BoardViewportControlsProps) {
  const t = useTranslations('DefendTheAttack.controls');
  const controls = [
    { id: 'zoom-out', label: t('zoomOut'), icon: MinusSignIcon, onClick: onZoomOut, disabled: !canZoomOut },
    { id: 'zoom-in', label: t('zoomIn'), icon: Add01Icon, onClick: onZoomIn, disabled: !canZoomIn },
    { id: 'reset', label: t('reset'), icon: FitToScreenIcon, onClick: onResetZoom, disabled: !canZoomOut },
    {
      id: 'expand',
      label: t(isExpanded ? 'collapse' : 'expand'),
      icon: isExpanded ? Minimize01Icon : Maximize01Icon,
      onClick: onToggleExpand,
    },
  ];
  const toolbarClasses = cn('flex justify-end gap-1.5', isExpanded
    ? 'absolute end-2 top-2 z-20 rounded-xl border border-border bg-card p-1 sm:end-4'
    : 'match-table-viewport-controls lg:col-start-2 lg:self-end lg:justify-self-end');

  return (
    <div role='group' aria-label={t('label')} className={toolbarClasses}>
      {controls.map(({ id, label, icon, onClick, disabled }) => (
        <Button key={id} type='button' size='icon-lg' variant='outline' aria-controls={viewportId}
          aria-label={label} title={label} disabled={disabled} onClick={onClick}>
          <HugeiconsIcon icon={icon} aria-hidden='true' />
        </Button>
      ))}
    </div>
  );
}
