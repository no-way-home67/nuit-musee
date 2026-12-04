"use client";

import { useEffect, useState } from "react";
import Icon from "./Icon";
import type { T } from "./i18n";

// Product photos: fixed ratio, never stretched, and a clean placeholder when a photo cannot load.
// Plain <img>: the photos are hosted by Decathlon and are not configured for next/image.
export default function Gallery({ images, name, t }: { images: string[]; name: string | null; t: T }) {
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState<Set<string>>(() => new Set());
  useEffect(() => setIndex(0), [images]);
  const markBroken = (src: string) => setBroken((cur) => new Set(cur).add(src));
  const list = (images || []).filter((s) => !broken.has(s));
  if (!images?.length) return <div className="gallery gallery--empty">{t("loading")}</div>;
  const current = list[Math.min(index, Math.max(list.length - 1, 0))];
  return (
    <section className="gallery" aria-label={t("gallery")}>
      <div className="gallery__frame">
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="gallery__main" src={current} alt={name || ""} onError={() => markBroken(current)} />
        ) : (
          <div className="gallery__ph"><Icon name="camera" size={40} /><span className="small muted">{name}</span></div>
        )}
      </div>
      {list.length > 1 && (
        <div className="gallery__thumbs">
          {list.slice(0, 8).map((src, i) => (
            <button key={src} type="button" className={`thumb${i === index ? " thumb--on" : ""}`} onClick={() => setIndex(i)} aria-label={`${t("gallery")} ${i + 1}`} aria-pressed={i === index}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" loading="lazy" onError={() => markBroken(src)} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
