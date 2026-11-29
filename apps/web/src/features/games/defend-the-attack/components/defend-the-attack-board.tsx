import artwork from '../board-artwork.json';
import { BoardLegend } from './board-legend';
import { BoardMap } from './board-map';
import { BoardViewport } from './board-viewport';

export function DefendTheAttackBoard() {
  const { width, height } = artwork.frame;

  return (
    <div className='grid min-w-0 gap-3'>
      <BoardViewport aspectRatio={width / height}>
        <BoardMap />
      </BoardViewport>
      <BoardLegend />
    </div>
  );
}
