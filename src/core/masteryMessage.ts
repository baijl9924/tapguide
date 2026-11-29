import type { PracticeMode } from './types';

export interface MasteryReport {
  title: string;
  mode: PracticeMode;
  totalSteps: number;
  firstTrySteps: number;
  durationSec: number;
}

/**
 * The words a parent sends back to their child after finishing a practice run.
 *
 * Closes the loop of "子女做教程 → 爸妈练 → 子女知道爸妈练会了没有" without any
 * backend: the elder copies / system-shares this plain text into WeChat.
 * Kept short, first-person and in plain spoken Chinese so it reads like the parent wrote it.
 */
export function buildMasteryMessage(report: MasteryReport): string {
  const title = report.title.trim() || '手机操作';
  const total = Math.max(0, Math.floor(report.totalSteps));
  const firstTry = Math.min(total, Math.max(0, Math.floor(report.firstTrySteps)));
  const sec = Math.max(0, Math.round(report.durationSec));

  const headline =
    report.mode === 'blind'
      ? `我把《${title}》练会啦！关掉红圈也能自己点完全部 ${total} 步。`
      : `我跟着红圈练完了《${title}》，${total} 步都点对了。`;

  const stats: string[] = [];
  if (firstTry > 0) stats.push(`一次就点对 ${firstTry} 步`);
  if (sec > 0) stats.push(`用了 ${formatDuration(sec)}`);
  const statLine = stats.length > 0 ? `（${stats.join('，')}）` : '';

  const closing =
    report.mode === 'blind'
      ? '下回在真手机上我自己来试试。'
      : '我再关掉红圈练一遍。';

  return `${headline}${statLine}${closing}——来自「手把手卡片」`;
}

export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  if (sec < 60) return `${sec} 秒`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s === 0 ? `${m} 分钟` : `${m} 分 ${s} 秒`;
}
