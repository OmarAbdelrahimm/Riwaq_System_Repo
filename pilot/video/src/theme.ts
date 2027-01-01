// Theme variables for the Riwaq EP1 pilot (v5). One file, used by Pilot.tsx.
// Palette (approved): teal background with vignette; titles and numbers gold;
// second title and body text white; photo frames and caption strips off-white;
// photos black-and-white with one green duotone.

export const T = {
  bgCenter: "#0F3436",   // background teal (centre of vignette)
  vignette: "#041015",   // vignette edge
  gold: "#D9BC8E",       // titles and numbers
  white: "#FFFFFF",      // second title and body text
  offWhite: "#E1E1D7",   // photo frames and caption strips
  ink: "#0F3436",        // text on off-white
  mapCoast: "#E1E1D7",   // coastline strokes
  mapRoute: "#D9BC8E",   // railway route
  duoShadow: "#0B2A2C",  // duotone dark end (photo background)
  roughEdge: 6,          // displacement scale for torn paper edges (0 = clean)
};

// Duotone lookup tables for the photo filter (dark end -> light end), 0..1 per channel.
export const DUO = {
  r: [0.04, 0.88],
  g: [0.17, 0.88],
  b: [0.18, 0.84],
};

export function rgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
