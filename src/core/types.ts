export const CURRENT_SCHEMA_VERSION = 1 as const;

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type TargetShape = 'circle' | 'rect';

/**
 * Target highlight zone in normalized image coordinates.
 * - x, y: [0, 1] center relative to image width and height
 * - r: [0.04, 0.30] radius relative to min(imageWidth, imageHeight) (used for circles & default size)
 * - shape: 'circle' (default) or 'rect' (for wide buttons / list rows)
 * - w, h: optional normalized width & height in [0.08, 0.92] when shape === 'rect'
 */
export interface TargetCircle {
  x: number;
  y: number;
  r: number;
  shape?: TargetShape;
  w?: number;
  h?: number;
}

export interface Step {
  id: string;
  imageId: string;
  imageDataUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  target: TargetCircle;
  text: string;
  /** Optional conversational dialect script suggestion for child recording */
  dialectHint?: string;
  audioId?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
}

export interface Tutorial {
  id: string;
  version: typeof CURRENT_SCHEMA_VERSION;
  title: string;
  subtitle?: string;
  category?: string;
  accentColor?: string;
  estimatedMinutes?: number;
  isTemplate?: boolean;
  createdAt: number;
  updatedAt?: number;
  steps: Step[];
}

export interface ScreenCircle {
  cx: number;
  cy: number;
  radiusPx: number;
  shape: TargetShape;
  widthPx: number;
  heightPx: number;
}

export interface HitTestResult {
  hit: boolean;
  distancePx: number;
  effectiveRadiusPx: number;
  normalizedDistance: number;
}

export type PracticePhase =
  | 'intro'
  | 'practicing'
  | 'demo'
  | 'step_success'
  | 'completed';

/**
 * - 'guided': Round 1 — spotlight + breathing red guide visible immediately
 * - 'blind': Round 2 mastery test — guide hidden until 2 misses, testing true retention
 */
export type PracticeMode = 'guided' | 'blind';

export interface PracticeState {
  phase: PracticePhase;
  mode: PracticeMode;
  totalSteps: number;
  currentStepIndex: number;
  stepWrongCount: number;
  totalWrongTaps: number;
  firstTrySteps: number;
  /** True in blind mode once elder misses 2 times and needs gentle guide reveal */
  guideRevealed: boolean;
  showFingerHint: boolean;
  lastWrongPoint: Point | null;
  startedAt: number | null;
  completedAt: number | null;
  feedbackNonce: number;
  /**
   * 'all'  — full walkthrough from step 1 (intro "先看演示"), returns to intro when done.
   * 'step' — elder got stuck mid-practice and asked "看不懂？" — demo ONLY the current
   *          step, then resume practicing the same step without losing progress.
   */
  demoScope?: 'all' | 'step';
  /** True once the elder watched the single-step demo for the current step (not a first-try). */
  stepAssisted?: boolean;
}

export type PracticeAction =
  | { type: 'START_PRACTICE'; now: number; mode?: PracticeMode }
  | { type: 'START_DEMO' }
  | { type: 'DEMO_CURRENT_STEP' }
  | { type: 'DEMO_ADVANCE' }
  | { type: 'DEMO_STOP' }
  | { type: 'TAP_HIT'; now: number }
  | { type: 'ADVANCE_STEP'; now: number }
  | { type: 'TAP_MISS'; point: Point }
  | { type: 'RESTART'; now: number; mode?: PracticeMode }
  | { type: 'BACK_TO_INTRO' };
