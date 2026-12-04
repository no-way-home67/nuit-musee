'use client';

import type { Ref } from 'react';
import styles from './DiscoveryWheel.module.css';
import { textOn, type WheelRoom } from './types';

export const BULBS = 24;

// Angles in degrees, clockwise from 12 o'clock (where the pointer sits).
function point(angle: number, r: number) {
  const a = (angle * Math.PI) / 180;
  return `${(r * Math.sin(a)).toFixed(3)} ${(-r * Math.cos(a)).toFixed(3)}`;
}

function segmentPath(i: number, n: number, r: number) {
  if (n === 1) return `M 0 ${-r} A ${r} ${r} 0 1 1 0 ${r} A ${r} ${r} 0 1 1 0 ${-r} Z`;
  const a0 = (i / n) * 360;
  const a1 = ((i + 1) / n) * 360;
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M 0 0 L ${point(a0, r)} A ${r} ${r} 0 ${large} 1 ${point(a1, r)} Z`;
}

type WheelProps = {
  rooms: WheelRoom[];
  landed: number | null;
  spinning: boolean;
  discRef: Ref<HTMLDivElement>;
};

export default function Wheel({ rooms, landed, spinning, discRef }: WheelProps) {
  const n = rooms.length;
  const R = 100;

  return (
    <div
      className={styles.wheel}
      data-spinning={spinning || undefined}
      role="img"
      aria-label={`Roue des découvertes, ${n} salles : ${rooms.map((r) => r.name).join(', ')}.`}
    >
      {/* Cabinet and casino lights (static) */}
      <svg className={styles.frame} viewBox="-120 -120 240 240" aria-hidden="true">
        <circle r="118" className={styles.cabinet} />
        <circle r="106" className={styles.cabinetInner} />
        {Array.from({ length: BULBS }, (_, i) => {
          const a = ((i + 0.5) / BULBS) * 360;
          const [x, y] = point(a, 111).split(' ');
          return <circle key={i} cx={x} cy={y} r="3.6" className={i % 2 ? styles.bulbB : styles.bulbA} />;
        })}
      </svg>

      {/* Rotating disc */}
      <div className={styles.disc} ref={discRef}>
        <svg viewBox="-100 -100 200 200" aria-hidden="true">
          {rooms.map((room, i) => {
            const mid = ((i + 0.5) / n) * 360;
            const flip = mid > 180;
            const label = room.name;
            const size = Math.min(10, 64 / (0.56 * Math.max(label.length, 1)));
            return (
              <g key={room.id}>
                <path
                  d={segmentPath(i, n, R)}
                  fill={room.color}
                  className={styles.segment}
                />
                <text
                  transform={`rotate(${flip ? mid + 90 : mid - 90})`}
                  x={flip ? -R * 0.58 : R * 0.58}
                  y="0"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={size.toFixed(2)}
                  fill={textOn(room.color)}
                  className={styles.segmentLabel}
                >
                  {label}
                </text>
              </g>
            );
          })}
          {n > 1 && rooms.map((room, i) => {
            const [x, y] = point((i / n) * 360, 93).split(' ');
            return <circle key={`peg-${room.id}`} cx={x} cy={y} r="3" className={styles.peg} />;
          })}
          {landed !== null && landed < n && (
            <path d={segmentPath(landed, n, R - 2.5)} className={styles.landedRing} />
          )}
          <circle r={R - 1} className={styles.discRim} />
        </svg>
      </div>

      {/* Pointer and hub (static, on top) */}
      <svg className={styles.overlay} viewBox="-120 -120 240 240" aria-hidden="true">
        <path d="M -11 -118 L 11 -118 L 0 -86 Z" className={styles.pointer} />
        <circle cx="0" cy="-110" r="3" className={styles.pointerPin} />
        <circle r="17" className={styles.hub} />
        <circle r="7" className={styles.hubDot} />
      </svg>
    </div>
  );
}
