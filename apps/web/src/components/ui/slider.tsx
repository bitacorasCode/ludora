'use client';

import { Slider as SliderPrimitive } from 'radix-ui';
import * as React from 'react';

import { cn } from '@/lib/utils';

/** Radix names each thumb, not the root, so `aria-label` goes to the thumbs. */
function Slider({
  className,
  value,
  defaultValue,
  min = 0,
  'aria-label': ariaLabel,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root>) {
  const thumbCount = (value ?? defaultValue ?? [min]).length;

  return (
    <SliderPrimitive.Root
      data-slot='slider'
      value={value}
      defaultValue={defaultValue}
      min={min}
      className={cn('relative flex w-full touch-none items-center py-2 select-none data-disabled:opacity-50', className)}
      {...props}
    >
      <SliderPrimitive.Track data-slot='slider-track' className='relative h-1.5 w-full grow overflow-hidden rounded-full bg-input/90'>
        <SliderPrimitive.Range data-slot='slider-range' className='absolute h-full bg-primary' />
      </SliderPrimitive.Track>
      {Array.from({ length: thumbCount }, (_, index) => (
        <SliderPrimitive.Thumb
          key={index}
          aria-label={ariaLabel}
          data-slot='slider-thumb'
          className='block size-4 shrink-0 rounded-full border-2 border-primary bg-background shadow-sm transition-shadow outline-none hover:ring-3 hover:ring-ring/30 focus-visible:ring-3 focus-visible:ring-ring/30 data-disabled:pointer-events-none'
        />
      ))}
    </SliderPrimitive.Root>
  );
}

export { Slider };
