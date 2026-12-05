"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";

type PhoneScreen = { src: string; alt: string; width: number; height: number };

type RisingPhoneProps = {
  /** Copy column shown beside the phone (pins with it on desktop). */
  children: ReactNode;
  /** Full-device mockup: bezel, status bar and the top of the email. */
  device: PhoneScreen;
  /** The whole email as one tall strip, cropped to the screen below the status bar. */
  screen: PhoneScreen;
};

// Pinned scroll scene: the phone starts tilted back and low, rises flat to face
// the reader, then the email scrolls inside the screen. Progress lives in CSS
// custom properties (--rise, --scroll) so the browser does the transforms; the
// CSS defaults render the risen phone, so it is visible without JS.
const PIN_QUERY = "(min-width: 1101px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)";
const RISE_END = 0.5;
const SCROLL_START = 0.56;
const SCROLL_END = 0.94;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (value: number) => value * value * (3 - 2 * value);

export default function RisingPhone({ children, device, screen }: RisingPhoneProps) {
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
      const scroll = smoothstep(clamp01((progress - SCROLL_START) / (SCROLL_END - SCROLL_START)));
      scene.style.setProperty("--rise", rise.toFixed(4));
      scene.style.setProperty("--scroll", scroll.toFixed(4));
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

  return (
    <div ref={sceneRef} className="rising-phone">
      <div className="rising-phone__sticky">
        <div className="rising-phone__copy">{children}</div>
        <div ref={phoneRef} className="rising-phone__viewport">
          <div className="rising-phone__device">
            <Image
              src={device.src}
              alt={device.alt}
              width={device.width}
              height={device.height}
              sizes="(max-width: 1100px) 90vw, 24rem"
              loading="lazy"
            />
            <div className="rising-phone__screen">
              <Image
                src={screen.src}
                alt={screen.alt}
                width={screen.width}
                height={screen.height}
                sizes="(max-width: 1100px) 76vw, 21rem"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
