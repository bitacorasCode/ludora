'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, type Ref, useId } from 'react';

import { cn } from '@/lib/utils';

import { useBoardViewport } from '../../hooks/board/use-board-viewport';
import { BoardHeading } from './board-heading';
import { BoardViewportControls } from './board-viewport-controls';

type BoardViewportProps = {
  children: ReactNode;
  bonuses?: ReactNode;
  aspectRatio: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onViewTerritories: () => void;
  viewTrigger: Ref<HTMLButtonElement>;
};

export function BoardViewport({
  children, bonuses, aspectRatio, isExpanded, onToggleExpand, onViewTerritories, viewTrigger,
}: BoardViewportProps) {
  const t = useTranslations('DefendTheAttack');
  const viewportId = useId();
  const {
    viewportRef, mapRef, zoom, canZoomIn, canZoomOut, zoomIn, zoomOut,
    resetZoom, rememberCenter, startDrag, moveDrag, endDrag, suppressDragClick,
  } = useBoardViewport(isExpanded);
  const mapWidth = isExpanded
    ? `calc(min(100cqw, max(50cqh, 100cqh - var(--board-overlay-space)) * ${aspectRatio}) * ${zoom})`
    : `${zoom * 100}%`;
  const frameClasses = isExpanded ? 'relative h-full' : 'grid min-w-0 gap-2 lg:contents';
  const viewportClasses = cn(
    'relative min-h-64 w-full min-w-0 overflow-auto rounded-2xl border border-border bg-defend-board-sea outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
    isExpanded
      ? 'h-full min-h-0 rounded-none border-0 [container-type:size] [--board-overlay-space:0px] landscape:[--board-overlay-space:8rem] lg:landscape:[--board-overlay-space:6rem]'
      : cn(bonuses && 'max-sm:min-h-96', 'max-lg:group-data-[attack-review]/board:min-h-112'),
    canZoomOut && 'cursor-grab overscroll-contain active:cursor-grabbing',
  );
  const headingClasses = isExpanded
    ? 'pointer-events-none absolute inset-x-2 top-2 z-20 sm:inset-x-4'
    : 'pointer-events-none relative z-10 lg:col-start-2 lg:row-[opponents] lg:self-end';
  const viewportFrame = isExpanded ? 'relative h-full' : 'relative min-w-0 lg:col-start-2 lg:row-[board]';
  const contentClasses = cn('mx-auto grid min-h-full content-center', bonuses && 'max-sm:pb-48');

  function toggleExpand() {
    rememberCenter();
    onToggleExpand();
  }

  return (
    <div className={frameClasses}>
      <BoardHeading className={headingClasses} onToggleView={onViewTerritories} viewTrigger={viewTrigger}>
        <div className='pointer-events-auto'>
          <BoardViewportControls viewportId={viewportId} isExpanded={isExpanded} canZoomOut={canZoomOut} canZoomIn={canZoomIn}
            onZoomOut={zoomOut} onZoomIn={zoomIn} onResetZoom={resetZoom} onToggleExpand={toggleExpand} />
        </div>
      </BoardHeading>
      <div className={viewportFrame}>
        <div
          ref={viewportRef}
          id={viewportId}
          role='region'
          aria-label={t('label')}
          tabIndex={0}
          style={isExpanded ? undefined : { aspectRatio }}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
          onLostPointerCapture={endDrag}
          onClickCapture={suppressDragClick}
          className={viewportClasses}
        >
          <div className={contentClasses} style={{ width: mapWidth }}>
            <div ref={mapRef} className='select-none'>{children}</div>
          </div>
        </div>
        {bonuses && (
          <div className={cn(
            'pointer-events-none absolute start-2 bottom-16 z-10 text-defend-board-accent defend-board-halo sm:bottom-10',
            'max-lg:group-data-[attack-review]/board:top-2 max-lg:group-data-[attack-review]/board:bottom-auto',
          )}>
            {bonuses}
          </div>
        )}
      </div>
    </div>
  );
}
