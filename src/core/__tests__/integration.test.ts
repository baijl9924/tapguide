import { describe, expect, it } from 'vitest';
import { computeContainRect, imageToScreenPoint, targetToScreenCircle } from '../geometry';
import { hitTestScreen } from '../hitTest';
import {
  createPracticeState,
  getProgressLabel,
  getProgressPercent,
  practiceReducer,
} from '../stateMachine';
import { BUILTIN_TEMPLATES } from '../../data/templates';

const DEVICE_VIEWPORTS = [
  { name: 'iPhone SE portrait (375x500)', width: 375, height: 500 },
  { name: 'iPhone 15 portrait (390x680)', width: 390, height: 680 },
  { name: 'Android narrow (360x640)', width: 360, height: 640 },
  { name: 'iPad portrait (768x860)', width: 768, height: 860 },
  { name: 'iPad landscape (1024x600)', width: 1024, height: 600 },
  { name: 'Desktop 16:9 (1280x580)', width: 1280, height: 580 },
  { name: 'Ultrawide 21:9 (1920x640)', width: 1920, height: 640 },
];

describe('cross-device template alignment & full walkthrough integration', () => {
  for (const vp of DEVICE_VIEWPORTS) {
    it(`aligns every built-in template step target accurately on ${vp.name}`, () => {
      for (const tpl of BUILTIN_TEMPLATES) {
        for (const step of tpl.steps) {
          const rect = computeContainRect(
            { width: vp.width, height: vp.height },
            { width: step.imageWidth || 540, height: step.imageHeight || 960 },
          );
          const circle = targetToScreenCircle(step.target, rect);
          const center = imageToScreenPoint(
            { x: step.target.x, y: step.target.y },
            rect,
          );

          // Center must lie strictly inside rendered image bounds
          expect(center.x).toBeGreaterThanOrEqual(rect.x);
          expect(center.x).toBeLessThanOrEqual(rect.x + rect.width);
          expect(center.y).toBeGreaterThanOrEqual(rect.y);
          expect(center.y).toBeLessThanOrEqual(rect.y + rect.height);

          // Tapping exact center always hits
          expect(hitTestScreen(center, step.target, rect).hit).toBe(true);

          // Tapping inside 90% of visual radius always hits
          expect(
            hitTestScreen(
              { x: circle.cx + circle.radiusPx * 0.9, y: circle.cy },
              step.target,
              rect,
            ).hit,
          ).toBe(true);
        }
      }
    });
  }

  for (const tpl of BUILTIN_TEMPLATES) {
    it(`completes full 4-step elder walkthrough with misses + hint escalation for "${tpl.title}"`, () => {
      const rect = computeContainRect({ width: 390, height: 620 }, { width: 540, height: 960 });
      let state = createPracticeState(tpl.steps.length);
      state = practiceReducer(state, { type: 'START_PRACTICE', now: 10_000 });

      tpl.steps.forEach((step, idx) => {
        expect(state.phase).toBe('practicing');
        expect(state.currentStepIndex).toBe(idx);
        expect(getProgressLabel(state)).toBe(`第 ${idx + 1} 步 / 共 ${tpl.steps.length} 步`);

        // On step 0, simulate 3 misses on the opposite corner to verify finger hint escalation
        if (idx === 0) {
          const farCorner = {
            x: step.target.x > 0.5 ? rect.x + 12 : rect.x + rect.width - 12,
            y: step.target.y > 0.5 ? rect.y + 12 : rect.y + rect.height - 12,
          };
          expect(hitTestScreen(farCorner, step.target, rect).hit).toBe(false);

          for (let miss = 1; miss <= 3; miss++) {
            state = practiceReducer(state, { type: 'TAP_MISS', point: farCorner });
            expect(state.stepWrongCount).toBe(miss);
            expect(state.showFingerHint).toBe(miss >= 3);
          }
        }

        // Now tap accurately inside the red circle
        const center = imageToScreenPoint({ x: step.target.x, y: step.target.y }, rect);
        expect(hitTestScreen(center, step.target, rect).hit).toBe(true);
        state = practiceReducer(state, { type: 'TAP_HIT', now: 12_000 + idx * 3000 });
        expect(state.phase).toBe('step_success');

        state = practiceReducer(state, { type: 'ADVANCE_STEP', now: 13_000 + idx * 3000 });
      });

      expect(state.phase).toBe('completed');
      expect(getProgressPercent(state)).toBe(100);
      expect(state.totalWrongTaps).toBe(3);
      expect(state.firstTrySteps).toBe(tpl.steps.length - 1);
    });
  }
});
