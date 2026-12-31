'use client';

import { useEffect, useRef, useState } from 'react';
import { basePath } from '@/lib/site';

const files = `${basePath}/film/how-it-works`;

/** The app in use, on a loop and without sound. It starts by itself, unless the visitor asked for less motion. */
export function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<'starting' | 'waiting' | 'playing' | 'paused'>('starting');
  const playing = state === 'playing';

  useEffect(() => {
    async function start() {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) throw new Error('Asked for less motion');
      await video.current?.play(); // a phone saving its battery says no
    }
    start().catch(() => setState('waiting'));
  }, []);

  return (
    <figure className="relative aspect-4/5 w-full max-w-[34rem] lg:w-(--film) lg:max-w-none">
      <video
        ref={video}
        muted
        loop
        playsInline
        preload="metadata"
        poster={`${files}.webp`}
        width={1080}
        height={1350}
        onPlay={() => setState('playing')}
        onPause={() => setState('paused')}
        aria-label="How PharmaL works: someone searches for Biogesic, filters the pharmacies that have it and looks at them on a map. Then one of those pharmacies lowers its price, and the shopper sees the new one."
        className="size-full"
      >
        <source src={`${files}.mp4`} type="video/mp4" />
      </video>
      {/* It sits in the film's caption. While the film waits for it, it is large, and all of the film works too. */}
      <button
        type="button"
        onClick={() => void (playing ? video.current?.pause() : video.current?.play())}
        aria-label={playing ? 'Pause' : 'Play'}
        className={`group absolute right-0 bottom-0 flex items-end justify-end -outline-offset-8 outline-mango ${
          state === 'waiting' ? 'inset-0' : 'h-[13.63%] w-[14%]'
        }`}
      >
        <span
          className={`grid place-items-center ${
            state === 'waiting'
              ? 'h-[13.63%] w-[21%] bg-mango text-ink group-hover:bg-white'
              : 'size-full text-white group-hover:text-mango'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className={`fill-current ${state === 'waiting' ? 'w-[42%]' : 'w-[34%]'}`}
            aria-hidden
          >
            <path d={playing ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5v14l11-7z'} />
          </svg>
        </span>
      </button>
    </figure>
  );
}
