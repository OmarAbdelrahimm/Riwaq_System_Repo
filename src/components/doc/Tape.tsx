import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../engine/theme";
import { prog, DOC_EASE, DRAW_EASE } from "./util";
import { toArabicDigits } from "./Cards";

/**
 * E3 «ماذا تقول الأشرطة؟» — tape vocabulary moved into the kit (from ObedienceStyleBible, Phase 0 approved).
 *   Wave           hand-inked waveform bars, RTL reveal (illustrative — never a real recording)
 *   TapeSplice     the ONE motivated transition ("back to the tape"): diagonal 45° splice moving R→L
 *   TwoTracks      SIGNATURE «المساران»: teacher (parchment, top) / learner (gold_light, bottom) on an oxide band
 *                  modes: plain · split (labels drop) · red (shock lines, learner jags) · overlap (reading over the
 *                  scream, red overlap) · flat (learner silent after 330 V)
 *   StepsCard      the five-step procedure (planted L26, pays off §4 + L79)
 *   VersionsBars   condition shares (RTL bars, values from FACT_CHECK; Perry's figure attributed on screen)
 *   TranscriptPages designed pages with blurred lines — never a real transcript
 *   AdSlip         the 1961 ad re-typeset (own typesetting, not the clipping)
 * Timings in SECONDS relative to the parent <Sequence>.
 */
const AR = (v: string | number) => toArabicDigits(v).replace(/\./g, "٫").replace(/%/g, "٪");
const rnd = (i: number, s: number) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const Wave: React.FC<{
  x: number; y: number; w: number; h: number;
  segs: { t0: number; t1: number; amp: number }[];
  reveal: number; color: string; seed: number; bar?: number; flatFrom?: number;
}> = ({ x, y, w, h, segs, reveal, color, seed, bar = 7, flatFrom }) => {
  const n = Math.floor(w / bar);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t = 1 - i / n; // RTL: i = 0 at the right edge
    if (1 - t > reveal) break;
    let a = 0.04 + 0.03 * rnd(i, seed);
    for (const s of segs) if (t <= s.t1 && t >= s.t0) a = Math.max(a, s.amp * (0.35 + 0.65 * rnd(i, seed + 3)) * Math.sin(Math.PI * ((t - s.t0) / (s.t1 - s.t0))) ** 0.4);
    if (flatFrom !== undefined && t < flatFrom) a = 0.012;
    const bh = Math.max(2, a * h);
    out.push(<rect key={i} x={x + w - (i + 1) * bar} y={y - bh / 2} width={bar * 0.55} height={bh} rx={1.5} fill={color} />);
  }
  return <g>{out}</g>;
};

export const TapeSplice: React.FC<{ at?: number; dur?: number; children: React.ReactNode }> = ({ at = 0, dur = 0.9, children }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const k = prog(frame, fps, at, at + dur, DOC_EASE);
  const skew = 260;
  const edge = width + skew - (width + 2 * skew) * k;
  const poly = `polygon(${edge}px 0, ${width + skew}px 0, ${width + skew}px ${height}px, ${edge - skew}px ${height}px)`;
  const ang = (Math.atan2(height, skew) * 180) / Math.PI;
  if (k >= 1) return <AbsoluteFill>{children}</AbsoluteFill>;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: poly }}>{children}</AbsoluteFill>
      {k > 0 && (
        <div style={{ position: "absolute", left: edge - skew / 2 - 70, top: -200, width: 140, height: height + 400, transform: `rotate(${90 - ang}deg)`, background: "linear-gradient(90deg, rgba(240,232,208,0), rgba(240,232,208,.55) 20%, rgba(225,212,182,.5) 80%, rgba(240,232,208,0))", boxShadow: "0 0 18px rgba(0,0,0,.35)" }} />
      )}
    </AbsoluteFill>
  );
};

const TapeStrip: React.FC<{ x: number; y: number; w: number; rot: number }> = ({ x, y, w, rot }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - 18, width: w, height: 36, transform: `rotate(${rot}deg)`, background: "rgba(236,226,200,.78)", boxShadow: "0 2px 6px rgba(0,0,0,.25)" }} />
);

export type TrackMode = "plain" | "split" | "red" | "overlap" | "flat";
export const TwoTracks: React.FC<{ mode?: TrackMode; dur?: number; labels?: [string, string]; seed?: number }> = ({ mode = "plain", dur = 4, labels, seed = 11 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color, bodyFont, headlineFont } = useTheme();
  const reveal = prog(frame, fps, 0.15, Math.max(1.2, Math.min(2.6, dur * 0.6)), (x) => x);
  const X = 190, W = 1380, yT = 450, yL = 660, H = 130;
  const ov0 = 0.06, ov1 = 0.22;
  const k = mode === "overlap" ? prog(frame, fps, dur * 0.55, dur * 0.95, DOC_EASE) : 0;
  const ox = (X + W * (ov0 + ov1) / 2) / width;
  const red = prog(frame, fps, Math.min(2.4, dur * 0.55), Math.min(2.9, dur * 0.7), DRAW_EASE);
  const shocks = mode === "red" ? [0.78, 0.55, 0.32] : mode === "overlap" ? [0.3] : mode === "flat" ? [0.8, 0.62, 0.45] : [];
  const learnerSegs = mode === "red" ? [{ t0: 0.68, t1: 0.76, amp: 0.35 }, { t0: 0.45, t1: 0.53, amp: 0.6 }, { t0: 0.2, t1: 0.3, amp: 0.95 }]
    : mode === "overlap" ? [{ t0: 0.66, t1: 0.74, amp: 0.35 }, { t0: 0.02, t1: 0.29, amp: 1.0 }]
    : mode === "flat" ? [{ t0: 0.72, t1: 0.79, amp: 0.7 }, { t0: 0.52, t1: 0.61, amp: 1.0 }]
    : [{ t0: 0.6, t1: 0.7, amp: 0.3 }, { t0: 0.25, t1: 0.33, amp: 0.25 }];
  const teacherSegs = [{ t0: 0.83, t1: 0.97, amp: 0.55 }, { t0: 0.44, t1: 0.56, amp: 0.5 }, ...(mode === "overlap" ? [{ t0: ov0 + 0.005, t1: ov1 - 0.005, amp: 0.55 }] : [{ t0: 0.08, t1: 0.2, amp: 0.45 }])];
  const ph = X + W * (1 - reveal);
  const [lt, ll] = labels ?? ["المعلّم", "المتعلّم"];
  const drop = mode === "split" ? prog(frame, fps, 0.6, 1.1, DOC_EASE) : 1;
  return (
    <AbsoluteFill style={{ transformOrigin: `${(0.5 + (ox - 0.5) * k) * 100}% 52%`, transform: `scale(${1 + 0.12 * k})` }}>
      <div style={{ position: "absolute", left: X - 40, width: W + 260, top: yT - 120, height: yL - yT + 240, background: `linear-gradient(180deg, ${color("ink_deep")} 0%, #2A2622 50%, ${color("ink_deep")} 100%)`, boxShadow: "0 14px 30px rgba(0,0,0,.35)", borderRadius: 4 }} />
      <TapeStrip x={X + 30} y={yT - 120} w={160} rot={-6} />
      <TapeStrip x={X + W + 140} y={yL + 118} w={160} rot={4} />
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <line x1={X - 20} x2={X + W + 20} y1={(yT + yL) / 2} y2={(yT + yL) / 2} stroke={color("parchment")} strokeOpacity={0.15} strokeDasharray="4 10" />
        {mode === "overlap" && <rect x={X + W * ov0} y={yT - H * 0.75} width={W * (ov1 - ov0) * red} height={yL - yT + H * 1.5} fill={color("seal_red")} fillOpacity={0.3} />}
        <Wave x={X} y={yT} w={W} h={H} reveal={reveal} color={color("parchment")} seed={seed} segs={teacherSegs} />
        <Wave x={X} y={yL} w={W} h={H * 1.05} reveal={reveal} color={color("gold_light")} seed={seed + 18} segs={learnerSegs} flatFrom={mode === "flat" ? 0.42 : undefined} />
        {shocks.map((t, i) => reveal > 1 - t && (
          <line key={i} x1={X + W * t} x2={X + W * t} y1={yT - 60} y2={yL + 60} stroke={color("seal_red")} strokeWidth={4} />
        ))}
        {mode === "flat" && reveal > 0.62 && (
          <line x1={X} x2={X + W * 0.42} y1={yL} y2={yL} stroke={color("gold_light")} strokeWidth={3} strokeDasharray={W} strokeDashoffset={W * (1 - prog(frame, fps, dur * 0.5, dur * 0.9))} />
        )}
        {reveal < 1 && <line x1={ph} x2={ph} y1={yT - 140} y2={yL + 140} stroke={color("seal_red")} strokeWidth={3} />}
      </svg>
      <div style={{ position: "absolute", left: X + W + 46, top: yT - 26 - (1 - drop) * 60, opacity: drop, fontFamily: mode === "split" ? headlineFont : bodyFont, fontSize: mode === "split" ? 44 : 30, color: color("parchment"), direction: "rtl" }}>{lt}</div>
      <div style={{ position: "absolute", left: X + W + 46, top: yL - 26 + (1 - drop) * 60, opacity: drop, fontFamily: mode === "split" ? headlineFont : bodyFont, fontSize: mode === "split" ? 44 : 30, color: color("gold_light"), direction: "rtl" }}>{ll}</div>
    </AbsoluteFill>
  );
};

export const STEP_LABELS = ["يقرأ السؤال", "يحكم على الإجابة", "يعلن الفولت", "يضغط المفتاح", "يقرأ الإجابة الصحيحة"];
/** hi = steps lit (progressive) · skip = 1-based steps that drop out (struck in red) · mode list|hold|only|check */
/** v4: mode "slots" = five numbered slots appear one by one (RTL) from `slotsAt` s, labels hidden until the VO names them */
export const StepsCard: React.FC<{ hi?: number; skip?: number[]; mode?: "list" | "hold" | "only" | "check" | "slots"; dur?: number; slotsAt?: number }> = ({ hi = 5, skip = [], mode = "list", dur = 4, slotsAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, bodyFont } = useTheme();
  const D = ["١", "٢", "٣", "٤", "٥"];
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "row", direction: "rtl", gap: 26 }}>
        {STEP_LABELS.map((l, i) => {
          const n = i + 1;
          const isNew = mode === "list" && n === hi;
          const lit = mode === "only" ? n === hi : n <= hi;
          const a = isNew ? prog(frame, fps, 0.25, 0.7, DOC_EASE) : 1;
          const k = skip.includes(n) ? prog(frame, fps, 0.6 + skip.indexOf(n) * Math.min(0.7, dur / 6), 1.0 + skip.indexOf(n) * Math.min(0.7, dur / 6), DRAW_EASE) : 0;
          const key = n === 4;
          const sweep = mode === "hold" ? Math.max(0, 1 - Math.abs(prog(frame, fps, 0.4, Math.min(2.4, dur * 0.7)) * 6 - (i + 0.5)) / 1.2) : 0;
          if (mode === "slots") {
            const t0 = (slotsAt ?? dur * 0.5) + i * 0.22;
            const sa = prog(frame, fps, t0, t0 + 0.35, DOC_EASE);
            return (
              <div key={l} style={{ position: "relative", width: 300, height: 320, background: "linear-gradient(175deg,#f7efdd,#eadcbf)", boxShadow: "0 14px 28px rgba(0,0,0,.22)", borderRadius: 6, opacity: 0.25 + 0.75 * sa, transform: `translateY(${(1 - sa) * 30}px)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ width: 120, height: 120, borderRadius: 60, border: `4px solid ${key ? color("seal_red") : color("sepia_archive")}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: headlineFont, fontSize: 80, color: key ? color("seal_red") : color("ink_deep") }}>{D[i]}</div>
              </div>
            );
          }
          return (
            <div key={l} style={{ position: "relative", width: 300, height: 320, background: lit ? "linear-gradient(175deg,#f7efdd,#eadcbf)" : "rgba(247,239,221,.35)", boxShadow: lit ? `0 14px 28px rgba(0,0,0,.28), 0 0 0 ${key ? 4 : 0}px ${color("seal_red")}` : "none", borderRadius: 6, opacity: (lit ? 1 : 0.45) * (isNew ? a : 1) * (1 - 0.55 * k), transform: `translateY(${isNew ? (1 - a) * 40 : 0}px)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, filter: `brightness(${1 + 0.18 * sweep})` }}>
              <div style={{ width: 92, height: 92, borderRadius: 46, border: `3px solid ${key ? color("seal_red") : color("sepia_archive")}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: headlineFont, fontSize: 60, color: key ? color("seal_red") : color("ink_deep") }}>{D[i]}</div>
              <div style={{ fontFamily: bodyFont, fontSize: 36, lineHeight: 1.3, textAlign: "center", color: color("ink_deep"), padding: "0 18px" }}>{l}</div>
              {k > 0 && <div style={{ position: "absolute", left: 18, right: 18, top: "52%", height: 9, background: color("seal_red"), transformOrigin: "right", transform: `scaleX(${k}) rotate(-6deg)` }} />}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const VERSIONS = [
  { id: "baseline", label: "الورقة الأولى ١٩٦٣", v: 65 },
  { id: "voice", label: "صوت المتعلّم مسموع", v: 62.5 },
  { id: "bridgeport", label: "مكتب في بريدجبورت", v: 47.5 },
  { id: "touch", label: "اللمس", v: 30 },
  { id: "perry", label: "أقارب — بحسب بيري", v: 15 },
];
/** v4 options: `fast` = all rows drawn within ~1.3 s (phone reading time); `labels` = per-id label override */
export const VersionsBars: React.FC<{ hi?: string; dur?: number; fast?: boolean; labels?: Record<string, string> }> = ({ hi, dur = 4, fast = false, labels }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, bodyFont, headlineFont } = useTheme();
  const rows = hi === "all" ? VERSIONS : hi ? VERSIONS.filter((r) => r.id === "baseline" || r.id === hi) : VERSIONS.slice(0, 1);
  const X1 = 1300, MAXW = 900;
  return (
    <AbsoluteFill>
      {rows.map((r, i) => {
        const st = fast ? 0.12 : Math.min(0.35, dur / 12);
        const k = prog(frame, fps, (fast ? 0.12 : 0.2) + i * st, (fast ? 0.72 : 1.0) + i * st, DOC_EASE);
        const y = 540 - (rows.length - 1) * 70 + i * 140;
        const focus = hi && hi !== "all" ? r.id === hi : true;
        return (
          <div key={r.id} style={{ position: "absolute", top: y - 34, left: 0, width: 1920, height: 68, opacity: focus ? 1 : 0.45 }}>
            <div style={{ position: "absolute", left: X1 + 30, top: 8, fontFamily: bodyFont, fontSize: 36, color: color("ink_deep"), direction: "rtl", whiteSpace: "nowrap" }}>{labels?.[r.id] ?? r.label}</div>
            <div style={{ position: "absolute", left: X1 - MAXW * (r.v / 100) * k, width: MAXW * (r.v / 100) * k, top: 6, height: 56, background: r.id === hi ? color("seal_red") : color("sepia_archive"), borderRadius: 3 }} />
            <div style={{ position: "absolute", left: X1 - MAXW * (r.v / 100) * k - 190, width: 170, textAlign: "right", top: 0, fontFamily: headlineFont, fontSize: 52, color: color("ink_deep"), opacity: k, direction: "rtl" }}>{AR(String(r.v) + "%")}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const TranscriptPages: React.FC<{ dur?: number; seed?: number; lift?: boolean }> = ({ dur = 4, seed = 3, lift = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pages = [0, 1, 2, 3, 4];
  return (
    <AbsoluteFill>
      {pages.map((p) => {
        const a = prog(frame, fps, 0.1 + p * 0.18, 0.7 + p * 0.18, DOC_EASE);
        const rot = (rnd(p, seed) - 0.5) * 16 + (p - 2) * 6 * a;
        const top = lift && p === 4;
        const ly = top ? -60 * prog(frame, fps, dur * 0.45, dur * 0.8, DOC_EASE) : 0;
        return (
          <div key={p} style={{ position: "absolute", left: 960 - 300 + (p - 2) * 90 * a, top: 120 + ly, width: 600, height: 820, background: "linear-gradient(175deg,#f4ecda,#e4d5b5)", transform: `rotate(${rot}deg) scale(${top ? 1 + 0.06 * -ly / 60 : 1})`, boxShadow: "0 18px 34px rgba(0,0,0,.35)", padding: "70px 60px", opacity: a }}>
            {Array.from({ length: 22 }).map((_, i) => (
              <div key={i} style={{ height: 12, marginBottom: 20, width: `${60 + rnd(i + p * 31, seed) * 38}%`, marginLeft: "auto", background: "rgba(40,32,24,.55)", filter: "blur(3.5px)", borderRadius: 6 }} />
            ))}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const AdSlip: React.FC<{ at?: number; x?: number; y?: number }> = ({ at = 0.1, x = 680, y = 260 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color } = useTheme();
  const p = prog(frame, fps, at, at + 0.6, DOC_EASE);
  return (
    <div style={{ position: "absolute", left: x, top: y + (1 - p) * 60, width: 600, padding: "30px 34px", background: "#EFE6D2", transform: "rotate(-3deg)", opacity: p, boxShadow: "0 12px 26px rgba(0,0,0,.35)", fontFamily: "IBM Plex Mono", color: color("ink_deep"), direction: "ltr", textAlign: "center", border: `3px double ${color("ink_deep")}` }}>
      <div style={{ fontSize: 24, letterSpacing: 4 }}>PUBLIC ANNOUNCEMENT</div>
      <div style={{ height: 2, background: color("ink_deep"), margin: "12px 0 16px" }} />
      <div style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.15 }}>WE WILL PAY YOU $4.00 FOR ONE HOUR OF YOUR TIME</div>
      <div style={{ fontSize: 24, marginTop: 16 }}>Persons Needed for a Study of Memory</div>
    </div>
  );
};
