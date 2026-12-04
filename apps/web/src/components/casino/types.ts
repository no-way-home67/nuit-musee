import type { Exhibit, Room } from '@/lib/api';

// Only the fields the wheel needs. Full API objects (Room, Exhibit) fit these types as they are.
export type WheelRoom = Pick<Room, 'id' | 'slug' | 'name' | 'color' | 'order'>;
export type WheelExhibit = Pick<Exhibit, 'id' | 'slug' | 'title' | 'year' | 'summary' | 'inventor' | 'roomId'>;

export type DiscoveryWheelProps = {
  rooms: WheelRoom[];
  exhibits: WheelExhibit[];
};

// Readable text on a room colour: ink on light colours, white on dark ones.
export function textOn(hex: string): string {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '#ffffff';
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Contrast against white vs against ink (#1d1a2f, luminance ~0.012).
  return (1.05 / (lum + 0.05)) >= ((lum + 0.05) / 0.062) ? '#ffffff' : '#1d1a2f';
}
