"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { fr } from "@/i18n/fr";
import { SCENE_FPS, SCENE_H, SCENE_W, drawScene, sceneInfo, type SceneId } from "./scenes";

/**
 * An 8-bit science explainer in a little retro screen. It loops at 8 frames per second, can be
 * paused (WCAG 2.2.2), stops when off screen, and with reduced motion shows one still frame.
 * The caption under the screen says in words what the animation shows.
 */
export function ScienceAnimation({ scene }: { scene: SceneId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef(0);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const caption = fr.science.captions[scene];

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { frames, keyFrame } = sceneInfo(scene);

    const paint = (frame: number) => {
      const raster = drawScene(scene, frame);
      ctx.clearRect(0, 0, SCENE_W, SCENE_H);
      for (const run of raster.runs()) {
        ctx.fillStyle = run.colour;
        ctx.fillRect(run.x, run.y, run.w, 1);
      }
    };

    if (reduced) {
      paint(keyFrame);
      return;
    }
    paint(frameRef.current);
    if (paused) return;

    let visible = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    observer.observe(canvas);
    const timer = window.setInterval(() => {
      if (!visible) return;
      frameRef.current = (frameRef.current + 1) % frames;
      paint(frameRef.current);
    }, 1000 / SCENE_FPS);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, [scene, reduced, paused]);

  return (
    <figure className="overflow-hidden rounded-xl border-4 border-[#120f2b] bg-[#120f2b]">
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={SCENE_W}
          height={SCENE_H}
          aria-hidden="true"
          className="pixelated block aspect-video w-full"
        />
        {/* Static scanlines for the retro screen look (no flicker). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.18)_0_1px,transparent_1px_3px)]"
        />
      </div>
      <figcaption className="flex items-start gap-3 bg-[#1d2152] p-3 text-sm text-white">
        {!reduced && (
          <span className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-pressed={paused}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-md border-2 border-white/60 hover:border-white"
            >
              <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
              <span className="sr-only">{paused ? fr.science.play : fr.science.pause}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                frameRef.current = 0;
                setPaused(false);
              }}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-md border-2 border-white/60 hover:border-white"
            >
              <span aria-hidden="true">↺</span>
              <span className="sr-only">{fr.science.replay}</span>
            </button>
          </span>
        )}
        <span>
          <span className="font-display mr-1 text-[#ffd23f]">{fr.science.title} :</span>
          {caption}
        </span>
      </figcaption>
    </figure>
  );
}
