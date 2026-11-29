import { describe, expect, it } from 'vitest';
import { buildMasteryMessage, formatDuration } from '../masteryMessage';

describe('buildMasteryMessage (parent → child "我学会了" report)', () => {
  const base = {
    title: '教妈妈关掉自动续费',
    totalSteps: 6,
    firstTrySteps: 5,
    durationSec: 48,
  };

  it('writes a blind-mastery message in first person with stats', () => {
    const msg = buildMasteryMessage({ ...base, mode: 'blind' });
    expect(msg).toContain('我把《教妈妈关掉自动续费》练会啦');
    expect(msg).toContain('关掉红圈也能自己点完全部 6 步');
    expect(msg).toContain('一次就点对 5 步');
    expect(msg).toContain('用了 48 秒');
    expect(msg).toContain('手把手卡片');
  });

  it('writes a guided-round message that nudges the next blind round', () => {
    const msg = buildMasteryMessage({ ...base, mode: 'guided' });
    expect(msg).toContain('跟着红圈练完了');
    expect(msg).toContain('再关掉红圈练一遍');
  });

  it('clamps firstTrySteps to totalSteps and never shows negatives', () => {
    const msg = buildMasteryMessage({ ...base, mode: 'blind', firstTrySteps: 99, durationSec: -3 });
    expect(msg).toContain('一次就点对 6 步');
    expect(msg).not.toContain('-');
    expect(msg).not.toContain('用了');
  });

  it('falls back to a neutral title when the tutorial title is blank', () => {
    const msg = buildMasteryMessage({ ...base, title: '   ', mode: 'guided' });
    expect(msg).toContain('《手机操作》');
  });

  it('does not brag about "一次就点对 0 步" when every step needed a retry', () => {
    const msg = buildMasteryMessage({ ...base, mode: 'blind', firstTrySteps: 0 });
    expect(msg).not.toContain('一次就点对');
    expect(msg).toContain('（用了 48 秒）');
  });

  it('formats long durations in minutes', () => {
    expect(formatDuration(45)).toBe('45 秒');
    expect(formatDuration(60)).toBe('1 分钟');
    expect(formatDuration(135)).toBe('2 分 15 秒');
  });
});
