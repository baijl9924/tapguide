import type { PracticeAction, PracticeMode, PracticeState } from './types';

/** After 3 wrong taps on the same step, escalate to an animated pointing finger arrow. */
export const HINT_ESCALATION_THRESHOLD = 3;

/** In blind mastery mode, reveal the glowing red guide gently after 2 wrong taps. */
export const BLIND_REVEAL_THRESHOLD = 2;

export function createPracticeState(
  totalSteps: number,
  mode: PracticeMode = 'guided',
): PracticeState {
  const safeTotal = Math.max(0, Math.floor(totalSteps));
  return {
    phase: 'intro',
    mode,
    totalSteps: safeTotal,
    currentStepIndex: 0,
    stepWrongCount: 0,
    totalWrongTaps: 0,
    firstTrySteps: 0,
    guideRevealed: mode === 'guided',
    showFingerHint: false,
    lastWrongPoint: null,
    startedAt: null,
    completedAt: null,
    feedbackNonce: 0,
  };
}

export function practiceReducer(
  state: PracticeState,
  action: PracticeAction,
): PracticeState {
  switch (action.type) {
    case 'START_PRACTICE': {
      const mode: PracticeMode = action.mode ?? 'guided';
      if (state.totalSteps === 0) {
        return {
          ...createPracticeState(0, mode),
          phase: 'completed',
          startedAt: action.now,
          completedAt: action.now,
        };
      }
      return {
        ...createPracticeState(state.totalSteps, mode),
        phase: 'practicing',
        startedAt: action.now,
      };
    }

    case 'START_DEMO': {
      if (state.totalSteps === 0) return state;
      return {
        ...createPracticeState(state.totalSteps, 'guided'),
        phase: 'demo',
        currentStepIndex: 0,
      };
    }

    case 'DEMO_ADVANCE': {
      if (state.phase !== 'demo') return state;
      const nextIndex = state.currentStepIndex + 1;
      if (nextIndex >= state.totalSteps) {
        return {
          ...state,
          phase: 'intro',
          currentStepIndex: 0,
        };
      }
      return {
        ...state,
        currentStepIndex: nextIndex,
      };
    }

    case 'DEMO_STOP': {
      if (state.phase !== 'demo') return state;
      return {
        ...createPracticeState(state.totalSteps, 'guided'),
        phase: 'intro',
      };
    }

    case 'TAP_MISS': {
      if (state.phase !== 'practicing') return state;
      const nextWrong = state.stepWrongCount + 1;
      const shouldRevealGuide =
        state.mode === 'guided' || nextWrong >= BLIND_REVEAL_THRESHOLD;
      return {
        ...state,
        stepWrongCount: nextWrong,
        totalWrongTaps: state.totalWrongTaps + 1,
        guideRevealed: shouldRevealGuide,
        showFingerHint: nextWrong >= HINT_ESCALATION_THRESHOLD,
        lastWrongPoint: action.point,
        feedbackNonce: state.feedbackNonce + 1,
      };
    }

    case 'TAP_HIT': {
      if (state.phase !== 'practicing') return state;
      const wasFirstTry = state.stepWrongCount === 0;
      return {
        ...state,
        phase: 'step_success',
        firstTrySteps: state.firstTrySteps + (wasFirstTry ? 1 : 0),
        guideRevealed: true,
        lastWrongPoint: null,
        showFingerHint: false,
      };
    }

    case 'ADVANCE_STEP': {
      if (state.phase !== 'step_success') return state;
      const nextIndex = state.currentStepIndex + 1;
      if (nextIndex >= state.totalSteps) {
        return {
          ...state,
          phase: 'completed',
          stepWrongCount: 0,
          showFingerHint: false,
          lastWrongPoint: null,
          completedAt: action.now,
        };
      }
      return {
        ...state,
        phase: 'practicing',
        currentStepIndex: nextIndex,
        stepWrongCount: 0,
        guideRevealed: state.mode === 'guided',
        showFingerHint: false,
        lastWrongPoint: null,
      };
    }

    case 'RESTART': {
      const nextMode: PracticeMode = action.mode ?? state.mode;
      if (state.totalSteps === 0) {
        return {
          ...createPracticeState(0, nextMode),
          phase: 'completed',
          startedAt: action.now,
          completedAt: action.now,
        };
      }
      return {
        ...createPracticeState(state.totalSteps, nextMode),
        phase: 'practicing',
        startedAt: action.now,
      };
    }

    case 'BACK_TO_INTRO': {
      return createPracticeState(state.totalSteps, 'guided');
    }

    default:
      return state;
  }
}

export function getProgressLabel(state: PracticeState): string {
  if (state.totalSteps === 0) return '第 0 步 / 共 0 步';
  const displayStep =
    state.phase === 'completed'
      ? state.totalSteps
      : Math.min(state.totalSteps, state.currentStepIndex + 1);
  return `第 ${displayStep} 步 / 共 ${state.totalSteps} 步`;
}

export function getProgressPercent(state: PracticeState): number {
  if (state.totalSteps === 0) return 0;
  if (state.phase === 'completed') return 100;
  if (state.phase === 'intro') return 0;
  const completedSteps =
    state.phase === 'step_success'
      ? state.currentStepIndex + 1
      : state.currentStepIndex;
  return Math.round((completedSteps / state.totalSteps) * 100);
}

export function getDurationSeconds(state: PracticeState): number {
  if (state.startedAt === null || state.completedAt === null) return 0;
  return Math.max(1, Math.round((state.completedAt - state.startedAt) / 1000));
}
