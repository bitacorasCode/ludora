import { useCallback, useState } from 'react';

const OUTLINE_PADDING_RATIO = 0.08;

export function TerritoryCardOutline({ path, fill }: { path: string; fill: string }) {
  const [viewBox, setViewBox] = useState<string>();
  const fitOutline = useCallback((outline: SVGPathElement | null) => {
    if (!outline) return;

    const { x, y, width, height } = outline.getBBox();
    const padding = Math.max(width, height) * OUTLINE_PADDING_RATIO;
    setViewBox(`${x - padding} ${y - padding} ${width + padding * 2} ${height + padding * 2}`);
  }, []);

  return (
    <svg aria-hidden='true' viewBox={viewBox} className='size-full min-h-0'>
      <path ref={fitOutline} d={path} fill={fill} fillRule='evenodd'
        stroke='currentColor' strokeWidth={1} strokeLinejoin='round' vectorEffect='non-scaling-stroke' />
    </svg>
  );
}
