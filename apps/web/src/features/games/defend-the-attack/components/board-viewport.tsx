'use client';

import { Add01Icon, FitToScreenIcon, MinusSignIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

import { useBoardViewport } from '../hooks/use-board-viewport';

type BoardViewportProps = {
  children: ReactNode;
  aspectRatio: number;
};

export function BoardViewport({ children, aspectRatio }: BoardViewportProps) {
  const t = useTranslations('DefendTheAttack');
  const viewportId = useId();
  const {
    viewportRef, mapRef, zoom, canZoomIn, canZoomOut, zoomIn, zoomOut,
    resetZoom, startDrag, moveDrag, endDrag, suppressDragClick,
  } = useBoardViewport();

  return (
    <div className='grid min-w-0 gap-2'>
      <div role='group' aria-label={t('controls.label')} className='flex justify-end gap-1.5'>
        <Button type='button' size='icon-lg' variant='outline' aria-controls={viewportId}
          aria-label={t('controls.zoomOut')} title={t('controls.zoomOut')}
          disabled={!canZoomOut} onClick={zoomOut}>
          <HugeiconsIcon icon={MinusSignIcon} aria-hidden='true' />
        </Button>
        <Button type='button' size='icon-lg' variant='outline' aria-controls={viewportId}
          aria-label={t('controls.zoomIn')} title={t('controls.zoomIn')}
          disabled={!canZoomIn} onClick={zoomIn}>
          <HugeiconsIcon icon={Add01Icon} aria-hidden='true' />
        </Button>
        <Button type='button' size='icon-lg' variant='outline' aria-controls={viewportId}
          aria-label={t('controls.reset')} title={t('controls.reset')}
          disabled={!canZoomOut} onClick={resetZoom}>
          <HugeiconsIcon icon={FitToScreenIcon} aria-hidden='true' />
        </Button>
      </div>
      <div
        ref={viewportRef}
        id={viewportId}
        role='region'
        aria-label={t('label')}
        tabIndex={0}
        style={{ aspectRatio }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
        onLostPointerCapture={endDrag}
        onClickCapture={suppressDragClick}
        className={cn(
          'relative min-h-64 w-full min-w-0 overflow-auto rounded-2xl border border-border bg-[#edf0eb] outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
          canZoomOut && 'cursor-grab overscroll-contain active:cursor-grabbing',
        )}
      >
        <div className='grid min-h-full content-center' style={{ width: `${zoom * 100}%` }}>
          <div ref={mapRef} className='select-none'>{children}</div>
        </div>
      </div>
    </div>
  );
}
