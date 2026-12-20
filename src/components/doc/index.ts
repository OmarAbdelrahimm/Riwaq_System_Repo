/**
 * Riwaq documentary toolkit (v2 — brand 2.0, 2026-12-04).
 * Playbook: docs/skills/riwaq-documentary/SKILL.md
 * Demo composition: "DocToolkitDemo" in src/Root.tsx
 */
export { FilmLook, CloudPass, TornWipe } from "./Look";
export { ParallaxStill, ForensicKenBurns, CameraBoard } from "./Camera";
export type { ParallaxLayer } from "./Camera";
export { HandCircle, LeaderLabel, HighlightText, TypewriterText, StampHit, CountUpYear, HandNote } from "./Annotate";
export { WhipPan, PageFlip, PosterizeTime } from "./Transitions";
export { ArcadeProgress } from "./Arcade";
export { TornPaperInsert, RedTimeline, MapRegion } from "./Archive";
export { DOC_EASE, DRAW_EASE, prog, src, handLoopPath, tornClip, jit } from "./util";
// Focus FX v2 + Cards & Collage kit v2 (2026-12-08) — bench: "FocusFXBench"
export { FocusPull, Loupe, DetailLift, PencilFrame, LightSweep, DustMotes } from "./Focus";
export type { FocusStop } from "./Focus";
export { LaidPaper, PhotoBed, TapeStrip, PinHead, PhotoPrint, PhotoDeal, PortraitArch, FigureCard, QuoteSlip, CompareCards, toArabicDigits } from "./Cards";
export { ShockBoard, DotGrid, RadialSessions, ReelDeck, BigStat, PhotoAnnotate } from "./MotionGraphics";
export type { AnnotPoint } from "./MotionGraphics";
