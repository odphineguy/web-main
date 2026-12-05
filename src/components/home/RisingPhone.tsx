"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";

type PhoneScreen = { src: string; alt: string; width: number; height: number };

type RisingPhoneProps = {
  /** Copy column shown beside the phone (pins with it on desktop). */
  children: ReactNode;
  /** Two full-device mockups: the first rises into view, the second swaps in on further scroll. */
  screens: [PhoneScreen, PhoneScreen];
};

// Pinned scroll scene: the phone starts tilted back and low, rises flat to face
// the reader, then the screen changes. Progress lives in CSS custom properties
// (--rise, --swap) so the browser does the transforms; defaults in CSS render
// the finished state, so the phone is visible without JS or with reduced motion.
const PIN_QUERY = "(min-width: 1101px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)";
const RISE_END = 0.6;
const SWAP_START = 0.7;
const SWAP_END = 0.88;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (value: number) => value * value * (3 - 2 * value);

export default function RisingPhone({ children, screens }: RisingPhoneProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    const phone = phoneRef.current;
    if (!scene || !phone) return;

    const pinQuery = window.matchMedia(PIN_QUERY);
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = false;

    const update = () => {
      frame = 0;
      if (!visible) return;
      const viewportHeight = window.innerHeight;
      let progress: number;

      if (pinQuery.matches) {
        // Start just before the scene pins, finish when the pin releases.
        const rect = scene.getBoundingClientRect();
        const pinTravel = Math.max(1, rect.height - viewportHeight);
        const startTop = viewportHeight * 0.15;
        progress = clamp01((startTop - rect.top) / (startTop + pinTravel));
      } else {
        // No pin (narrow or short screens): drive it from the phone's own trip up the viewport.
        const rect = phone.getBoundingClientRect();
        progress = clamp01((viewportHeight * 0.9 - rect.top) / (viewportHeight * 0.85));
      }

      const rise = reducedQuery.matches ? 1 : smoothstep(clamp01(progress / RISE_END));
      const swap = smoothstep(clamp01((progress - SWAP_START) / (SWAP_END - SWAP_START)));
      scene.style.setProperty("--rise", rise.toFixed(4));
      scene.style.setProperty("--swap", swap.toFixed(4));
    };

    const requestUpdate = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestUpdate();
    });

    observer.observe(scene);
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    pinQuery.addEventListener("change", requestUpdate);
    reducedQuery.addEventListener("change", requestUpdate);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      pinQuery.removeEventListener("change", requestUpdate);
      reducedQuery.removeEventListener("change", requestUpdate);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const [first, second] = screens;

  return (
    <div ref={sceneRef} className="rising-phone">
      <div className="rising-phone__sticky">
        <div className="rising-phone__copy">{children}</div>
        <div ref={phoneRef} className="rising-phone__viewport">
          <div className="rising-phone__device">
            <Image
              src={first.src}
              alt={first.alt}
              width={first.width}
              height={first.height}
              sizes="(max-width: 1100px) 80vw, 30rem"
              loading="lazy"
            />
            <Image
              src={second.src}
              alt={second.alt}
              width={second.width}
              height={second.height}
              sizes="(max-width: 1100px) 80vw, 30rem"
              loading="lazy"
              className="rising-phone__next"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
