import artwork from '../board-artwork.json';
import { BoardLegend } from './board-legend';
import { BoardViewport } from './board-viewport';
import { BoardMap } from './map/board-map';

export function DefendTheAttackBoard() {
  const { width, height } = artwork.frame;

  return (
    <div className='grid min-w-0 gap-3'>
      <BoardViewport aspectRatio={width / height}>
        <BoardMap artwork={artwork} />
      </BoardViewport>
      <BoardLegend />
    </div>
  );
}
