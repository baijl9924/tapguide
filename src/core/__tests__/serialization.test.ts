import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  deserializeTutorial,
  estimatePayloadSizeKB,
  normalizeStepText,
  RECOMMENDED_MAX_TEXT_LENGTH,
  serializeTutorial,
  validateTutorial,
} from '../serialization';
import { CURRENT_SCHEMA_VERSION, type Tutorial } from '../types';
import { BUILTIN_TEMPLATES, TEMPLATE_CATEGORIES, TEMPLATE_GROUP_OF } from '../../data/templates';

function makeSampleTutorial(): Tutorial {
  return {
    id: 'tut-sample-1',
    version: CURRENT_SCHEMA_VERSION,
    title: '教妈妈缴水电费',
    subtitle: '在家 2 步完成缴费',
    category: '生活缴费',
    estimatedMinutes: 1,
    createdAt: 1764288000000,
    steps: [
      {
        id: 's1',
        imageId: 'img-1',
        imageDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
        imageWidth: 540,
        imageHeight: 960,
        target: { x: 0.5, y: 0.6, r: 0.12 },
        text: '点绿色的生活缴费',
        dialectHint: '点中间绿色的生活缴费就行',
        audioId: 'aud-1',
        audioDataUrl: 'data:audio/webm;base64,GkXfo59ChoEB',
        audioDurationSec: 4,
      },
    ],
  };
}

describe('serialization & schema v1 validation', () => {
  it('round-trips a valid tutorial with images, audio, and dialectHint losslessly', () => {
    const orig = makeSampleTutorial();
    const json = serializeTutorial(orig);
    const res = deserializeTutorial(json);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.tutorial).toEqual(orig);
    }
  });

  it('rejects empty string and invalid JSON syntax', () => {
    expect(deserializeTutorial('').ok).toBe(false);
    expect(deserializeTutorial('   ').ok).toBe(false);
    expect(deserializeTutorial('{broken json').ok).toBe(false);
  });

  it('rejects non-object top-level values', () => {
    expect(validateTutorial(null).ok).toBe(false);
    expect(validateTutorial([]).ok).toBe(false);
    expect(validateTutorial('hello').ok).toBe(false);
    expect(validateTutorial(123).ok).toBe(false);
  });

  it('rejects missing, invalid, or future schema versions', () => {
    const base = makeSampleTutorial() as unknown as Record<string, unknown>;
    expect(validateTutorial({ ...base, version: undefined }).ok).toBe(false);
    expect(validateTutorial({ ...base, version: 0 }).ok).toBe(false);
    expect(validateTutorial({ ...base, version: 1.5 }).ok).toBe(false);
    const future = validateTutorial({ ...base, version: 99 });
    expect(future.ok).toBe(false);
    if (!future.ok) {
      expect(future.error).toContain('v99');
    }
  });

  it('rejects empty title or empty steps list', () => {
    const base = makeSampleTutorial();
    expect(validateTutorial({ ...base, title: '   ' }).ok).toBe(false);
    expect(validateTutorial({ ...base, steps: [] }).ok).toBe(false);
  });

  it('rejects steps missing target, with NaN/Infinity coords, or blank text', () => {
    const base = makeSampleTutorial();
    expect(
      validateTutorial({
        ...base,
        steps: [{ id: 's1', imageId: 'i1', text: '点这里' }],
      }).ok,
    ).toBe(false);

    expect(
      validateTutorial({
        ...base,
        steps: [
          {
            id: 's1',
            imageId: 'i1',
            target: { x: Number.NaN, y: 0.5, r: 0.1 },
            text: '点这里',
          },
        ],
      }).ok,
    ).toBe(false);

    expect(
      validateTutorial({
        ...base,
        steps: [
          {
            id: 's1',
            imageId: 'i1',
            target: { x: 0.5, y: 0.5, r: 0.1 },
            text: '   ',
          },
        ],
      }).ok,
    ).toBe(false);
  });

  it('clamps out-of-range target coordinates during validation', () => {
    const base = makeSampleTutorial();
    const res = validateTutorial({
      ...base,
      steps: [
        {
          id: 's1',
          imageId: 'i1',
          target: { x: 5, y: -2, r: 2 },
          text: '点这里',
        },
      ],
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.tutorial.steps[0].target).toEqual({ x: 0.96, y: 0.04, r: 0.3 });
    }
  });

  it('strips suspicious non-data URLs from imageDataUrl and audioDataUrl', () => {
    const base = makeSampleTutorial();
    const res = validateTutorial({
      ...base,
      steps: [
        {
          ...base.steps[0],
          imageDataUrl: 'javascript:alert(1)',
          audioDataUrl: 'https://evil.example/a.mp3',
        },
      ],
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.tutorial.steps[0].imageDataUrl).toBeUndefined();
      expect(res.tutorial.steps[0].audioDataUrl).toBeUndefined();
    }
  });

  it('throws on serializeTutorial if tutorial is invalid', () => {
    const bad = { ...makeSampleTutorial(), title: '' };
    expect(() => serializeTutorial(bad)).toThrow();
  });

  it('normalizeStepText counts Chinese characters and flags texts exceeding 20 chars', () => {
    const short = normalizeStepText('  点右下角的「我」  ');
    expect(short.text).toBe('点右下角的「我」');
    expect(short.length).toBe(8);
    expect(short.isLong).toBe(false);

    const exact = normalizeStepText('一二三四五六七八九十一二三四五六七八九十');
    expect(exact.length).toBe(RECOMMENDED_MAX_TEXT_LENGTH);
    expect(exact.isLong).toBe(false);

    const long = normalizeStepText('一二三四五六七八九十一二三四五六七八九十一');
    expect(long.length).toBe(21);
    expect(long.isLong).toBe(true);
  });

  it('estimatePayloadSizeKB returns positive integer KB estimate', () => {
    const kb = estimatePayloadSizeKB(makeSampleTutorial());
    expect(kb).toBeGreaterThanOrEqual(1);
    expect(Number.isInteger(kb)).toBe(true);
  });

  it('preserves rectangular targets and dialectHint through serialize/deserialize round-trip', () => {
    const tpl = BUILTIN_TEMPLATES[0];
    const json = serializeTutorial(tpl);
    const res = deserializeTutorial(json);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.tutorial.steps[1].target.shape).toBe('rect');
      expect(res.tutorial.steps[1].target.w).toBeCloseTo(0.94, 4);
      expect(res.tutorial.steps[0].dialectHint).toContain('右下角');
    }
  });
});

describe('BUILTIN_TEMPLATES integrity checks', () => {
  it('provides 10 built-in high-frequency realistic flows (43 steps total)', () => {
    expect(BUILTIN_TEMPLATES).toHaveLength(10);
    const stepCounts = BUILTIN_TEMPLATES.map((t) => t.steps.length);
    expect(stepCounts).toEqual([6, 5, 5, 5, 4, 4, 3, 4, 3, 4]);
    expect(stepCounts.reduce((a, b) => a + b, 0)).toBe(43);
  });

  it('every built-in template belongs to exactly one home-page group', () => {
    const groupIds = new Set(TEMPLATE_CATEGORIES.map((c) => c.id));
    for (const tpl of BUILTIN_TEMPLATES) {
      expect(groupIds.has(TEMPLATE_GROUP_OF[tpl.id])).toBe(true);
    }
    for (const c of TEMPLATE_CATEGORIES) {
      expect(BUILTIN_TEMPLATES.some((t) => TEMPLATE_GROUP_OF[t.id] === c.id)).toBe(true);
    }
  });

  it('keeps every elder prompt short enough to read at a glance (≤ 20 chars)', () => {
    for (const tpl of BUILTIN_TEMPLATES) {
      for (const step of tpl.steps) {
        expect([...step.text].length).toBeLessThanOrEqual(20);
      }
    }
  });

  it('every built-in template passes schema v1 validation with Retina 780x1688 assets and safe local paths', () => {
    const ids = new Set<string>();
    for (const tpl of BUILTIN_TEMPLATES) {
      expect(ids.has(tpl.id)).toBe(false);
      ids.add(tpl.id);
      const check = validateTutorial(tpl);
      expect(check.ok).toBe(true);
      expect(tpl.steps.length).toBeGreaterThanOrEqual(3);
      for (const step of tpl.steps) {
        expect(step.imageDataUrl?.startsWith('./screens/')).toBe(true);
        expect(step.imageDataUrl?.endsWith('.jpg')).toBe(true);
        expect(step.audioDataUrl?.startsWith('./audio/')).toBe(true);
        expect(step.audioDataUrl?.endsWith('.mp3')).toBe(true);
        const audioDiskPath = path.resolve(
          process.cwd(),
          'public',
          step.audioDataUrl!.replace(/^\.\//, ''),
        );
        expect(fs.existsSync(audioDiskPath)).toBe(true);
        expect(step.imageWidth).toBe(780);
        expect(step.imageHeight).toBe(1688);
        expect(step.target.x).toBeGreaterThan(0);
        expect(step.target.x).toBeLessThan(1);
        expect(step.target.y).toBeGreaterThan(0);
        expect(step.target.y).toBeLessThan(1);
      }
    }
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/audio/done-guided.mp3'))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/audio/done-blind.mp3'))).toBe(true);
  });
});
