import { describe, expect, it } from 'vitest';
import {
  BLIND_REVEAL_THRESHOLD,
  createPracticeState,
  getDurationSeconds,
  getProgressLabel,
  getProgressPercent,
  HINT_ESCALATION_THRESHOLD,
  practiceReducer,
} from '../stateMachine';

describe('practiceReducer state machine', () => {
  it('initializes in intro phase with clean counters', () => {
    const s = createPracticeState(4);
    expect(s.phase).toBe('intro');
    expect(s.totalSteps).toBe(4);
    expect(s.currentStepIndex).toBe(0);
    expect(s.stepWrongCount).toBe(0);
    expect(s.showFingerHint).toBe(false);
    expect(getProgressLabel(s)).toBe('第 1 步 / 共 4 步');
    expect(getProgressPercent(s)).toBe(0);
  });

  it('sanitizes negative or fractional totalSteps safely', () => {
    expect(createPracticeState(-5).totalSteps).toBe(0);
    expect(createPracticeState(3.9).totalSteps).toBe(3);
  });

  it('completes immediately when starting practice on a 0-step tutorial', () => {
    const s = practiceReducer(createPracticeState(0), { type: 'START_PRACTICE', now: 1000 });
    expect(s.phase).toBe('completed');
    expect(getProgressLabel(s)).toBe('第 0 步 / 共 0 步');
    expect(getProgressPercent(s)).toBe(0);
  });

  it('transitions intro -> practicing -> step_success -> next step -> completed', () => {
    let s = createPracticeState(2);
    s = practiceReducer(s, { type: 'START_PRACTICE', now: 1000 });
    expect(s.phase).toBe('practicing');
    expect(s.startedAt).toBe(1000);

    // Step 1 hit on first try
    s = practiceReducer(s, { type: 'TAP_HIT', now: 3000 });
    expect(s.phase).toBe('step_success');
    expect(s.firstTrySteps).toBe(1);
    expect(getProgressPercent(s)).toBe(50);

    // Advance to Step 2
    s = practiceReducer(s, { type: 'ADVANCE_STEP', now: 3850 });
    expect(s.phase).toBe('practicing');
    expect(s.currentStepIndex).toBe(1);
    expect(getProgressLabel(s)).toBe('第 2 步 / 共 2 步');

    // Step 2 hit
    s = practiceReducer(s, { type: 'TAP_HIT', now: 6000 });
    expect(s.phase).toBe('step_success');
    expect(s.firstTrySteps).toBe(2);

    // Complete
    s = practiceReducer(s, { type: 'ADVANCE_STEP', now: 7000 });
    expect(s.phase).toBe('completed');
    expect(s.completedAt).toBe(7000);
    expect(getProgressPercent(s)).toBe(100);
    expect(getDurationSeconds(s)).toBe(6);
  });

  it('escalates showFingerHint strictly on the 3rd consecutive wrong tap', () => {
    let s = practiceReducer(createPracticeState(3), { type: 'START_PRACTICE', now: 100 });

    s = practiceReducer(s, { type: 'TAP_MISS', point: { x: 10, y: 10 } });
    expect(s.stepWrongCount).toBe(1);
    expect(s.showFingerHint).toBe(false);
    expect(s.feedbackNonce).toBe(1);

    s = practiceReducer(s, { type: 'TAP_MISS', point: { x: 20, y: 20 } });
    expect(s.stepWrongCount).toBe(2);
    expect(s.showFingerHint).toBe(false);
    expect(s.feedbackNonce).toBe(2);

    s = practiceReducer(s, { type: 'TAP_MISS', point: { x: 30, y: 30 } });
    expect(s.stepWrongCount).toBe(HINT_ESCALATION_THRESHOLD);
    expect(s.totalWrongTaps).toBe(3);
    expect(s.showFingerHint).toBe(true);
    expect(s.lastWrongPoint).toEqual({ x: 30, y: 30 });
    expect(s.feedbackNonce).toBe(3);
  });

  it('does not count firstTrySteps when step had previous misses and resets wrong count on next step', () => {
    let s = practiceReducer(createPracticeState(2), { type: 'START_PRACTICE', now: 100 });
    s = practiceReducer(s, { type: 'TAP_MISS', point: { x: 1, y: 1 } });
    s = practiceReducer(s, { type: 'TAP_MISS', point: { x: 2, y: 2 } });
    s = practiceReducer(s, { type: 'TAP_MISS', point: { x: 3, y: 3 } });
    expect(s.showFingerHint).toBe(true);

    s = practiceReducer(s, { type: 'TAP_HIT', now: 500 });
    expect(s.firstTrySteps).toBe(0);
    expect(s.showFingerHint).toBe(false);
    expect(s.lastWrongPoint).toBeNull();

    s = practiceReducer(s, { type: 'ADVANCE_STEP', now: 1000 });
    expect(s.currentStepIndex).toBe(1);
    expect(s.stepWrongCount).toBe(0);
    expect(s.totalWrongTaps).toBe(3);
  });

  it('ignores TAP_HIT and TAP_MISS outside of practicing phase', () => {
    const intro = createPracticeState(3);
    expect(practiceReducer(intro, { type: 'TAP_HIT', now: 100 })).toBe(intro);
    expect(practiceReducer(intro, { type: 'TAP_MISS', point: { x: 5, y: 5 } })).toBe(intro);

    const practicing = practiceReducer(intro, { type: 'START_PRACTICE', now: 100 });
    const success = practiceReducer(practicing, { type: 'TAP_HIT', now: 200 });
    // Second rapid double-tap during step_success transition must be ignored
    expect(practiceReducer(success, { type: 'TAP_HIT', now: 250 })).toBe(success);
    expect(practiceReducer(success, { type: 'TAP_MISS', point: { x: 0, y: 0 } })).toBe(success);
  });

  it('ignores ADVANCE_STEP when not in step_success phase', () => {
    const practicing = practiceReducer(createPracticeState(3), {
      type: 'START_PRACTICE',
      now: 100,
    });
    expect(practiceReducer(practicing, { type: 'ADVANCE_STEP', now: 200 })).toBe(practicing);
  });

  it('runs auto-demo mode through every step and returns cleanly to intro', () => {
    let s = practiceReducer(createPracticeState(2), { type: 'START_DEMO' });
    expect(s.phase).toBe('demo');
    expect(s.currentStepIndex).toBe(0);

    s = practiceReducer(s, { type: 'DEMO_ADVANCE' });
    expect(s.phase).toBe('demo');
    expect(s.currentStepIndex).toBe(1);

    s = practiceReducer(s, { type: 'DEMO_ADVANCE' });
    expect(s.phase).toBe('intro');
    expect(s.currentStepIndex).toBe(0);
  });

  it('stops demo mode cleanly with DEMO_STOP', () => {
    let s = practiceReducer(createPracticeState(3), { type: 'START_DEMO' });
    s = practiceReducer(s, { type: 'DEMO_ADVANCE' });
    s = practiceReducer(s, { type: 'DEMO_STOP' });
    expect(s.phase).toBe('intro');
    expect(s.currentStepIndex).toBe(0);
  });

  it('restarts cleanly from completed screen', () => {
    let s = practiceReducer(createPracticeState(1), { type: 'START_PRACTICE', now: 1000 });
    s = practiceReducer(s, { type: 'TAP_MISS', point: { x: 0, y: 0 } });
    s = practiceReducer(s, { type: 'TAP_HIT', now: 2000 });
    s = practiceReducer(s, { type: 'ADVANCE_STEP', now: 2800 });
    expect(s.phase).toBe('completed');

    s = practiceReducer(s, { type: 'RESTART', now: 5000 });
    expect(s.phase).toBe('practicing');
    expect(s.currentStepIndex).toBe(0);
    expect(s.totalWrongTaps).toBe(0);
    expect(s.firstTrySteps).toBe(0);
    expect(s.startedAt).toBe(5000);
    expect(s.completedAt).toBeNull();
  });

  it('returns to intro cleanly on BACK_TO_INTRO', () => {
    let s = practiceReducer(createPracticeState(3), { type: 'START_PRACTICE', now: 1000 });
    s = practiceReducer(s, { type: 'TAP_MISS', point: { x: 1, y: 1 } });
    s = practiceReducer(s, { type: 'BACK_TO_INTRO' });
    expect(s.phase).toBe('intro');
    expect(s.totalWrongTaps).toBe(0);
  });

  it('enforces minimum 1 second duration for instant completions and 0 before completion', () => {
    const s = practiceReducer(createPracticeState(1), { type: 'START_PRACTICE', now: 1000 });
    expect(getDurationSeconds(s)).toBe(0);
    const hit = practiceReducer(s, { type: 'TAP_HIT', now: 1100 });
    const done = practiceReducer(hit, { type: 'ADVANCE_STEP', now: 1200 });
    expect(getDurationSeconds(done)).toBe(1);
  });

  it('blind mastery mode hides red guide initially, reveals after 2 misses, and hides again on next step', () => {
    let s = practiceReducer(createPracticeState(2), {
      type: 'START_PRACTICE',
      now: 1000,
      mode: 'blind',
    });
    expect(s.mode).toBe('blind');
    expect(s.guideRevealed).toBe(false);
    expect(s.showFingerHint).toBe(false);

    // 1st miss: still blind
    s = practiceReducer(s, { type: 'TAP_MISS', point: { x: 10, y: 10 } });
    expect(s.guideRevealed).toBe(false);
    expect(s.showFingerHint).toBe(false);

    // 2nd miss: gently reveals red guide as rescue
    s = practiceReducer(s, { type: 'TAP_MISS', point: { x: 20, y: 20 } });
    expect(s.stepWrongCount).toBe(BLIND_REVEAL_THRESHOLD);
    expect(s.guideRevealed).toBe(true);
    expect(s.showFingerHint).toBe(false);

    // 3rd miss: finger arrow appears
    s = practiceReducer(s, { type: 'TAP_MISS', point: { x: 30, y: 30 } });
    expect(s.showFingerHint).toBe(true);

    // Hit & advance -> step 2 returns to blind (guideRevealed: false)
    s = practiceReducer(s, { type: 'TAP_HIT', now: 2000 });
    expect(s.guideRevealed).toBe(true);
    s = practiceReducer(s, { type: 'ADVANCE_STEP', now: 2800 });
    expect(s.currentStepIndex).toBe(1);
    expect(s.guideRevealed).toBe(false);
    expect(s.showFingerHint).toBe(false);
  });

  it('allows switching from guided completion into blind mastery via RESTART', () => {
    let s = practiceReducer(createPracticeState(1), { type: 'START_PRACTICE', now: 1000 });
    s = practiceReducer(s, { type: 'TAP_HIT', now: 2000 });
    s = practiceReducer(s, { type: 'ADVANCE_STEP', now: 2800 });
    expect(s.phase).toBe('completed');
    expect(s.mode).toBe('guided');

    s = practiceReducer(s, { type: 'RESTART', now: 4000, mode: 'blind' });
    expect(s.phase).toBe('practicing');
    expect(s.mode).toBe('blind');
    expect(s.guideRevealed).toBe(false);
  });
});

describe('single-step "看不懂？" demo keeps progress', () => {
  const reachStep = (total: number, stepIndex: number, mode: 'guided' | 'blind' = 'guided') => {
    let s = practiceReducer(createPracticeState(total), {
      type: 'START_PRACTICE',
      now: 1000,
      mode,
    });
    for (let i = 0; i < stepIndex; i++) {
      s = practiceReducer(s, { type: 'TAP_HIT', now: 1000 + i });
      s = practiceReducer(s, { type: 'ADVANCE_STEP', now: 1000 + i });
    }
    return s;
  };

  it('demos only the current step instead of restarting from step 1', () => {
    let s = reachStep(6, 4);
    expect(s.currentStepIndex).toBe(4);
    s = practiceReducer(s, { type: 'DEMO_CURRENT_STEP' });
    expect(s.phase).toBe('demo');
    expect(s.demoScope).toBe('step');
    expect(s.currentStepIndex).toBe(4);
    expect(s.startedAt).toBe(1000);
    expect(s.firstTrySteps).toBe(4);
  });

  it('returns to practicing the SAME step after the demo finishes', () => {
    let s = reachStep(6, 3);
    s = practiceReducer(s, { type: 'DEMO_CURRENT_STEP' });
    s = practiceReducer(s, { type: 'DEMO_ADVANCE' });
    expect(s.phase).toBe('practicing');
    expect(s.currentStepIndex).toBe(3);
    expect(s.demoScope).toBeUndefined();
  });

  it('"我自己来点" (DEMO_STOP) during a step demo also resumes the same step', () => {
    let s = reachStep(5, 2);
    s = practiceReducer(s, { type: 'DEMO_CURRENT_STEP' });
    s = practiceReducer(s, { type: 'DEMO_STOP' });
    expect(s.phase).toBe('practicing');
    expect(s.currentStepIndex).toBe(2);
  });

  it('keeps blind mode but reveals the guide after asking for help', () => {
    let s = reachStep(4, 1, 'blind');
    expect(s.guideRevealed).toBe(false);
    s = practiceReducer(s, { type: 'DEMO_CURRENT_STEP' });
    s = practiceReducer(s, { type: 'DEMO_ADVANCE' });
    expect(s.mode).toBe('blind');
    expect(s.guideRevealed).toBe(true);
  });

  it('a step solved after watching the demo is not counted as first-try', () => {
    let s = reachStep(3, 1);
    s = practiceReducer(s, { type: 'DEMO_CURRENT_STEP' });
    s = practiceReducer(s, { type: 'DEMO_ADVANCE' });
    s = practiceReducer(s, { type: 'TAP_HIT', now: 5000 });
    expect(s.firstTrySteps).toBe(1);
    s = practiceReducer(s, { type: 'ADVANCE_STEP', now: 5800 });
    expect(s.stepAssisted).toBe(false);
    s = practiceReducer(s, { type: 'TAP_HIT', now: 6000 });
    expect(s.firstTrySteps).toBe(2);
  });

  it('ignores DEMO_CURRENT_STEP outside of practicing', () => {
    const intro = createPracticeState(3);
    expect(practiceReducer(intro, { type: 'DEMO_CURRENT_STEP' })).toBe(intro);
  });

  it('full intro demo still walks every step and returns to intro', () => {
    let s = practiceReducer(createPracticeState(2), { type: 'START_DEMO' });
    expect(s.demoScope).toBe('all');
    s = practiceReducer(s, { type: 'DEMO_ADVANCE' });
    expect(s.currentStepIndex).toBe(1);
    s = practiceReducer(s, { type: 'DEMO_ADVANCE' });
    expect(s.phase).toBe('intro');
  });
});
