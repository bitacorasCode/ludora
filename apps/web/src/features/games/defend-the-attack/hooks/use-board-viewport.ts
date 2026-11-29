'use client';

import { type MouseEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react';

const MIN_ZOOM = 1;
const MAX_ZOOM = 6;
const ZOOM_STEP = 1.5;
const DRAG_THRESHOLD_PX = 4;

export function useBoardViewport(isExpanded: boolean) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const center = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const didDrag = useRef(false);
  const [zoom, setZoom] = useState(MIN_ZOOM);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const map = mapRef.current;
    const anchor = center.current;
    center.current = null;

    if (!viewport || !map || !anchor) return;

    viewport.scrollTo({
      left: map.offsetLeft + anchor.x * map.offsetWidth - viewport.clientWidth / 2,
      top: map.offsetTop + anchor.y * map.offsetHeight - viewport.clientHeight / 2,
    });
  }, [isExpanded, zoom]);

  function rememberCenter() {
    const viewport = viewportRef.current;
    const map = mapRef.current;

    if (!viewport || !map) return;

    center.current = {
      x: (viewport.scrollLeft + viewport.clientWidth / 2 - map.offsetLeft) / map.offsetWidth,
      y: (viewport.scrollTop + viewport.clientHeight / 2 - map.offsetTop) / map.offsetHeight,
    };
  }

  function changeZoom(nextZoom: number) {
    if (nextZoom === zoom) return;

    rememberCenter();
    setZoom(nextZoom);
  }

  function zoomIn() {
    changeZoom(Math.min(MAX_ZOOM, zoom * ZOOM_STEP));
  }

  function zoomOut() {
    changeZoom(Math.max(MIN_ZOOM, zoom / ZOOM_STEP));
  }

  function resetZoom() {
    changeZoom(MIN_ZOOM);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    didDrag.current = false;

    if (event.pointerType !== 'mouse' || event.button !== 0 || zoom === MIN_ZOOM) return;

    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const pointer = drag.current;

    if (pointer?.pointerId !== event.pointerId) return;

    const deltaX = pointer.x - event.clientX;
    const deltaY = pointer.y - event.clientY;

    if (!didDrag.current) {
      if (Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD_PX) return;

      didDrag.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    event.currentTarget.scrollBy(deltaX, deltaY);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  }

  function suppressDragClick(event: MouseEvent<HTMLDivElement>) {
    if (!didDrag.current || event.detail === 0) return;

    didDrag.current = false;
    event.stopPropagation();
  }

  return {
    viewportRef,
    mapRef,
    zoom,
    canZoomIn: zoom < MAX_ZOOM,
    canZoomOut: zoom > MIN_ZOOM,
    zoomIn,
    zoomOut,
    resetZoom,
    rememberCenter,
    startDrag,
    moveDrag,
    endDrag,
    suppressDragClick,
  };
}
