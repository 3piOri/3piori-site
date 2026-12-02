'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

type GsapTimeline = {
  from(
    target: string,
    vars: {
      y?: number;
      x?: number;
      autoAlpha?: number;
      duration: number;
      ease?: string;
      stagger?: number;
    },
    position?: string,
  ): GsapTimeline;
};

type GsapApi = {
  timeline(): GsapTimeline;
  context(callback: () => void, scope: Element): { revert(): void };
};

declare global {
  interface Window {
    gsap?: GsapApi;
  }
}

export default function HeroEntrance({ children }: { children: React.ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);
  const [gsapReady, setGsapReady] = useState(false);

  useEffect(() => {
    const gsap = window.gsap;
    if (!gsap || !scope.current) return;

    const context = gsap.context(() => {
      const timeline = gsap.timeline();
      timeline.from('.hero h1', { y: 30, autoAlpha: 0, duration: 0.6 });
      timeline.from('.hero-copy > p, .hero-copy > .text-link', {
        y: 20,
        autoAlpha: 0,
        duration: 0.5,
        stagger: 0.2,
      });
      timeline.from('.hero-art', {
        x: 100,
        autoAlpha: 0,
        duration: 0.8,
        ease: 'power2.out',
      },"-=0.5");
    }, scope.current);

    return () => context.revert();
  }, [gsapReady]);

  return (
    <>
      <Script
        src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/gsap.min.js"
        strategy="afterInteractive"
        onReady={() => setGsapReady(true)}
      />
      <div ref={scope}>{children}</div>
    </>
  );
}
