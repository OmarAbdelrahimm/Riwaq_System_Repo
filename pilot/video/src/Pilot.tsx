import React from "react";
import {AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame} from "remotion";
import {FONT} from "./fonts";
import data from "./data.json";
import {T, DUO, rgba} from "./theme";

// Riwaq EP1 pilot, v7 layout. First 30 s. 1920x1080, 30 fps.
// Logo: public/brand/ruwaq-logo.png, top-left, 110 px wide, 48 px from the edges, never recoloured.
// Safe area: content stays inside x 110..1810, y 90..860 (captions sit below 880).
// Photos come from public/photos (copied from pilot/images/approved by scripts/sync-assets.mjs).
// Audio is added only when the render is given {"hasAudio": true} (see README).

const FPS = 30;
const F = (t: number) => Math.round(t * FPS);
const CLAMP = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;

const S1 = {from: 0, len: 230};   // 0.00–7.67 s  1908
const S2 = {from: 230, len: 310}; // 7.67–18.00 s counter; caravan on map 8.0–13.5 s
const S3 = {from: 540, len: 180}; // 18.00–24.00 s Medina → Mecca
const S4 = {from: 720, len: 180}; // 24.00–30.00 s timeline
const SWEEPS = [540, 720];

const C = {num40: F(13.66) - S2.from, num5: F(16.04) - S2.from};
const CAR = {start: F(8.0) - S2.from, end: F(13.5) - S2.from};
const MECCA_ON = F(21.72) - S3.from;
const T4 = {nerja: F(25.5) - S4.from, lora: F(26.26) - S4.from, fekra: F(27.06) - S4.from, y1864: F(28.44) - S4.from};

// Scene 1: the main card and 1908 are on screen from frame 0. The two other cards slide in at 2.9 s and 5.5 s.
const ENTER = {bijar: F(2.9), buiding: F(5.5)};
const LOGO = {left: 48, top: 48, width: 110};

// ---------- geography (approximate coordinates, equirectangular with cos 28°) ----------
type Rect = {x: number; y: number; w: number; h: number};
type Proj = (lon: number, lat: number) => [number, number];
const proj = (r: Rect, latT: number, latB: number, lonL: number): Proj => {
  const ky = r.h / (latT - latB);
  const kx = ky * 0.88;
  return (lon, lat) => [r.x + (lon - lonL) * kx, r.y + (latT - lat) * ky];
};
const ROUTE: [number, number][] = [
  [36.28, 33.51], [36.1, 32.62], [35.93, 31.95], [35.73, 30.19], [36.56, 28.38], [37.92, 26.61], [39.61, 24.47],
];
const COAST: [number, number][] = [
  [35.0, 29.53], [34.6, 27.96], [37.27, 25.0], [38.06, 24.09], [39.03, 22.8], [39.19, 21.49],
];
const DAM: [number, number] = [36.28, 33.51];
const MED: [number, number] = [39.61, 24.47];
const MEC: [number, number] = [39.83, 21.42];

const MAP2: Rect = {x: 930, y: 110, w: 870, h: 740}; // counter scene: Damascus → Medina
const P2 = proj(MAP2, 33.7, 24.0, 31.0);
const MAP3: Rect = {x: 200, y: 110, w: 890, h: 740}; // Medina → Mecca
const P3 = proj(MAP3, 33.9, 21.0, 29.1);

const pts = (p: Proj, list: [number, number][]) => list.map(([lo, la]) => p(lo, la));
const polyStr = (list: [number, number][]) =>
  list.map((q, i) => `${i === 0 ? "M" : "L"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" ");

// point at fraction t (0..1) along a polyline, by length
const along = (list: [number, number][], t: number): [number, number] => {
  const segs: number[] = [];
  let total = 0;
  for (let i = 1; i < list.length; i++) {
    const d = Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]);
    segs.push(d);
    total += d;
  }
  let target = Math.min(Math.max(t, 0), 1) * total;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i]) {
      const k = segs[i] === 0 ? 0 : target / segs[i];
      return [list[i][0] + (list[i + 1][0] - list[i][0]) * k, list[i][1] + (list[i + 1][1] - list[i][1]) * k];
    }
    target -= segs[i];
  }
  return list[list.length - 1];
};

// ---------- shared SVG filters ----------
const Defs: React.FC = () => (
  <svg width="0" height="0" style={{position: "absolute"}}>
    <defs>
      <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={T.roughEdge} xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="duotone" colorInterpolationFilters="sRGB">
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer>
          <feFuncR type="table" tableValues={DUO.r.join(" ")} />
          <feFuncG type="table" tableValues={DUO.g.join(" ")} />
          <feFuncB type="table" tableValues={DUO.b.join(" ")} />
        </feComponentTransfer>
      </filter>
    </defs>
  </svg>
);

const Background: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, ${T.bgCenter} 0%, ${T.bgCenter} 30%, ${T.vignette} 100%)`}} />
);

const Sweep: React.FC<{center: number}> = ({center}) => {
  const frame = useCurrentFrame();
  const start = center - 15;
  if (frame < start || frame > center + 15) return null;
  const p = (frame - start) / 30;
  const x = interpolate(p, [0, 1], [-1500, 1500], {...CLAMP, easing: Easing.inOut(Easing.cubic)});
  const blur = 26 * (1 - Math.abs(p - 0.5) * 2);
  return (
    <AbsoluteFill style={{pointerEvents: "none"}}>
      <div style={{position: "absolute", left: 260 + x, top: 120, width: 1400, height: 840, background: T.bgCenter, border: `12px solid ${T.offWhite}`, boxShadow: "0 30px 80px rgba(0,0,0,0.55)", transform: "rotate(-12deg)", filter: `blur(${blur}px)`}}>
        <div style={{position: "absolute", left: 40, right: 40, top: 40, bottom: 40, border: `2px solid ${T.gold}`}} />
      </div>
    </AbsoluteFill>
  );
};

// Slow push-in with drift. s0 → s1 is the zoom across the scene.
const Camera: React.FC<{len: number; s0?: number; s1?: number; children: React.ReactNode}> = ({len, s0 = 1.02, s1 = 1.06, children}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, len], [s0, s1], CLAMP);
  const x = interpolate(f, [0, len], [6, -12], CLAMP);
  const y = interpolate(f, [0, len], [4, -6], CLAMP);
  return <AbsoluteFill style={{transform: `scale(${s}) translate(${x}px, ${y}px)`, transformOrigin: "50% 50%"}}>{children}</AbsoluteFill>;
};

// ---------- cards ----------
const Card: React.FC<{style: React.CSSProperties; children?: React.ReactNode}> = ({style, children}) => (
  <div style={{position: "absolute", filter: "drop-shadow(0 18px 40px rgba(0,0,0,0.45))", ...style}}>
    {/* rough edge on the frame background only; text and photos stay un-filtered */}
    <div style={{position: "absolute", inset: 0, background: T.offWhite, filter: T.roughEdge ? "url(#rough)" : undefined}} />
    <div style={{position: "absolute", inset: 0, padding: 14}}>{children}</div>
  </div>
);

// Photo slot: duotone photo.
const PhotoSlot: React.FC<{src: string; w: number; h: number}> = ({src, w, h}) => (
  <div style={{position: "relative", width: w, height: h, overflow: "hidden", background: T.duoShadow, filter: "url(#duotone)"}}>
    <img src={src} style={{width: "100%", height: "100%", objectFit: "cover", display: "block"}} />
  </div>
);

// Framed photo card. The description is on its own lines; the photographer and licence are one small line.
// enterAt: frame at which the card slides in from the right (optional).
const PhotoCard: React.FC<{
  src: string; label: string; credit: string; w: number; photoH: number; fs: number;
  style: React.CSSProperties; enterAt?: number; lines?: number;
}> = ({src, label, credit, w, photoH, fs, style, enterAt, lines = 1}) => {
  const frame = useCurrentFrame();
  const slide = enterAt === undefined ? 0 : interpolate(frame, [enterAt, enterAt + 16], [900, 0], {...CLAMP, easing: Easing.out(Easing.cubic)});
  const op = enterAt === undefined ? 1 : interpolate(frame, [enterAt, enterAt + 6], [0, 1], CLAMP);
  const {transform, ...rest} = style as {transform?: string} & React.CSSProperties;
  const creditFs = Math.max(16, Math.round(fs * 0.72));
  // text block: label lines + one credit line (+ small slack); card height = photo + padding + margin + text
  const textH = Math.round(lines * fs * 1.25 + 4 + creditFs * 1.25 + 6);
  return (
    <Card style={{width: w, height: photoH + 28 + textH, ...rest, transform: `translateX(${slide}px) ${transform ?? ""}`, opacity: op}}>
      <PhotoSlot src={staticFile(`photos/${src}`)} w={w - 28} h={photoH} />
      <div style={{marginTop: 12, fontFamily: FONT, direction: "rtl", color: T.ink, lineHeight: 1.25}}>
        <div style={{fontWeight: 900, fontSize: fs}}>{label}</div>
        <div style={{fontWeight: 700, fontSize: creditFs, marginTop: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}}>{credit}</div>
      </div>
    </Card>
  );
};

// ---------- map layer (shared by scenes 2 and 3) ----------
const MapLayer: React.FC<{
  rect: Rect; p: Proj; routeP: number; mecca: number; note: number;
  caravan: number; caravanO: number; countries: boolean;
}> = ({rect, p, routeP, mecca, note, caravan, caravanO, countries}) => {
  const routePx = pts(p, ROUTE);
  const [dx, dy] = p(DAM[0], DAM[1]);
  const [mx, my] = p(MED[0], MED[1]);
  const [cx, cy] = p(MEC[0], MEC[1]);
  const head = along(routePx, caravan);
  const label = (x: number, y: number, text: string, size: number, color: string, opacity = 1, dy2 = -26) => (
    <div style={{position: "absolute", left: x + 22, top: y + dy2, fontFamily: FONT, fontWeight: 900, fontSize: size, color, opacity, direction: "rtl", whiteSpace: "nowrap"}}>{text}</div>
  );
  const clipId = `clip${rect.x}`;
  return (
    <AbsoluteFill>
      <div style={{position: "absolute", left: rect.x, top: rect.y, width: rect.w, height: rect.h, border: `2px solid ${rgba(T.offWhite, 0.22)}`, background: rgba(T.offWhite, 0.03)}} />
      <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{position: "absolute", inset: 0}}>
        <defs><clipPath id={clipId}><rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} /></clipPath></defs>
        <path clipPath={`url(#${clipId})`} d={polyStr(pts(p, COAST))} fill="none" stroke={rgba(T.mapCoast, 0.3)} strokeWidth="3" />
        <path d={polyStr(routePx)} fill="none" stroke={T.mapRoute} strokeWidth="9" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - routeP} />
        {mecca > 0 && <path d={`M${mx} ${my} L${cx} ${cy}`} fill="none" stroke={T.white} strokeWidth="6" strokeDasharray="14 12" opacity={mecca} />}
        {caravanO > 0 && [0, 1, 2, 3, 4].map((k) => {
          const [qx, qy] = along(routePx, caravan - k * 0.025);
          return <circle key={k} cx={qx} cy={qy} r={k === 0 ? 9 : 6} fill={T.gold} opacity={caravanO * (1 - k * 0.15)} />;
        })}
        <circle cx={dx} cy={dy} r="13" fill={T.white} />
        <circle cx={mx} cy={my} r="15" fill={T.gold} />
        {mecca > 0 && <circle cx={cx} cy={cy} r="13" fill={T.white} opacity={mecca} />}
        {caravanO > 0 && <circle cx={head[0]} cy={head[1]} r="3" fill={T.gold} opacity={0} />}
      </svg>
      {label(dx, dy, "دمشق", 38, T.white)}
      {label(mx, my, "المدينة", 38, T.white)}
      {mecca > 0 && label(cx, cy, "مكة", 44, T.white, mecca)}
      {note > 0 && <div style={{position: "absolute", left: mx + 26, top: my - 120, fontFamily: FONT, fontWeight: 900, fontSize: 36, color: T.gold, opacity: note, direction: "rtl", whiteSpace: "nowrap"}}>القطر وقف هنا</div>}
      {caravanO > 0 && <div style={{position: "absolute", left: head[0] + 20, top: head[1] + 14, fontFamily: FONT, fontWeight: 700, fontSize: 24, color: T.white, opacity: caravanO * 0.9, direction: "rtl", whiteSpace: "nowrap"}}>رسم تخيلي · قافلة</div>}
      {countries && (
        <>
          {[
            {t: "سوريا", lo: 36.5, la: 34.4},
            {t: "الأردن", lo: 36.6, la: 31.2},
            {t: "السعودية", lo: 38.9, la: 27.6},
            {t: "البحر الأحمر", lo: 35.9, la: 25.6},
          ].map((c) => {
            const [x, y] = p(c.lo, c.la);
            // Jordan and Saudi Arabia sit right of the route; the others sit left of it.
            const side = c.t === "الأردن" || c.t === "السعودية" ? 26 : -90;
            return <div key={c.t} style={{position: "absolute", left: x + side, top: y - 16, fontFamily: FONT, fontWeight: 700, fontSize: 26, color: rgba(T.white, 0.6), direction: "rtl", whiteSpace: "nowrap"}}>{c.t}</div>;
          })}
        </>
      )}
    </AbsoluteFill>
  );
};

// ---------- Scene 1: 1908. Three photo cards enter one after another in the first 8 s ----------
const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const titleO = interpolate(f, [24, 40], [0, 1], CLAMP);
  return (
    <>
      <div style={{position: "absolute", left: 110, top: 200, fontFamily: FONT, fontWeight: 900, fontSize: 250, color: T.gold, lineHeight: 1}}>1908</div>
      <div style={{position: "absolute", left: 110, top: 480, opacity: titleO, fontFamily: FONT, fontWeight: 900, fontSize: 96, color: T.gold, direction: "rtl"}}>المدينة المنورة</div>
      {/* main card: about 40% of the frame width */}
      <PhotoCard src="Medina_Railway_Station_2016.jpg"
        label="صورة حديثة · محطة المدينة" credit="تصوير: الدبوني · CC BY-SA 4.0 · معدلة لونياً" w={768} photoH={300} fs={30}
        style={{left: 1000, top: 70, transform: "rotate(-3deg)"}} />
      <PhotoCard src="Bij_r_Na_f_Befestigte_Station_der_i_zbahn_74_km_n_rdlich_von.jpg" enterAt={ENTER.bijar}
        label="محطة الحجاز، 74 كم شمال المدينة (1910)" credit="تصوير: Moritz · الملك العام" w={330} photoH={200} fs={22} lines={2}
        style={{left: 820, top: 470, transform: "rotate(2deg)"}} />
      <PhotoCard src="Buiding_the_Hejaz_Railway.jpg" enterAt={ENTER.buiding}
        label="عمال يبنون سكة الحجاز (نحو 1905)" credit="تصوير: James Nicholson · الملك العام" w={330} photoH={170} fs={22} lines={2}
        style={{left: 1440, top: 560, transform: "rotate(-2deg)"}} />
    </>
  );
};

// ---------- Scene 2: counter (40 → 5, synced to the words) with map and caravan ----------
const Scene2: React.FC = () => {
  const f = useCurrentFrame();
  const shown = f >= C.num40;
  const five = f >= C.num5;
  const val = five ? 5 : 40;
  const barVal = five ? interpolate(f, [C.num5, C.num5 + 8], [40, 5], {...CLAMP, easing: Easing.out(Easing.cubic)}) : 40;
  const label = !shown ? "" : five ? "أيام" : "يوم";
  const caravan = interpolate(f, [CAR.start, CAR.end], [0, 1], CLAMP);
  const caravanO = interpolate(f, [CAR.start, CAR.start + 12, CAR.end, CAR.end + 8], [0, 1, 1, 0], CLAMP);
  return (
    <>
      <MapLayer rect={MAP2} p={P2} routeP={1} mecca={0} note={0} caravan={caravan} caravanO={caravanO} countries={false} />
      <div style={{position: "absolute", left: 110, top: 206, fontFamily: FONT, fontWeight: 700, fontSize: 24, color: T.white, direction: "rtl"}}>المصدر: MDPI Religions 2026</div>
      {/* number and unit sit in one row, so the unit can never cover the number */}
      <div style={{position: "absolute", left: 110, top: 236, display: "flex", flexDirection: "row", alignItems: "baseline", gap: 36, direction: "ltr", opacity: shown ? 1 : 0}}>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 280, color: T.gold, lineHeight: 1, fontVariantNumeric: "tabular-nums"}}>{val}</div>
        <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 64, color: T.gold, direction: "rtl"}}>{label}</div>
      </div>
      <div style={{position: "absolute", left: 120, top: 492, width: 700, height: 36, background: rgba(T.offWhite, 0.12)}}>
        <div style={{width: (700 * (shown ? barVal : 40)) / 40, height: 36, background: T.gold, opacity: shown ? 1 : 0}} />
      </div>
      <PhotoCard src="Buiding_the_Hejaz_Railway.jpg"
        label="عمال يبنون سكة الحجاز (نحو 1905)" credit="تصوير: James Nicholson · الملك العام" w={560} photoH={160} fs={30} lines={2}
        style={{left: 600, top: 530, transform: "rotate(2deg)"}} />
      <PhotoCard src="SHR_Strecke_Dar_a_Bosra.jpg"
        label="صورة حديثة · خط درعا–بصرى" credit="تصوير: Reinhard Dietrich · CC BY-SA 3.0" w={560} photoH={160} fs={30} lines={1}
        style={{left: 110, top: 548, transform: "rotate(-2deg)"}} />
    </>
  );
};

// ---------- Scene 3: Medina → Mecca on real coordinates. Two photo cards (Hejaz line, not Haramain) ----------
const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const routeP = interpolate(f, [0, 60], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
  const mecca = interpolate(f, [MECCA_ON, MECCA_ON + 15], [0, 1], CLAMP);
  const note = interpolate(f, [40, 60], [0, 1], CLAMP);
  return (
    <>
      <MapLayer rect={MAP3} p={P3} routeP={routeP} mecca={mecca} note={note} caravan={0} caravanO={0} countries />
      <PhotoCard src="Wadi_Rum_railway_track_Hejaz_railway_Jordan.jpg"
        label="صورة حديثة · سكة حديد الحجاز في وادي رم (الأردن)" credit="تصوير: Vyacheslav Argenberg · CC BY 4.0" w={616} photoH={260} fs={34} lines={2}
        style={{left: 1190, top: 400, transform: "rotate(2deg)"}} />
      <PhotoCard src="Abandoned_Hijaz_Railway_station_north_western_Saudi_Arabia.jpg"
        label="صورة حديثة · محطة مهجورة على خط الحجاز" credit="تصوير: Richard Mortel · CC BY 2.0" w={616} photoH={260} fs={34} lines={2}
        style={{left: 1150, top: 110, transform: "rotate(-2deg)"}} />
    </>
  );
};

// ---------- Scene 4: timeline; 1864 is written from the start of its sentence ----------
const Scene4: React.FC = () => {
  const f = useCurrentFrame();
  const LX = 560; // old idea
  const RX = 1400; // the train
  const lineW = interpolate(f, [0, 40], [0, 1500], {...CLAMP, easing: Easing.out(Easing.cubic)});
  const rightO = interpolate(f, [0, 12], [0, 1], CLAMP);
  const backP = interpolate(f, [T4.nerja, T4.lora + 8], [0, 1], {...CLAMP, easing: Easing.inOut(Easing.cubic)});
  const headX = RX - backP * (RX - LX);
  const leftO = interpolate(f, [T4.fekra, T4.fekra + 10], [0, 1], CLAMP);
  const yearO = interpolate(f, [T4.y1864, T4.y1864 + 6], [0, 1], CLAMP);
  const yearS = interpolate(f, [T4.y1864, T4.y1864 + 10], [1.25, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
  const LINE_Y = 460;
  const ticks = Array.from({length: 38}, (_, i) => 200 + i * 40);
  return (
    <AbsoluteFill>
      <div style={{position: "absolute", left: 200, top: LINE_Y - 3, width: lineW, height: 6, background: rgba(T.offWhite, 0.5)}} />
      {ticks.map((x) => (
        <div key={x} style={{position: "absolute", left: x, top: LINE_Y - 16, width: 2, height: 32, background: rgba(T.offWhite, 0.3), opacity: lineW > x - 200 ? 1 : 0}} />
      ))}
      <div style={{position: "absolute", left: headX, top: LINE_Y - 9, width: RX - headX, height: 18, background: T.gold, opacity: backP > 0 && f < T4.fekra + 60 ? 1 : 0}} />
      <div style={{position: "absolute", left: RX - 16, top: LINE_Y - 16, width: 32, height: 32, borderRadius: 16, background: T.gold, opacity: rightO}} />
      <div style={{position: "absolute", left: RX - 200, top: 360, width: 400, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 56, color: T.gold, opacity: rightO, direction: "rtl"}}>القطر</div>
      <div style={{position: "absolute", left: LX - 16, top: LINE_Y - 16, width: 32, height: 32, borderRadius: 16, background: T.white, opacity: leftO}} />
      <div style={{position: "absolute", left: LX - 320, top: 360, width: 640, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 56, color: T.white, opacity: leftO, direction: "rtl"}}>الفكرة القديمة</div>
      <div style={{position: "absolute", left: LX - 320, top: 170, width: 640, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 130, color: T.gold, opacity: yearO, transform: `scale(${yearS})`}}>1864</div>
      <PhotoCard src="Buiding_the_Hejaz_Railway.jpg"
        label="عمال يبنون سكة الحجاز (نحو 1905)" credit="James Nicholson · الملك العام" w={476} photoH={170} fs={30} lines={2}
        style={{left: 1140, top: 530}} />
      <PhotoCard src="Turkey_1917_Sul5267.jpg"
        label="طابع إيرادات الحجاز (1917)" credit="الحكومة التركية · الملك العام" w={476} photoH={170} fs={30} lines={2}
        style={{left: 700, top: 530}} />
      <PhotoCard src="Hejaz_Revenue_1913.jpg"
        label="طابع إيرادات سكة الحجاز (1913)" credit="الحكومة العثمانية · الملك العام" w={476} photoH={170} fs={30} lines={2}
        style={{left: 260, top: 530}} />
    </AbsoluteFill>
  );
};

// ---------- Logo: fixed top-left for the whole video (not inside any camera or scene) ----------
const Logo: React.FC = () => (
  <Img src={staticFile("brand/ruwaq-logo.png")} style={{position: "absolute", left: LOGO.left, top: LOGO.top, width: LOGO.width, height: "auto"}} />
);

// ---------- Captions: script text on an off-white strip; word-by-word reveal at the aligned times ----------
type Cue = {a: number; b: number; t: string; w: string[]; wt: number[]};
const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const cue = (data.cues as Cue[]).find((c) => frame >= F(c.a) && frame < F(c.b) + 6);
  if (!cue) return null;
  const aF = F(cue.a);
  const bF = F(cue.b);
  const boxO = interpolate(frame, [aF, aF + 4], [0, 1], CLAMP) * interpolate(frame, [bF, bF + 6], [1, 0], CLAMP);
  return (
    <div style={{position: "absolute", left: 0, right: 0, bottom: 64, display: "flex", justifyContent: "center", opacity: boxO}}>
      <div style={{width: 1720, background: T.offWhite, color: T.ink, padding: "14px 46px 18px", fontFamily: FONT, fontWeight: 700, fontSize: 50, direction: "rtl", textAlign: "right", clipPath: "polygon(0% 8%, 3% 0%, 100% 5%, 98% 100%, 1% 93%)", boxSizing: "border-box"}}>
        {cue.w.map((w, i) => {
          const at = F(cue.wt[i]);
          const alpha = interpolate(frame, [at, at + 4], [0.2, 1], CLAMP);
          return (
            <React.Fragment key={i}>
              <span style={{color: rgba(T.ink, alpha)}}>{w}</span>
              {i < cue.w.length - 1 ? " " : null}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export const Pilot: React.FC<{hasAudio?: boolean}> = ({hasAudio = false}) => (
  <AbsoluteFill style={{background: T.vignette, overflow: "hidden"}}>
    <Defs />
    <Background />
    <Sequence from={S1.from} durationInFrames={S1.len}><Camera len={S1.len} s0={1.0} s1={1.08}><Scene1 /></Camera></Sequence>
    <Sequence from={S2.from} durationInFrames={S2.len}><Camera len={S2.len}><Scene2 /></Camera></Sequence>
    <Sequence from={S3.from} durationInFrames={S3.len}><Camera len={S3.len}><Scene3 /></Camera></Sequence>
    <Sequence from={S4.from} durationInFrames={S4.len}><Camera len={S4.len}><Scene4 /></Camera></Sequence>
    {SWEEPS.map((c) => <Sweep key={c} center={c} />)}
    <Logo />
    <Captions />
    {hasAudio ? <Audio src={staticFile("audio/vo_0_30_v2.wav")} /> : null}
  </AbsoluteFill>
);
