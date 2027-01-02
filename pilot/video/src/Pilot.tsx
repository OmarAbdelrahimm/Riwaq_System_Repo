import React from "react";
import {AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame} from "remotion";
import {FONT} from "./fonts";
import data from "./data.json";
import landRings from "./worldLand.json";
import {T, DUO, rgba} from "./theme";

// Riwaq EP1, full episode: 330 s, 1920x1080, 30 fps. Visual style: v7 (approved for the first 30 s).
// Scene boundaries and on-screen text follow pilot/asr/output/review/storyboard_timing.json and pilot/images/picks.json.
// Photos: only pilot/images/approved (PD, CC BY, CC BY-SA). Credits come from pilot/images/approved/MANIFEST.csv.
// Logo: top-left, 110 px wide, 48 px from the edges, static, colours unchanged.
// Audio is not rendered here: the narration and music are mixed outside and muxed into the final MP4.

const FPS = 30;
const F = (t: number) => Math.round(t * FPS);
const CLAMP = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;
const END = 330;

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

const MAP2: Rect = {x: 930, y: 110, w: 870, h: 740}; // scene 2: Damascus → Medina
const P2 = proj(MAP2, 33.7, 24.0, 31.0);
const MAP3: Rect = {x: 200, y: 110, w: 890, h: 740}; // scene 3: Medina → Mecca
const P3 = proj(MAP3, 33.9, 21.0, 29.1);
const FOCUS: Rect = {x: 560, y: 110, w: 800, h: 740}; // route maps, Damascus → Mecca
const PF = proj(FOCUS, 34.2, 19.8, 32.5);
const WIDE: Rect = {x: 640, y: 120, w: 1140, h: 740}; // wide maps (Hejaz, Yemen, Suez, Aqaba)
const PW = proj(WIDE, 36.2, 12.3, 19.0);
const WORLD: Rect = {x: 440, y: 110, w: 1100, h: 740}; // donation map: Morocco to India
const PWORLD = proj(WORLD, 62, 8, -12);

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

// Frame wipe between scenes (v7 style). center = absolute frame of the cut.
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

// Slow push-in with drift. Every scene has motion from its first frame.
const Camera: React.FC<{len: number; s0?: number; s1?: number; children: React.ReactNode}> = ({len, s0 = 1.02, s1 = 1.06, children}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, len], [s0, s1], CLAMP);
  const x = interpolate(f, [0, len], [22, -22], CLAMP);
  const y = interpolate(f, [0, len], [10, -10], CLAMP);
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

// Photo slot: duotone photo. fit "contain" keeps a whole map or drawing visible.
const PhotoSlot: React.FC<{src: string; w: number; h: number; fit?: "cover" | "contain"}> = ({src, w, h, fit = "cover"}) => (
  <div style={{position: "relative", width: w, height: h, overflow: "hidden", background: T.duoShadow, filter: "url(#duotone)"}}>
    <img src={src} style={{width: "100%", height: "100%", objectFit: fit, display: "block"}} />
  </div>
);

// Framed photo card: description lines, then one credit line (photographer and licence).
// enterAt: local frame at which the card slides in from the right (optional).
const PhotoCard: React.FC<{
  src: string; label: string; credit: string; w: number; photoH: number; fs: number;
  style: React.CSSProperties; enterAt?: number; lines?: number; fit?: "cover" | "contain";
}> = ({src, label, credit, w, photoH, fs, style, enterAt, lines = 1, fit = "cover"}) => {
  const frame = useCurrentFrame();
  const slide = enterAt === undefined ? 0 : interpolate(frame, [enterAt, enterAt + 16], [900, 0], {...CLAMP, easing: Easing.out(Easing.cubic)});
  const op = enterAt === undefined ? 1 : interpolate(frame, [enterAt, enterAt + 6], [0, 1], CLAMP);
  const {transform, ...rest} = style as {transform?: string} & React.CSSProperties;
  const creditFs = Math.max(16, Math.round(fs * 0.72));
  // Estimate wrapped lines so the frame always covers the text: no clipped or overflowing credit.
  const labelLines = Math.max(lines, Math.ceil((label.length * fs * 0.6) / (w - 28)));
  const creditLines = Math.max(1, Math.ceil((credit.length * creditFs * 0.6) / (w - 28)));
  const textH = Math.round(labelLines * fs * 1.25 + 4 + creditLines * creditFs * 1.25 + 6);
  return (
    <Card style={{width: w, height: photoH + 28 + textH, ...rest, transform: `translateX(${slide}px) ${transform ?? ""}`, opacity: op}}>
      <PhotoSlot src={staticFile(`photos/${src}`)} w={w - 28} h={photoH} fit={fit} />
      <div style={{marginTop: 12, fontFamily: FONT, direction: "rtl", color: T.ink, lineHeight: 1.25}}>
        <div style={{fontWeight: 900, fontSize: fs}}>{label}</div>
        <div style={{fontWeight: 700, fontSize: creditFs, marginTop: 4}}>{credit}</div>
      </div>
    </Card>
  );
};

// ---------- map layer used by scenes 2 and 3 (v7) ----------
const MapLayer: React.FC<{
  rect: Rect; p: Proj; routeP: number; mecca: number; note: number;
  caravan: number; caravanO: number; countries: boolean; id: string;
}> = ({rect, p, routeP, mecca, note, caravan, caravanO, countries, id}) => {
  const routePx = pts(p, ROUTE);
  const [dx, dy] = p(DAM[0], DAM[1]);
  const [mx, my] = p(MED[0], MED[1]);
  const [cx, cy] = p(MEC[0], MEC[1]);
  const head = along(routePx, caravan);
  const label = (x: number, y: number, text: string, size: number, color: string, opacity = 1, dy2 = -26) => (
    <div style={{position: "absolute", left: x + 22, top: y + dy2, fontFamily: FONT, fontWeight: 900, fontSize: size, color, opacity, direction: "rtl", whiteSpace: "nowrap"}}>{text}</div>
  );
  const clipId = `clip-${id}`;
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
      </svg>
      {label(dx, dy, "دمشق", 38, T.white)}
      {label(mx, my, "المدينة", 38, T.white)}
      {mecca > 0 && label(cx, cy, "مكة", 44, T.white, mecca)}
      {note > 0 && <div style={{position: "absolute", left: mx + 26, top: my - 120, fontFamily: FONT, fontWeight: 900, fontSize: 36, color: T.gold, opacity: note, direction: "rtl", whiteSpace: "nowrap"}}>القطر وقف هنا</div>}
      {caravanO > 0 && <div style={{position: "absolute", left: rect.x + rect.w - 460, top: rect.y + 280, width: 420, textAlign: "right", fontFamily: FONT, fontWeight: 700, fontSize: 24, color: T.white, opacity: caravanO * 0.9, direction: "rtl", whiteSpace: "nowrap"}}>رسم تخيلي · قافلة</div>}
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

// ---------- scene 1: 1908 (v7). Main card and 1908 from frame 0; two cards slide in at 2.9 s and 5.5 s ----------
const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const titleO = interpolate(f, [24, 40], [0, 1], CLAMP);
  return (
    <>
      <div style={{position: "absolute", left: 110, top: 200, fontFamily: FONT, fontWeight: 900, fontSize: 250, color: T.gold, lineHeight: 1}}>1908</div>
      <div style={{position: "absolute", left: 110, top: 480, opacity: titleO, fontFamily: FONT, fontWeight: 900, fontSize: 96, color: T.gold, direction: "rtl"}}>المدينة المنورة</div>
      <PhotoCard src="Medina_Railway_Station_2016.jpg"
        label="صورة حديثة · محطة المدينة" credit="تصوير: الدبونى · CC BY-SA 4.0 · معدلة لونياً" w={768} photoH={300} fs={30}
        style={{left: 1000, top: 70, transform: "rotate(-3deg)"}} />
      <PhotoCard src="Bij_r_Na_f_Befestigte_Station_der_i_zbahn_74_km_n_rdlich_von.jpg" enterAt={F(2.9)}
        label="محطة الحجاز، 74 كم شمال المدينة" credit="تصوير: Moritz · الملك العام" w={330} photoH={200} fs={22} lines={2}
        style={{left: 820, top: 470, transform: "rotate(2deg)"}} />
      <PhotoCard src="Buiding_the_Hejaz_Railway.jpg" enterAt={F(5.5)}
        label="عمال يبنون سكة الحجاز · صورة قديمة" credit="تصوير: James Nicholson · الملك العام" w={330} photoH={170} fs={22} lines={2}
        style={{left: 1440, top: 560, transform: "rotate(-2deg)"}} />
    </>
  );
};

// ---------- scene 2: counter 40 → 5 (synced to the words), Damascus → Medina map, caravan (v7) ----------
const Scene2: React.FC<{t0: number}> = ({t0}) => {
  const f = useCurrentFrame();
  const r = (t: number) => F(t) - F(t0);
  const shown = f >= r(13.66);
  const five = f >= r(16.04);
  const val = five ? 5 : 40;
  const barVal = five ? interpolate(f, [r(16.04), r(16.04) + 8], [40, 5], {...CLAMP, easing: Easing.out(Easing.cubic)}) : 40;
  const label = !shown ? "" : five ? "أيام" : "يوم";
  const caravan = interpolate(f, [r(8.0), r(13.5)], [0, 1], CLAMP);
  const caravanO = interpolate(f, [r(8.0), r(8.0) + 12, r(13.5), r(13.5) + 8], [0, 1, 1, 0], CLAMP);
  return (
    <>
      <MapLayer id="s2" rect={MAP2} p={P2} routeP={1} mecca={0} note={0} caravan={caravan} caravanO={caravanO} countries={false} />
      <div style={{position: "absolute", left: 110, top: 206, fontFamily: FONT, fontWeight: 700, fontSize: 24, color: T.white, direction: "rtl"}}>المصدر: Diyanet Haber</div>
      {/* number and unit sit in one row, so the unit can never cover the number */}
      <div style={{position: "absolute", left: 110, top: 236, display: "flex", flexDirection: "row", alignItems: "baseline", gap: 36, direction: "ltr", opacity: shown ? 1 : 0}}>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 280, color: T.gold, lineHeight: 1, fontVariantNumeric: "tabular-nums"}}>{val}</div>
        <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 64, color: T.gold, direction: "rtl"}}>{label}</div>
      </div>
      <div style={{position: "absolute", left: 120, top: 492, width: 700, height: 36, background: rgba(T.offWhite, 0.12)}}>
        <div style={{width: (700 * (shown ? barVal : 40)) / 40, height: 36, background: T.gold, opacity: shown ? 1 : 0}} />
      </div>
      <PhotoCard src="SHR_Strecke_Dar_a_Bosra.jpg"
        label="صورة حديثة · خط درعا–بصرى" credit="تصوير: Reinhard Dietrich · CC BY-SA 3.0" w={520} photoH={160} fs={30} lines={1}
        style={{left: 110, top: 548, transform: "rotate(-2deg)"}} />
      <PhotoCard src="Buiding_the_Hejaz_Railway.jpg"
        label="عمال يبنون سكة الحجاز · صورة قديمة" credit="تصوير: James Nicholson · الملك العام" w={560} photoH={160} fs={30} lines={2}
        style={{left: 662, top: 530, transform: "rotate(2deg)"}} />
    </>
  );
};

// ---------- scene 3: Medina → Mecca on real coordinates, two photo cards (v7) ----------
const Scene3: React.FC<{t0: number}> = ({t0}) => {
  const f = useCurrentFrame();
  const r = (t: number) => F(t) - F(t0);
  const routeP = interpolate(f, [0, 60], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
  const mecca = interpolate(f, [r(21.72), r(21.72) + 15], [0, 1], CLAMP);
  const note = interpolate(f, [40, 60], [0, 1], CLAMP);
  return (
    <>
      <MapLayer id="s3" rect={MAP3} p={P3} routeP={routeP} mecca={mecca} note={note} caravan={0} caravanO={0} countries />
      <PhotoCard src="Wadi_Rum_railway_track_Hejaz_railway_Jordan.jpg"
        label="صورة حديثة · سكة حديد الحجاز في وادي رم (الأردن)" credit="تصوير: Vyacheslav Argenberg · CC BY 4.0" w={616} photoH={260} fs={34} lines={2}
        style={{left: 1190, top: 400, transform: "rotate(2deg)"}} />
      <PhotoCard src="Abandoned_Hijaz_Railway_station_north_western_Saudi_Arabia.jpg"
        label="صورة حديثة · محطة مهجورة على خط الحجاز" credit="تصوير: Richard Mortel · CC BY 2.0" w={616} photoH={260} fs={34} lines={2}
        style={{left: 1150, top: 110, transform: "rotate(-2deg)"}} />
    </>
  );
};

// ---------- scene 4: 1864 timeline (v7). 1864 is written from the start of its sentence ----------
const Scene4: React.FC<{t0: number}> = ({t0}) => {
  const f = useCurrentFrame();
  const r = (t: number) => F(t) - F(t0);
  const LX = 560; // old idea
  const RX = 1400; // the train
  const lineW = interpolate(f, [0, 40], [0, 1500], {...CLAMP, easing: Easing.out(Easing.cubic)});
  const rightO = interpolate(f, [0, 12], [0, 1], CLAMP);
  const backP = interpolate(f, [r(25.5), r(26.26) + 8], [0, 1], {...CLAMP, easing: Easing.inOut(Easing.cubic)});
  const headX = RX - backP * (RX - LX);
  const leftO = interpolate(f, [r(27.06), r(27.06) + 10], [0, 1], CLAMP);
  const yearO = interpolate(f, [r(28.44), r(28.44) + 6], [0, 1], CLAMP);
  const yearS = interpolate(f, [r(28.44), r(28.44) + 10], [1.25, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
  const LINE_Y = 460;
  const ticks = Array.from({length: 38}, (_, i) => 200 + i * 40);
  return (
    <AbsoluteFill>
      <div style={{position: "absolute", left: 200, top: LINE_Y - 3, width: lineW, height: 6, background: rgba(T.offWhite, 0.5)}} />
      {ticks.map((x) => (
        <div key={x} style={{position: "absolute", left: x, top: LINE_Y - 16, width: 2, height: 32, background: rgba(T.offWhite, 0.3), opacity: lineW > x - 200 ? 1 : 0}} />
      ))}
      <div style={{position: "absolute", left: headX, top: LINE_Y - 9, width: RX - headX, height: 18, background: T.gold, opacity: backP > 0 && f < r(27.06) + 60 ? 1 : 0}} />
      <div style={{position: "absolute", left: RX - 16, top: LINE_Y - 16, width: 32, height: 32, borderRadius: 16, background: T.gold, opacity: rightO}} />
      <div style={{position: "absolute", left: RX - 200, top: 360, width: 400, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 56, color: T.gold, opacity: rightO, direction: "rtl"}}>القطر</div>
      <div style={{position: "absolute", left: LX - 16, top: LINE_Y - 16, width: 32, height: 32, borderRadius: 16, background: T.white, opacity: leftO}} />
      <div style={{position: "absolute", left: LX - 320, top: 360, width: 640, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 56, color: T.white, opacity: leftO, direction: "rtl"}}>الفكرة القديمة</div>
      <div style={{position: "absolute", left: LX - 320, top: 170, width: 640, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 130, color: T.gold, opacity: yearO, transform: `scale(${yearS})`}}>1864</div>
      <PhotoCard src="Buiding_the_Hejaz_Railway.jpg"
        label="عمال يبنون سكة الحجاز · صورة قديمة" credit="James Nicholson · الملك العام" w={476} photoH={170} fs={30} lines={2}
        style={{left: 1244, top: 530}} />
      <PhotoCard src="Turkey_1917_Sul5267.jpg"
        label="طابع إيرادات (1917)" credit="الحكومة التركية · الملك العام" w={476} photoH={170} fs={30} lines={2}
        style={{left: 722, top: 530}} />
      <PhotoCard src="Hejaz_Revenue_1913.jpg"
        label="طابع إيرادات سكة الحجاز (1913)" credit="الحكومة العثمانية · الملك العام" w={476} photoH={170} fs={30} lines={2}
        style={{left: 200, top: 530}} />
    </AbsoluteFill>
  );
};

// ---------- generic scene types ----------
type PhotoSpec = {
  src: string; label: string; credit: string; x: number; y: number; w: number; photoH: number; fs: number;
  lines?: number; rot: number; fit?: "cover" | "contain";
};
type MapSpec = {
  view: "focus" | "wide" | "world";
  source?: string;
  route?: boolean;
  breaks?: number[];
  dashed?: boolean;
  dashAt?: number;
  points?: {lo: number; la: number; label: string; gold?: boolean; left?: boolean}[];
  regions?: {lo: number; la: number; t: string}[];
  dots?: [number, number][];
  dotNames?: {t: string; left?: boolean}[];
  dotsAt?: number;
  note?: {lo: number; la: number; t: string};
  tag?: string;
};
type Scene = {
  n: number; t0: number;
  kind: "opener" | "counter40" | "route3" | "timeline1864" | "card" | "photos" | "map" | "counter" | "timeline" | "drawing";
  title?: string; sub?: string;
  photos?: PhotoSpec[];
  map?: MapSpec;
  items?: string[];
  axis?: [number, number];
  markers?: {year: number; at: number; label: string}[];
  drawing?: "caravan" | "siege";
  label?: string;
  sweep?: boolean;
};

// Title card: gold title, white second line, gold rule that draws in.
const CardScene: React.FC<{s: Scene}> = ({s}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 12], [0, 1], CLAMP);
  const rise = interpolate(f, [0, 16], [30, 0], {...CLAMP, easing: Easing.out(Easing.cubic)});
  const rule = interpolate(f, [8, 40], [0, 620], {...CLAMP, easing: Easing.out(Easing.cubic)});
  const subO = interpolate(f, [30, 48], [0, 1], CLAMP);
  return (
    <AbsoluteFill style={{alignItems: "center", justifyContent: "center", direction: "rtl"}}>
      <div style={{width: 1500, textAlign: "center", opacity: o, transform: `translateY(${rise}px)`}}>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 112, color: T.gold, lineHeight: 1.25}}>{s.title}</div>
        <div style={{width: rule, height: 4, background: T.gold, margin: "28px auto"}} />
        {s.sub ? <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 52, color: T.white, lineHeight: 1.4, opacity: subO}}>{s.sub}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

// Photo cards: one to three, each with its real description, photographer and licence.
// A single photo is enlarged to about 55% of the frame width (1056 px) and centred, so it is never a small lone card.
const soloSpec = (p: PhotoSpec): PhotoSpec => ({...p, x: 432, y: 110, w: 1056, photoH: 560, fs: Math.max(p.fs, 36), lines: 1});
const PhotosScene: React.FC<{s: Scene}> = ({s}) => {
  const list = s.photos ?? [];
  const items = list.length === 1 ? [soloSpec(list[0])] : list;
  return (
    <AbsoluteFill>
      {items.map((p, i) => (
        <PhotoCard key={p.src + i} src={p.src} label={p.label} credit={p.credit} w={p.w} photoH={p.photoH} fs={p.fs}
          lines={p.lines} fit={p.fit} style={{left: p.x, top: p.y, transform: `rotate(${p.rot}deg)`}} />
      ))}
    </AbsoluteFill>
  );
};

// Country outlines (world-atlas 50m, Natural Earth, public domain) in the map's own projection.
const ringPath = (ring: number[][], p: Proj): string =>
  ring.map(([lo, la], i) => {
    const [x, y] = p(lo, la);
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ") + " Z";

// Map scene: route draws in over 2 s; optional breaks, dashed continuation, dots, regions and a note.
const MapScene: React.FC<{s: Scene; t0: number}> = ({s, t0}) => {
  const f = useCurrentFrame();
  const r = (t: number) => F(t) - F(t0);
  const m = s.map as MapSpec;
  const wide = m.view === "wide";
  const world = m.view === "world";
  const rect = world ? WORLD : wide ? WIDE : FOCUS;
  const p = world ? PWORLD : wide ? PW : PF;
  const routePx = pts(p, ROUTE);
  const routeP = m.route ? interpolate(f, [0, 60], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)}) : 0;
  const dashAt = m.dashAt ?? t0;
  const dashO = m.dashed ? interpolate(f, [r(dashAt), r(dashAt) + 20], [0, 1], CLAMP) : 0;
  const [mx, my] = p(MED[0], MED[1]);
  const [cx, cy] = p(MEC[0], MEC[1]);
  const dotO = (i: number) => interpolate(f, [r(m.dotsAt ?? t0) + i * 4, r(m.dotsAt ?? t0) + i * 4 + 12], [0, 1], CLAMP);
  const noteO = interpolate(f, [40, 60], [0, 1], CLAMP);
  return (
    <AbsoluteFill>
      <div style={{position: "absolute", left: rect.x, top: rect.y, width: rect.w, height: rect.h, border: `2px solid ${rgba(T.offWhite, 0.22)}`, background: rgba(T.offWhite, 0.03)}} />
      {m.source && <div style={{position: "absolute", left: 110, top: 206, fontFamily: FONT, fontWeight: 700, fontSize: 24, color: T.white, direction: "rtl"}}>{m.source}</div>}
      <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{position: "absolute", inset: 0}}>
        <defs><clipPath id={`clip-${s.n}`}><rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} /></clipPath></defs>
        {world && <path clipPath={`url(#clip-${s.n})`} d={(landRings as number[][][]).map((r) => ringPath(r, p)).join(" ")} fill={rgba(T.offWhite, 0.07)} stroke={rgba(T.mapCoast, 0.5)} strokeWidth="2" strokeLinejoin="round" />}
        <path clipPath={`url(#clip-${s.n})`} d={polyStr(pts(p, COAST))} fill="none" stroke={rgba(T.mapCoast, 0.3)} strokeWidth="3" />
        {m.route && <path d={polyStr(routePx)} fill="none" stroke={T.mapRoute} strokeWidth="9" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - routeP} />}
        {m.dashed && <path d={`M${mx} ${my} L${cx} ${cy}`} fill="none" stroke={T.white} strokeWidth="6" strokeDasharray="14 12" opacity={dashO} />}
        {m.breaks && m.breaks.map((b, i) => {
          const [bx, by] = along(routePx, b);
          const o = interpolate(f, [30 + i * 15, 42 + i * 15], [0, 1], CLAMP);
          return (
            <g key={i} opacity={o} stroke={T.gold} strokeWidth="5">
              <line x1={bx - 12} y1={by - 12} x2={bx + 12} y2={by + 12} />
              <line x1={bx + 12} y1={by - 12} x2={bx - 12} y2={by + 12} />
            </g>
          );
        })}
        {m.dots && m.dots.map(([lo, la], i) => {
          const [qx, qy] = p(lo, la);
          return <circle key={i} cx={qx} cy={qy} r="10" fill={T.gold} opacity={dotO(i)} />;
        })}
        {m.points && m.points.map((pt, i) => {
          const [qx, qy] = p(pt.lo, pt.la);
          return <circle key={i} cx={qx} cy={qy} r={pt.gold ? 15 : 13} fill={pt.gold ? T.gold : T.white} />;
        })}
      </svg>
      {m.dotNames && m.dotNames.map((d, i) => {
        const [qx, qy] = p(DONATION_DOTS[i][0], DONATION_DOTS[i][1]);
        const pos = d.left ? {right: 1920 - qx + 22} : {left: qx + 22};
        return <div key={d.t} style={{position: "absolute", ...pos, top: qy - 26, fontFamily: FONT, fontWeight: 900, fontSize: 40, color: T.white, direction: "rtl", whiteSpace: "nowrap", opacity: dotO(i)}}>{d.t}</div>;
      })}
      {m.points && m.points.map((pt) => {
        const [qx, qy] = p(pt.lo, pt.la);
        return (
          <div key={pt.label} style={{position: "absolute", left: pt.left ? qx - 22 - 400 : qx + 22, width: pt.left ? 400 : undefined, textAlign: pt.left ? "left" : undefined, top: qy - 26, fontFamily: FONT, fontWeight: 900, fontSize: 38, color: pt.gold ? T.gold : T.white, direction: "rtl", whiteSpace: "nowrap"}}>{pt.label}</div>
        );
      })}
      {m.regions && m.regions.map((rg) => {
        const [qx, qy] = p(rg.lo, rg.la);
        return <div key={rg.t} style={{position: "absolute", left: qx, top: qy - 16, fontFamily: FONT, fontWeight: 700, fontSize: 30, color: rgba(T.white, 0.6), direction: "rtl", whiteSpace: "nowrap"}}>{rg.t}</div>;
      })}
      {m.note && (() => {
        const [qx, qy] = p(m.note.lo, m.note.la);
        return <div style={{position: "absolute", left: qx, top: qy, fontFamily: FONT, fontWeight: 900, fontSize: 36, color: T.gold, opacity: noteO, direction: "rtl", whiteSpace: "nowrap"}}>{m.note.t}</div>;
      })()}
      {m.dashed && <div style={{position: "absolute", left: cx + 22, top: cy - 26, fontFamily: FONT, fontWeight: 900, fontSize: 44, color: T.white, opacity: dashO, direction: "rtl"}}>مكة</div>}
      {m.tag && <div style={{position: "absolute", left: 110, top: 206, fontFamily: FONT, fontWeight: 900, fontSize: 36, color: T.ink, background: T.offWhite, padding: "6px 22px", direction: "rtl"}}>{m.tag}</div>}
    </AbsoluteFill>
  );
};

// Counter: a number that counts up, with its items appearing one by one on the right.
const CounterScene: React.FC<{s: Scene}> = ({s}) => {
  const f = useCurrentFrame();
  const items = s.items ?? [];
  const shownCount = items.map((_, i) => interpolate(f, [12 + i * 24, 24 + i * 24], [0, 1], CLAMP));
  const n = Math.round(interpolate(f, [0, 12 + items.length * 24], [0, items.length], CLAMP));
  return (
    <AbsoluteFill style={{direction: "ltr"}}>
      <div style={{position: "absolute", left: 200, top: 300, fontFamily: FONT, fontWeight: 900, fontSize: 340, color: T.gold, lineHeight: 1, fontVariantNumeric: "tabular-nums"}}>{n}</div>
      <div style={{position: "absolute", left: 200, top: 680, fontFamily: FONT, fontWeight: 900, fontSize: 60, color: T.gold, direction: "rtl"}}>{s.title}</div>
      <div style={{position: "absolute", left: 980, top: 300, width: 800, direction: "rtl"}}>
        {items.map((it, i) => (
          <div key={it} style={{fontFamily: FONT, fontWeight: 700, fontSize: 52, color: T.white, opacity: shownCount[i], padding: "14px 0", borderBottom: `2px solid ${rgba(T.offWhite, 0.25)}`, transform: `translateX(${(1 - shownCount[i]) * 40}px)`}}>{it}</div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// Timeline: an axis whose line draws to each marker; the year and label appear at the marker's time.
const TimelineScene: React.FC<{s: Scene; t0: number}> = ({s, t0}) => {
  const f = useCurrentFrame();
  const r = (t: number) => F(t) - F(t0);
  const [a, b] = s.axis ?? [1900, 1910];
  const X = (yr: number) => 200 + ((yr - a) / (b - a)) * 1500;
  const LINE_Y = 520;
  const ticks = Array.from({length: b - a + 1}, (_, i) => a + i);
  const mk = s.markers ?? [];
  const lastAt = mk.length ? mk[mk.length - 1].at : t0;
  const drawP = interpolate(f, [0, Math.max(r(lastAt), 30)], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill>
      <div style={{position: "absolute", left: 200, top: LINE_Y - 3, width: 1500 * drawP, height: 6, background: rgba(T.offWhite, 0.5)}} />
      {ticks.map((yr) => (
        <div key={yr} style={{position: "absolute", left: X(yr), top: LINE_Y - 14, width: 2, height: 28, background: rgba(T.offWhite, 0.35), opacity: drawP}} />
      ))}
      {mk.map((m) => {
        const o = interpolate(f, [r(m.at), r(m.at) + 10], [0, 1], CLAMP);
        const sc = interpolate(f, [r(m.at), r(m.at) + 10], [1.25, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
        return (
          <React.Fragment key={m.year}>
            <div style={{position: "absolute", left: X(m.year) - 16, top: LINE_Y - 16, width: 32, height: 32, borderRadius: 16, background: T.gold, opacity: o}} />
            <div style={{position: "absolute", left: X(m.year) - 300, top: 270, width: 600, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 130, color: T.gold, opacity: o, transform: `scale(${sc})`}}>{m.year}</div>
            <div style={{position: "absolute", left: X(m.year) - 460, top: 600, width: 920, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 48, color: T.white, opacity: o, direction: "rtl", lineHeight: 1.35}}>{m.label}</div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

// Scene 5: two approved photos from frame 0 (money and building difficulties), then the 1900 timeline marker.
const Scene5: React.FC<{s: Scene; t0: number}> = ({s, t0}) => {
  const f = useCurrentFrame();
  const r = (t: number) => F(t) - F(t0);
  const photoO = interpolate(f, [r(36.6), r(37.0)], [1, 0], CLAMP);
  return (
    <>
      {photoO > 0 && (
        <AbsoluteFill style={{opacity: photoO}}>
          <PhotoCard src="Buiding_the_Hejaz_Railway.jpg" label="عمال يبنون سكة الحجاز · صورة قديمة" credit="تصوير: James Nicholson · الملك العام"
            w={620} photoH={380} fs={34} lines={2} style={{left: 140, top: 230, transform: "rotate(-2deg)"}} />
          <PhotoCard src="Bij_r_Na_f_Befestigte_Station_der_i_zbahn_74_km_n_rdlich_von.jpg" label="محطة الحجاز المحصّنة، 74 كم شمال المدينة" credit="تصوير: Moritz · الملك العام"
            w={620} photoH={380} fs={34} lines={2} style={{left: 1160, top: 260, transform: "rotate(2deg)"}} />
        </AbsoluteFill>
      )}
      {f >= r(37.0) && <TimelineScene s={s} t0={t0} />}
    </>
  );
};

// Drawings are labelled "رسم تخيلي". Simple animated shapes, no photos.
const DrawingScene: React.FC<{s: Scene}> = ({s}) => {
  const f = useCurrentFrame();
  const chipO = interpolate(f, [0, 12], [0, 1], CLAMP);
  return (
    <AbsoluteFill>
      <div style={{position: "absolute", left: 110, top: 240, opacity: chipO, fontFamily: FONT, fontWeight: 900, fontSize: 40, color: T.ink, background: T.offWhite, padding: "8px 24px", direction: "rtl"}}>رسم تخيلي</div>
      <div style={{position: "absolute", left: 110, top: 310, fontFamily: FONT, fontWeight: 700, fontSize: 52, color: T.white, direction: "rtl"}}>{s.label}</div>
      {s.drawing === "caravan" && (
        <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{position: "absolute", inset: 0}}>
          <path d="M 300 820 Q 900 560 1650 700" fill="none" stroke={T.mapRoute} strokeWidth="6" strokeDasharray="16 14" />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const u = (f / 150 + i * 0.07) % 1;
            const x = 300 + u * 1350;
            const y = 820 - 260 * Math.sin(u * Math.PI) * 0.5 - u * 120;
            return (
              <g key={i} transform={`translate(${x}, ${y})`} fill={T.gold}>
                <ellipse cx="0" cy="0" rx="26" ry="14" />
                <rect x="-22" y="-2" width="4" height="22" />
                <rect x="-10" y="-2" width="4" height="22" />
                <rect x="10" y="-2" width="4" height="22" />
                <rect x="20" y="-2" width="4" height="22" />
                <circle cx="24" cy="-18" r="9" />
              </g>
            );
          })}
        </svg>
      )}
      {s.drawing === "siege" && (
        <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{position: "absolute", inset: 0}}>
          <circle cx="1300" cy="560" r="230" fill="none" stroke={T.offWhite} strokeWidth="6" strokeDasharray="30 18" transform={`rotate(${f * 0.6} 1300 560)`} />
          <circle cx="1300" cy="560" r="150" fill="none" stroke={T.mapRoute} strokeWidth="5" />
          {Array.from({length: 12}, (_, i) => {
            const a = (i / 12) * Math.PI * 2 + f * 0.004;
            return <rect key={i} x={1300 + Math.cos(a) * 230 - 12} y={560 + Math.sin(a) * 230 - 12} width="24" height="24" fill={T.gold} />;
          })}
        </svg>
      )}
    </AbsoluteFill>
  );
};

// ---------- photo specs (credits copied from pilot/images/approved/MANIFEST.csv) ----------
const P_ABANDONED: PhotoSpec = {src: "Abandoned_Hijaz_Railway_station_north_western_Saudi_Arabia.jpg", label: "صورة حديثة · محطة مهجورة وسط الصحراء", credit: "تصوير: Richard Mortel · CC BY 2.0", x: 600, y: 170, w: 760, photoH: 400, fs: 38, lines: 2, rot: -2};
const P_STAMP_1913: PhotoSpec = {src: "Hejaz_Revenue_1913.jpg", label: "طابع إيرادات سكة الحجاز (1913)", credit: "الحكومة العثمانية · الملك العام", x: 140, y: 260, w: 720, photoH: 400, fs: 30, lines: 2, rot: -2};
const P_STAMP_1917: PhotoSpec = {src: "Turkey_1917_Sul5267.jpg", label: "طابع إيرادات (1917)", credit: "الحكومة التركية · الملك العام", x: 1060, y: 260, w: 720, photoH: 400, fs: 30, lines: 2, rot: 2};
const P_BUILDING: PhotoSpec = {src: "Buiding_the_Hejaz_Railway.jpg", label: "عمال يبنون سكة الحجاز · صورة قديمة", credit: "تصوير: James Nicholson · الملك العام", x: 680, y: 190, w: 560, photoH: 400, fs: 34, lines: 2, rot: 1};
const P_BIJAR: PhotoSpec = {src: "Bij_r_Na_f_Befestigte_Station_der_i_zbahn_74_km_n_rdlich_von.jpg", label: "محطة الحجاز المحصّنة، 74 كم شمال المدينة", credit: "تصوير: Moritz · الملك العام", x: 600, y: 170, w: 760, photoH: 460, fs: 34, lines: 2, rot: -2};
const P_WADI: PhotoSpec = {src: "Wadi_Rum_railway_track_Hejaz_railway_Jordan.jpg", label: "صورة حديثة · سكة حديد الحجاز في وادي رم (الأردن)", credit: "تصوير: Vyacheslav Argenberg · CC BY 4.0", x: 600, y: 160, w: 760, photoH: 460, fs: 34, lines: 2, rot: -2};
const P_MEDINA16: PhotoSpec = {src: "Medina_Railway_Station_2016.jpg", label: "صورة حديثة · محطة المدينة", credit: "تصوير: الدبونى · CC BY-SA 4.0 · معدلة لونياً", x: 560, y: 150, w: 860, photoH: 520, fs: 38, lines: 1, rot: -2};
const P_DECLARATION: PhotoSpec = {src: "Declaration_of_the_1908_Revolution_in_Ottoman_Empire.jpg", label: "إعلان ثورة تركيا الفتاة (1908)", credit: "تصوير: Charles Roden Buxton · الملك العام", x: 620, y: 200, w: 640, photoH: 400, fs: 36, lines: 2, rot: -2};
const P_FAISAL: PhotoSpec = {src: "Faisal_and_T_E_Lawrence_and_the_Arab_Revolt_1916_1918_Q58739.jpg", label: "فيصل ولورنس · الثورة العربية (1916–1918)", credit: "تصوير: Lawrence, Thomas Edward · PD-Scan", x: 720, y: 240, w: 400, photoH: 320, fs: 34, lines: 2, rot: -2};
const P_SHR: PhotoSpec = {src: "SHR_Strecke_Dar_a_Bosra.jpg", label: "صورة حديثة · خط درعا–بصرى", credit: "تصوير: Reinhard Dietrich · CC BY-SA 3.0", x: 200, y: 230, w: 640, photoH: 400, fs: 30, lines: 1, rot: -2};
const P_AQABA: PhotoSpec = {src: "Aqaba_Railway_Corporation_BW_1.jpg", label: "صورة حديثة · هيئة سكة حديد العقبة", credit: "تصوير: Berthold Werner · CC BY 3.0", x: 860, y: 300, w: 600, photoH: 400, fs: 30, lines: 1, rot: 2};
const P_HARAMAIN: PhotoSpec = {src: "Haramain_High_Speed_Railway_Station_Interior_2022.jpg", label: "صورة حديثة · قطار الحرمين (2022)", credit: "تصوير: amanderson2 · CC BY 2.0", x: 200, y: 190, w: 860, photoH: 500, fs: 34, lines: 1, rot: -2};
const P_KARTE: PhotoSpec = {src: "Karte_Bahnstrecke_Medina_Mekka.jpg", label: "خريطة · مسار المدينة–مكة", credit: "تصوير: Peter Christener · CC BY-SA 3.0", x: 1150, y: 170, w: 560, photoH: 480, fs: 32, lines: 1, rot: 2, fit: "contain"};

// Donation dots (scene 9): no country names on screen, per the picks.
const DONATION_DOTS: [number, number][] = [
  [77.21, 28.61], [31.24, 30.04], [37.62, 55.75], [-6.84, 34.02],
];
const DONATION_NAMES: {t: string; left?: boolean}[] = [{t: "الهند", left: true}, {t: "مصر"}, {t: "روسيا"}, {t: "المغرب"}];

// ---------- scene list: one entry per storyboard scene (start times from storyboard_timing.json) ----------
const SCENES: Scene[] = [
  {n: 1, t0: 0, kind: "opener"},
  {n: 2, t0: 7.68, kind: "counter40"},
  {n: 3, t0: 16.74, kind: "route3", sweep: true},
  {n: 4, t0: 23.24, kind: "timeline1864", sweep: true},
  {n: 5, t0: 30.52, kind: "timeline", axis: [1895, 1905], markers: [{year: 1900, at: 37.1, label: "1900 · السلطان عبد الحميد الثاني"}]},
  {n: 6, t0: 38.48, kind: "card", sweep: true, title: "الهدف المعلن: خدمة الحجاج", sub: "بس ما كانش الهدف الوحيد"},
  {n: 7, t0: 43.44, kind: "map", map: {view: "wide", route: true, points: [{lo: 32.55, la: 29.97, label: "قناة السويس", left: true}, {lo: 44.21, la: 15.35, label: "اليمن"}, {lo: 39.61, la: 24.47, label: "المدينة", gold: true}]}},
  {n: 8, t0: 55.64, kind: "card", sweep: true, title: "من غير قروض أجنبية", sub: "القرار الأهم في تمويل الخط"},
  {n: 9, t0: 60.96, kind: "map", map: {view: "world", dots: DONATION_DOTS, dotNames: DONATION_NAMES, dotsAt: 61.5, source: "المصدر: Diyanet Haber"}},
  {n: 10, t0: 66.26, kind: "photos", photos: [P_STAMP_1913, P_STAMP_1917]},
  {n: 11, t0: 72.56, kind: "photos", photos: [P_ABANDONED]},
  {n: 12, t0: 79.54, kind: "photos", photos: [P_BUILDING]},
  {n: 13, t0: 86.0, kind: "card", sweep: true, title: "المهندس الألماني مايسنر", sub: "ومعاه مهندسين عثمانيين وأجانب"},
  {n: 14, t0: 92.56, kind: "photos", photos: [{...P_BUILDING, x: 620, y: 200, rot: -2}]},
  {n: 15, t0: 102.28, kind: "photos", photos: [P_BIJAR]},
  {n: 16, t0: 109.38, kind: "photos", photos: [P_WADI]},
  {n: 17, t0: 115.78, kind: "card", sweep: true, title: "كوليرا وإسقربوط", sub: "من قلة الأكل الطازة"},
  {n: 18, t0: 120.54, kind: "map", map: {view: "focus", route: true, points: [{lo: 36.28, la: 33.51, label: "دمشق"}, {lo: 39.61, la: 24.47, label: "المدينة", gold: true}]}},
  {n: 19, t0: 126.92, kind: "photos", photos: [P_MEDINA16]},
  {n: 20, t0: 134.0, kind: "map", map: {view: "focus", route: true, dashed: true, dashAt: 135.5, points: [{lo: 39.61, la: 24.47, label: "المدينة", gold: true}]}},
  {n: 21, t0: 138.28, kind: "card", sweep: true, title: "ما فيش سبب واحد", sub: "فيه كذا حاجة اتجمعت على بعض"},
  {n: 22, t0: 144.26, kind: "drawing", drawing: "caravan", label: "قوافل وجمال وحراس على الطريق"},
  {n: 23, t0: 151.12, kind: "card", sweep: true, title: "هجمات على العمال والخط", sub: "والقطر معناه إن كل ده ممكن يروح"},
  {n: 24, t0: 157.9, kind: "map", map: {view: "focus", route: true, points: [{lo: 39.83, la: 21.42, label: "مكة"}, {lo: 39.61, la: 24.47, label: "المدينة", gold: true}]}},
  {n: 25, t0: 163.3, kind: "card", sweep: true, title: "نفوذهم هيقل", sub: "شريف مكة والقوى المحلية"},
  {n: 26, t0: 172.7, kind: "photos", photos: [P_DECLARATION]},
  {n: 27, t0: 180.06, kind: "card", sweep: true, title: "صاحب المشروع ما بقاش في الحكم", sub: "مقاومة على الأرض، وخوف على النفوذ، ودولة بتتقلب من جوه"},
  {n: 28, t0: 188.54, kind: "map", map: {view: "focus", route: true, points: [{lo: 39.61, la: 24.47, label: "المدينة · آخر محطة", gold: true}]}},
  {n: 29, t0: 193.94, kind: "map", map: {view: "focus", route: true, tag: "خريطة تخطيطية", points: [{lo: 36.28, la: 33.51, label: "دمشق"}, {lo: 39.61, la: 24.47, label: "المدينة", gold: true}]}},
  {n: 30, t0: 199.1, kind: "timeline", sweep: true, axis: [1910, 1920], markers: [{year: 1914, at: 199.84, label: "الدولة العثمانية تدخل الحرب العالمية الأولى"}]},
  {n: 31, t0: 204.22, kind: "map", map: {view: "wide", route: true, points: [{lo: 36.28, la: 33.51, label: "دمشق"}, {lo: 35.0, la: 29.53, label: "العقبة"}, {lo: 39.61, la: 24.47, label: "المدينة", gold: true}]}},
  {n: 32, t0: 211.8, kind: "card", sweep: true, title: "الشريف حسين يعلن الثورة العربية", sub: "يونيو 1916 · بدعم من الإنجليز"},
  {n: 33, t0: 218.2, kind: "map", map: {view: "focus", route: true, breaks: [0.25, 0.5, 0.75], points: [{lo: 36.28, la: 33.51, label: "دمشق"}, {lo: 39.61, la: 24.47, label: "المدينة", gold: true}]}},
  {n: 34, t0: 226.74, kind: "photos", photos: [P_FAISAL]},
  {n: 35, t0: 232.78, kind: "map", map: {view: "wide", route: true, points: [{lo: 35.0, la: 29.53, label: "العقبة"}, {lo: 39.61, la: 24.47, label: "المدينة", gold: true}]}},
  {n: 36, t0: 244.38, kind: "card", sweep: true, title: "فخري باشا رفض يسلّم", sub: "كل ما حتة تتكسر، يصلّحوها بسرعة"},
  {n: 37, t0: 252.38, kind: "drawing", drawing: "siege", label: "المدينة المحاصرة"},
  {n: 38, t0: 260.98, kind: "card", sweep: true, title: "هدنة آخر 1918", sub: "وفخري باشا لسه ما سلّمش"},
  {n: 39, t0: 266.88, kind: "map", map: {view: "focus", route: true, points: [{lo: 39.61, la: 24.47, label: "المدينة", gold: true}]}},
  {n: 40, t0: 274.41, kind: "card", sweep: true, title: "الخط اتقسم", sub: "بعد الحرب، المنطقة اتقسمت والخط اتقسم معاها"},
  {n: 41, t0: 279.63, kind: "map", map: {view: "wide", route: true, tag: "خريطة تخطيطية", regions: [{lo: 36.5, la: 34.4, t: "سوريا"}, {lo: 36.6, la: 31.2, t: "الأردن"}, {lo: 38.9, la: 27.6, t: "السعودية"}]}},
  {n: 42, t0: 286.81, kind: "photos", photos: [P_SHR, P_AQABA]},
  {n: 43, t0: 297.25, kind: "photos", photos: [P_ABANDONED]},
  {n: 44, t0: 302.35, kind: "map", map: {view: "focus", points: [{lo: 39.61, la: 24.47, label: "المدينة", gold: true}], note: {lo: 37.3, la: 27.8, t: "المسار لسه ما اتعلنش"}}},
  {n: 45, t0: 308.15, kind: "card", sweep: true, title: "رؤية وزير النقل التركي", sub: "سكة حجاز حديثة تربط المنطقة"},
  {n: 46, t0: 315.85, kind: "photos", photos: [P_HARAMAIN, P_KARTE]},
  {n: 47, t0: 326.81, kind: "card", sweep: true, title: "القطر وصل مكة في الآخر..", sub: "بس مش القطر ده"},
];

const renderScene = (s: Scene): React.ReactNode => {
  switch (s.kind) {
    case "opener": return <Scene1 />;
    case "counter40": return <Scene2 t0={s.t0} />;
    case "route3": return <Scene3 t0={s.t0} />;
    case "timeline1864": return <Scene4 t0={s.t0} />;
    case "timeline": return s.n === 5 ? <Scene5 s={s} t0={s.t0} /> : <TimelineScene s={s} t0={s.t0} />;
    case "card": return <CardScene s={s} />;
    case "photos": return <PhotosScene s={s} />;
    case "map": return <MapScene s={s} t0={s.t0} />;
    case "counter": return <CounterScene s={s} />;
    case "drawing": return <DrawingScene s={s} />;
    default: return null;
  }
};

// ---------- logo: fixed top-left for the whole video (outside every scene and camera) ----------
const LOGO = {left: 48, top: 48, width: 110};
const Logo: React.FC = () => (
  <Img src={staticFile("brand/ruwaq-logo.png")} style={{position: "absolute", left: LOGO.left, top: LOGO.top, width: LOGO.width, height: "auto"}} />
);

// ---------- captions: script text on an off-white strip; word-by-word reveal at the aligned times ----------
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
    {SCENES.map((s, i) => {
      const t1 = i + 1 < SCENES.length ? SCENES[i + 1].t0 : END;
      const len = F(t1) - F(s.t0);
      return (
        <Sequence key={s.n} from={F(s.t0)} durationInFrames={len}>
          <Camera len={len} s0={1.0} s1={1.07}>{renderScene(s)}</Camera>
        </Sequence>
      );
    })}
    {SCENES.filter((s) => s.sweep).map((s) => <Sweep key={`sw${s.n}`} center={F(s.t0)} />)}
    <Logo />
    <Captions />
    {hasAudio ? <Audio src={staticFile("audio/episode_mix.wav")} /> : null}
  </AbsoluteFill>
);
