import { useTranslations } from 'next-intl';

const DIE_PIPS: Readonly<Record<number, readonly number[]>> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const DIE_GRID = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

export function OpeningDie({ value }: { value: number }) {
  const t = useTranslations('DefendTheAttack.opening');

  return (
    <div role='img' aria-label={t('dieResult', { value })}
      className='grid size-10 grid-cols-3 grid-rows-3 place-items-center rounded-lg border border-[#cbd8d1] bg-[#f7f5f0] p-1.5 shadow-sm'>
      {DIE_GRID.map((cell) => (
        <span key={cell} className={DIE_PIPS[value].includes(cell) ? 'size-1.5 rounded-full bg-[#17272d]' : undefined} />
      ))}
    </div>
  );
}
