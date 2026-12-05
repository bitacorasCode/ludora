'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';

import { cn } from '@/lib/utils';

import { useBoardViewport } from '../hooks/use-board-viewport';
import { BoardViewportControls } from './board-viewport-controls';

type BoardViewportProps = {
  children: ReactNode;
  aspectRatio: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
};

export function BoardViewport({ children, aspectRatio, isExpanded, onToggleExpand }: BoardViewportProps) {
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
    'relative min-h-64 w-full min-w-0 overflow-auto rounded-2xl border border-border bg-[#edf0eb] outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
    isExpanded
      ? 'h-full min-h-0 rounded-none border-0 [container-type:size] [--board-overlay-space:0px] landscape:[--board-overlay-space:8rem] lg:landscape:[--board-overlay-space:6rem]'
      : 'match-table-viewport lg:col-start-2',
    canZoomOut && 'cursor-grab overscroll-contain active:cursor-grabbing',
  );

  function toggleExpand() {
    rememberCenter();
    onToggleExpand();
  }

  return (
    <div className={frameClasses}>
      <BoardViewportControls viewportId={viewportId} isExpanded={isExpanded} canZoomOut={canZoomOut} canZoomIn={canZoomIn}
        onZoomOut={zoomOut} onZoomIn={zoomIn} onResetZoom={resetZoom} onToggleExpand={toggleExpand} />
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
        <div className='mx-auto grid min-h-full content-center' style={{ width: mapWidth }}>
          <div ref={mapRef} className='select-none'>{children}</div>
        </div>
      </div>
    </div>
  );
}
