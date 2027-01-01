import React from "react";
import { AbsoluteFill, Img, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { ThemeProvider, useTheme } from "../engine/theme";
import type { Brand } from "../engine/types";
import { FilmLook, HandCircle, HandNote, TypewriterText, TornPaperInsert, RedTimeline, LaidPaper, TapeStrip, prog, DOC_EASE, DRAW_EASE, src } from "../components/doc";

/**
 * E3 «ماذا تقول الأشرطة؟» (THE_OBEDIENCE_TAPES) — Phase-0 Style Bible samples (NOT the episode). 3 scenes × 6 s.
 * SIGNATURE «المساران / The Two Tracks»: the evidence of this episode is SOUND (136 Yale session tapes,
 * Kaposi & Sumeghy 2026). The visual grammar is a two-track tape drawn on paper:
 *   (1) the teacher's voice (top) and the learner's voice (bottom) as hand-inked waveforms — the moment the
 *       teacher reads OVER the scream lights up in seal_red (a "violation by commission");
 *   (2) the TAPE SPLICE — a diagonal cut + splicing tape — is the only motivated transition back "to the tape";
 *   (3) time runs right→left (RTL) with a playhead, like the RedTimeline.
 *   A: cold open — New Haven lab 1961 (AI reconstruction), push to the hand on the switch
 *   A→B: tape-splice transition
 *   B: signature two-track strip
 *   C: paper board — Eichmann trial (archive ref) + re-typeset 1961 newspaper ad + timeline 1961→2026
 * phase0_ref/ = reference grabs only (gitignored) — re-source from USHMM / Commons (GPO, PD) in Phase 2.
 */
const AI = "projects/THE_OBEDIENCE_TAPES/ai/";
const R = "projects/THE_OBEDIENCE_TAPES/phase0_ref/";
/* no extra episode tint: brand base only (ink_deep tape, parchment/gold_light tracks, seal_red ≤3 % for the overlap). */

/** deterministic 0..1 noise */
const rnd = (i: number, s: number) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Hand-inked waveform: bars between [t0,t1] (0..1 of track width, RTL = 1 is the right edge). */
const Wave: React.FC<{
  x: number; y: number; w: number; h: number;
  segs: { t0: number; t1: number; amp: number }[];
  reveal: number; color: string; seed: number; bar?: number;
}> = ({ x, y, w, h, segs, reveal, color, seed, bar = 7 }) => {
  const n = Math.floor(w / bar);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t = 1 - i / n; // RTL: i=0 at the right edge
    if (1 - t > reveal) break;
    let a = 0.04 + 0.03 * rnd(i, seed);
    for (const s of segs) if (t <= s.t1 && t >= s.t0) a = Math.max(a, s.amp * (0.35 + 0.65 * rnd(i, seed + 3)) * Math.sin(Math.PI * ((t - s.t0) / (s.t1 - s.t0))) ** 0.4);
    const bh = Math.max(2, a * h);
    out.push(<rect key={i} x={x + w - (i + 1) * bar} y={y - bh / 2} width={bar * 0.55} height={bh} rx={1.5} fill={color} />);
  }
  return <g>{out}</g>;
};

const SourceTag: React.FC<{ text: string; dark?: boolean }> = ({ text, dark }) => {
  const { color, bodyFont } = useTheme();
  return (
    <div style={{ position: "absolute", left: 60, bottom: 46, fontFamily: bodyFont, fontSize: 22, color: color(dark ? "ink_deep" : "parchment"), opacity: 0.75, direction: "rtl" }}>
      {text}
    </div>
  );
};

/* ---------- A: cold open ---------- */
const SceneA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color } = useTheme();
  const hx = 0.35, hy = 0.79; // the hand on the switch (image coords)
  const z = 1 + 0.07 * prog(frame, fps, 0, 6, DOC_EASE);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <Img
          src={src(AI + "R01_lab_1961_teacher_hand.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover", transformOrigin: `${hx * 100}% ${hy * 100}%`, transform: `scale(${z})`, filter: "contrast(1.06) saturate(.85)" }}
        />
      </AbsoluteFill>
      <HandCircle cx={700} cy={850} rx={150} ry={95} at={2.2} colorKey="gold_light" stroke={6} seed="handA" />
      <div style={{ position: "absolute", right: 80, top: 70, background: color("parchment"), padding: "10px 22px", direction: "rtl", boxShadow: "0 8px 20px rgba(0,0,0,.4)" }}>
        <TypewriterText text="نيو هيفن — ٧ أغسطس ١٩٦١" at={1.0} cps={18} size={36} font="body" />
      </div>
      {frame < fps * 5.9 && <SourceTag text="إعادة تصور (AI) · الوجوه غير معروفة · الجهاز يُرسم بدقة في المرحلة 2 (30 مفتاحًا)" />}
    </AbsoluteFill>
  );
};

/* ---------- A→B: tape splice ---------- */
const TapeSplice: React.FC<{ at: number; dur?: number; children: React.ReactNode }> = ({ at, dur = 0.9, children }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const k = prog(frame, fps, at, at + dur, DOC_EASE);
  const skew = 260; // diagonal splice angle (the 45° cut of a splicing block)
  const edge = width + skew - (width + 2 * skew) * k; // moves right → left (RTL)
  const poly = `polygon(${edge}px 0, ${width + skew}px 0, ${width + skew}px ${height}px, ${edge - skew}px ${height}px)`;
  const ang = (Math.atan2(height, skew) * 180) / Math.PI;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: poly }}>{children}</AbsoluteFill>
      {k > 0 && k < 1 && (
        <div style={{ position: "absolute", left: edge - skew / 2 - 70, top: -200, width: 140, height: height + 400, transform: `rotate(${90 - ang}deg)`, transformOrigin: "50% 50%", background: "linear-gradient(90deg, rgba(240,232,208,.0), rgba(240,232,208,.55) 20%, rgba(225,212,182,.5) 80%, rgba(240,232,208,0))", boxShadow: "0 0 18px rgba(0,0,0,.35)" }} />
      )}
    </AbsoluteFill>
  );
};

/* ---------- B: SIGNATURE — the two tracks ---------- */
const SceneB: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color, bodyFont, headlineFont } = useTheme();
  const t = frame / fps;
  const reveal = prog(frame, fps, 0.2, 3.0, (x) => x); // playhead R→L
  const k = prog(frame, fps, 2.6, 4.4, DOC_EASE); // camera settles on the overlap
  const X = 200, W = 1330, yT = 470, yL = 650, H = 130; // waveform area; track names sit inside the tape at the right
  const ov0 = 0.05, ov1 = 0.19; // overlap span (fraction, RTL): step 5 read over the scream
  const ovX0 = X + W * ov0, ovX1 = X + W * ov1; // x = X + t·W (t = 1 at the right edge)
  const ox = (ovX0 + ovX1) / 2 / width, oy = 0.52;
  const z = 1 + 0.12 * k;
  const red = prog(frame, fps, 3.0, 3.45, DRAW_EASE);
  const steps = ["السؤال", "الإجابة", "الفولت", "الصعقة", "الصواب"];
  const ph = X + W * (1 - reveal);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transformOrigin: `${(0.5 + (ox - 0.5) * k) * 100}% ${oy * 100}%`, transform: `scale(${z})` }}>
        <LaidPaper tone={0} seed="trk" push={0} />
        {/* the tape itself: dark oxide band with sprocket-like edge lines */}
        <div style={{ position: "absolute", left: X - 40, width: W + 250, top: yT - 120, height: yL - yT + 240, background: `linear-gradient(180deg, ${color("ink_deep")} 0%, #2A2622 50%, ${color("ink_deep")} 100%)`, boxShadow: "0 14px 30px rgba(0,0,0,.35)", borderRadius: 4 }} />
        <TapeStrip x={X + 30} y={yT - 120} w={160} rot={-6} />
        <TapeStrip x={X + W + 130} y={yL + 118} w={160} rot={4} />
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          <line x1={X - 20} x2={X + W + 20} y1={(yT + yL) / 2} y2={(yT + yL) / 2} stroke={color("parchment")} strokeOpacity={0.15} strokeDasharray="4 10" />
          {/* overlap = reading over the scream (violation by commission) */}
          <rect x={ovX0} y={yT - H * 0.75} width={(ovX1 - ovX0) * red} height={yL - yT + H * 1.5} fill={color("seal_red")} fillOpacity={0.30} />
          <Wave x={X} y={yT} w={W} h={H} reveal={reveal} color={color("parchment")} seed={11}
            segs={[{ t0: 0.83, t1: 0.97, amp: 0.55 }, { t0: 0.44, t1: 0.56, amp: 0.5 }, { t0: ov0 + 0.005, t1: ov1 - 0.005, amp: 0.55 }]} />
          <Wave x={X} y={yL} w={W} h={H * 1.05} reveal={reveal} color={color("gold_light")} seed={29}
            segs={[{ t0: 0.66, t1: 0.74, amp: 0.35 }, { t0: 0.02, t1: 0.29, amp: 1.0 }]} />
          {/* step 4 = the lever: a single red tick across both tracks */}
          {reveal > 0.72 && <line x1={X + W * 0.30} x2={X + W * 0.30} y1={yT - 60} y2={yL + 60} stroke={color("seal_red")} strokeWidth={4} />}
          {/* playhead */}
          {reveal < 1 && <line x1={ph} x2={ph} y1={yT - 140} y2={yL + 140} stroke={color("seal_red")} strokeWidth={3} />}
        </svg>
        {/* track names (RTL, right margin) */}
        <div style={{ position: "absolute", left: X + W + 40, top: yT - 24, fontFamily: bodyFont, fontSize: 30, color: color("parchment"), direction: "rtl", opacity: prog(frame, fps, 0, 0.5) }}>المعلّم</div>
        <div style={{ position: "absolute", left: X + W + 40, top: yL - 24, fontFamily: bodyFont, fontSize: 30, color: color("gold_light"), direction: "rtl", opacity: prog(frame, fps, 0.2, 0.7) }}>المتعلّم</div>
        {/* the five-step protocol — one cycle, drawn above the tape */}
        <div style={{ position: "absolute", left: X, width: W, top: yT - 205, display: "flex", flexDirection: "row", justifyContent: "space-between", direction: "rtl" }}>
          {steps.map((s, i) => (
            <div key={s} style={{ fontFamily: headlineFont, fontSize: 34, color: color(i === 3 ? "seal_red" : "sepia_archive"), opacity: prog(frame, fps, 0.3 + i * 0.25, 0.7 + i * 0.25), borderTop: `2px solid ${color("sepia_archive")}`, paddingTop: 6, width: W / 5 - 30, textAlign: "center" }}>
              <span style={{ fontSize: 26, opacity: 0.8 }}>{["١", "٢", "٣", "٤", "٥"][i]}</span>&nbsp;&nbsp;{s}
            </div>
          ))}
        </div>
      </AbsoluteFill>
      <HandNote text="يقرأ فوق الصراخ" x={880} y={890} at={3.7} size={60} rotate={-4} colorKey="seal_red" arrowTo={{ x: 400, y: 800 }} />
      <div style={{ position: "absolute", left: 70, top: 26, fontFamily: "IBM Plex Mono", fontSize: 22, color: color("sepia_archive"), letterSpacing: 3, direction: "ltr", opacity: t < 5.9 ? 1 : 0 }}>
        THE TWO TRACKS · SIGNATURE
      </div>
      <SourceTag dark text="رسم توضيحي (ليس تسجيلًا أصليًا) · Kaposi & Sumeghy 2026 · S03" />
    </AbsoluteFill>
  );
};

/* ---------- C: board + timeline ---------- */
const AdSlip: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color } = useTheme();
  const p = prog(frame, fps, at, at + 0.6, DOC_EASE);
  return (
    <div style={{ position: "absolute", left: 250, top: 150 + (1 - p) * 60, width: 560, padding: "26px 30px", background: "#EFE6D2", transform: `rotate(-3deg)`, opacity: p, boxShadow: "0 12px 26px rgba(0,0,0,.35)", fontFamily: "IBM Plex Mono", color: color("ink_deep"), direction: "ltr", textAlign: "center", border: `3px double ${color("ink_deep")}` }}>
      <div style={{ fontSize: 22, letterSpacing: 4 }}>PUBLIC ANNOUNCEMENT</div>
      <div style={{ height: 2, background: color("ink_deep"), margin: "10px 0 14px" }} />
      <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.15 }}>WE WILL PAY YOU $4.00 FOR ONE HOUR OF YOUR TIME</div>
      <div style={{ fontSize: 22, marginTop: 14 }}>Persons Needed for a Study of Memory</div>
    </div>
  );
};

const SceneC: React.FC = () => {
  return (
    <AbsoluteFill>
      <LaidPaper tone={1} seed="brd" push={0.03} dur={6}>
        <AdSlip at={0.1} />
        <TornPaperInsert image={R + "eichmann_trial_ushmm_pa1170572.jpg"} x={1350} y={340} w={640} aspect={1712 / 1200} at={0.5} rotate={2.5} from="right" bw seed="c1" caption="القدس · محاكمة أيخمان · 1961" />
      </LaidPaper>
      <RedTimeline
        y={830}
        bg="none"
        textKey="ink_deep"
        lineKey="seal_red"
        events={[
          { year: 1961, label: "المحاكمة · المختبر", t: 0.9 },
          { year: 1963, label: "الورقة الأولى", t: 1.4 },
          { year: 1974, label: "الكتاب", t: 1.9 },
          { year: 2012, label: "بيري · الأرشيف", t: 2.5 },
          { year: 2015, label: "رسائل المشاركين", t: 3.0 },
          { year: 2026, label: "الأشرطة تتكلم", t: 3.6 },
        ]}
      />
      <SourceTag dark text="أرشيف: USHMM / GPO (نسخة مرجعية لـ Phase 0) · الإعلان مُعاد تنضيده · S01, S03, S06, S07" />
    </AbsoluteFill>
  );
};

export const ObedienceStyleBible: React.FC<{ brand: Brand }> = ({ brand }) => {
  const { fps, width, height } = useVideoConfig();
  const s = (x: number) => Math.round(x * fps);
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        <Sequence from={0} durationInFrames={s(7)}>
          <SceneA />
        </Sequence>
        {/* motivated transition: "back to the tape" — diagonal splice R→L */}
        <Sequence from={s(6)} durationInFrames={s(6)}>
          <TapeSplice at={0} dur={0.9}>
            <SceneB />
          </TapeSplice>
        </Sequence>
        <Sequence from={s(12)} durationInFrames={s(6)}>
          <SceneC />
        </Sequence>
        <FilmLook dust />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
