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

/**
 * Target circle in normalized image coordinates.
 * - x, y: [0, 1] relative to image width and height
 * - r: [0.04, 0.30] relative to min(imageWidth, imageHeight), keeping circles round on every screen
 */
export interface TargetCircle {
  x: number;
  y: number;
  r: number;
}

export interface Step {
  id: string;
  imageId: string;
  imageDataUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  target: TargetCircle;
  text: string;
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

export interface PracticeState {
  phase: PracticePhase;
  totalSteps: number;
  currentStepIndex: number;
  stepWrongCount: number;
  totalWrongTaps: number;
  firstTrySteps: number;
  showFingerHint: boolean;
  lastWrongPoint: Point | null;
  startedAt: number | null;
  completedAt: number | null;
  feedbackNonce: number;
}

export type PracticeAction =
  | { type: 'START_PRACTICE'; now: number }
  | { type: 'START_DEMO' }
  | { type: 'DEMO_ADVANCE' }
  | { type: 'DEMO_STOP' }
  | { type: 'TAP_HIT'; now: number }
  | { type: 'ADVANCE_STEP'; now: number }
  | { type: 'TAP_MISS'; point: Point }
  | { type: 'RESTART'; now: number }
  | { type: 'BACK_TO_INTRO' };
