import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileJson,
  Play,
  Printer,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import { generateOfflineHtml } from '../core/offlineHtml';
import { estimatePayloadSizeKB, serializeTutorial } from '../core/serialization';
import type { Tutorial } from '../core/types';
import { triggerFileDownload } from '../services/storage';

interface ShareExportModalProps {
  tutorial: Tutorial;
  onClose: () => void;
  onStartPractice: () => void;
  onOpenPrint: () => void;
}

type ExportTab = 'play' | 'html' | 'print' | 'json';

function sanitizeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_').trim() || '手把手教程';
}

export function ShareExportModal({
  tutorial,
  onClose,
  onStartPractice,
  onOpenPrint,
}: ShareExportModalProps) {
  const [tab, setTab] = useState<ExportTab>('play');
  const [copied, setCopied] = useState(false);
  const [downloadedHtml, setDownloadedHtml] = useState(false);
  const [downloadedJson, setDownloadedJson] = useState(false);
  const [qrSvg, setQrSvg] = useState<string>('');

  const shareUrl = (() => {
    if (typeof window === 'undefined') return '';
    const base = `${window.location.origin}${window.location.pathname}`;
    if (tutorial.isTemplate) {
      return `${base}?play=${encodeURIComponent(tutorial.id)}`;
    }
    return base;
  })();

  const estimatedKB = estimatePayloadSizeKB(tutorial);
  const voiceCount = tutorial.steps.filter((s) => Boolean(s.audioDataUrl)).length;

  useEffect(() => {
    let active = true;
    if (!shareUrl) return;
    QRCode.toString(shareUrl, {
      type: 'svg',
      width: 176,
      margin: 1,
      color: { dark: '#1C1917', light: '#FFFFFF' },
    })
      .then((svg) => {
        if (active) setQrSvg(svg);
      })
      .catch(() => {
        if (active) setQrSvg('');
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback select
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadOfflineHtml = () => {
    const html = generateOfflineHtml(tutorial);
    triggerFileDownload(
      html,
      `${sanitizeFilename(tutorial.title)}-手把手演练.html`,
      'text/html;charset=utf-8',
    );
    setDownloadedHtml(true);
    setTimeout(() => setDownloadedHtml(false), 2500);
  };

  const handleDownloadJson = () => {
    const json = serializeTutorial(tutorial);
    triggerFileDownload(
      json,
      `${sanitizeFilename(tutorial.title)}.tapguide.json`,
      'application/json;charset=utf-8',
    );
    setDownloadedJson(true);
    setTimeout(() => setDownloadedJson(false), 2500);
  };

  const tabs: { id: ExportTab; label: string; icon: typeof Share2 }[] = [
    { id: 'play', label: '长辈演练', icon: Smartphone },
    { id: 'html', label: '离线 HTML', icon: FileCode2 },
    { id: 'print', label: 'A4 折页', icon: Printer },
    { id: 'json', label: '备份包', icon: FileJson },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="一键生成与交付中心"
    >
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E8DFD3] bg-[#FAF6F0] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8DFD3] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E0533C]/12 text-[#E0533C]">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#1C1917]">
                一键生成 · 三端交付给爸妈
              </h2>
              <p className="text-xs text-[#78716C]">
                {tutorial.title} · 共 {tutorial.steps.length} 步
                {voiceCount > 0 ? ` · 含 ${voiceCount} 段子女原声` : ' · 慢速语音朗读'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#78716C] transition hover:bg-[#F3ECE2] hover:text-[#1C1917]"
            aria-label="关闭弹窗"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 border-b border-[#E8DFD3] bg-[#F5EFE6] p-3 sm:grid-cols-4">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'bg-[#E0533C] text-white shadow-sm'
                    : 'bg-white text-[#44403C] hover:bg-[#FFF9F2]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'play' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
                <div className="flex flex-col items-center gap-5 sm:flex-row">
                  {qrSvg && (
                    <div className="shrink-0 rounded-2xl border border-[#E8DFD3] bg-white p-3.5 shadow-xs">
                      <div
                        className="h-40 w-40"
                        dangerouslySetInnerHTML={{ __html: qrSvg }}
                      />
                      <p className="mt-2 text-center text-xs font-bold text-[#78716C]">
                        {tutorial.isTemplate ? '微信扫码直接演练' : '扫码打开手把手卡片'}
                      </p>
                    </div>
                  )}

                  <div className="flex-1 space-y-3 text-center sm:text-left">
                    <h3 className="text-lg font-extrabold text-[#1C1917]">
                      {tutorial.isTemplate
                        ? '内置模板已生成免登录直达链接'
                        : '已保存到本机，随时交给爸妈直接练'}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#57534E]">
                      {tutorial.isTemplate
                        ? '把下方链接发到微信给爸妈，点开就能全屏点红圈练习、带语音提醒，点错也不会扣费。'
                        : '为保护手机号、余额等截图隐私，您上传的截图和方言录音仅安全保存在本地设备中。当面教可直接点下方按钮开始演练；远程发给爸妈推荐使用「单文件离线 HTML」或「可打印 A4 折页」。'}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onStartPractice();
                        }}
                        className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#E0533C] px-5 py-3 text-base font-extrabold text-white shadow-md shadow-[#E0533C]/20 transition hover:bg-[#C8422C]"
                      >
                        <Play className="h-5 w-5 fill-current" />
                        立刻进入长辈演练页
                      </button>
                    </div>
                  </div>
                </div>

                {tutorial.isTemplate && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E8DFD3] bg-[#FAF6F0] p-2">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      className="flex-1 bg-transparent px-2 text-xs text-[#44403C] outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#44403C]"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? '已复制' : '复制链接'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'html' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#1C1917]">
                      导出单文件离线交互演练 HTML
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#57534E]">
                      将全部 {tutorial.steps.length} 张截图
                      {voiceCount > 0 ? ` + ${voiceCount} 段子女方言原声` : ''}
                      、呼吸灯红圈与语音演练引擎打包为 <strong>1 个独立 .html 文件</strong>（约 {estimatedKB} KB），
                      <strong>完全不需要联网</strong>也能打开交互点按练习！
                    </p>
                  </div>
                  <div className="shrink-0 rounded-2xl bg-[#FEF3C7] px-3 py-2 text-center">
                    <div className="text-lg font-black text-[#B45309]">{estimatedKB} KB</div>
                    <div className="text-[11px] font-bold text-[#92400E]">单文件体积</div>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
                  <strong>💡 微信发送小贴士：</strong>
                  微信内置文件预览可能拦截本地 HTML 脚本。把文件发给爸妈后，如果点开不能动，请教爸妈点右上角「···」→「用其他应用打开 / 浏览器打开」，即可顺畅全屏发声演练。
                </div>

                <button
                  type="button"
                  onClick={handleDownloadOfflineHtml}
                  className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E0533C] px-5 py-3 text-base font-extrabold text-white shadow-md shadow-[#E0533C]/20 transition hover:bg-[#C8422C]"
                >
                  {downloadedHtml ? (
                    <>
                      <Check className="h-5 w-5" />
                      已开始下载离线演练文件！
                    </>
                  ) : (
                    <>
                      <Download className="h-5 w-5" />
                      一键下载单文件离线 HTML
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {tab === 'print' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
                <h3 className="text-lg font-extrabold text-[#1C1917]">
                  生成可打印 A4 大字折叠图解
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#57534E]">
                  很多长辈对着手机来回切屏容易晕。一键排版成<strong>高对比度大字 A4 折页</strong>，带红圈序号标注、裁剪折叠虚线和“练过打勾框”——打出来折成卡片放手机壳后面，或贴在冰箱上随时看！
                </p>

                <ul className="mt-4 grid grid-cols-1 gap-2 text-sm text-[#44403C] sm:grid-cols-2">
                  <li className="rounded-xl bg-[#FAF6F0] px-3 py-2.5 font-semibold">
                    ✓ 支持四格折页 / 两格特大字
                  </li>
                  <li className="rounded-xl bg-[#FAF6F0] px-3 py-2.5 font-semibold">
                    ✓ 红圈高亮保真，清晰不漏墨
                  </li>
                </ul>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPrint();
                  }}
                  className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1C1917] px-5 py-3 text-base font-extrabold text-white transition hover:bg-[#332E2A]"
                >
                  <Printer className="h-5 w-5" />
                  打开 A4 折页打印预览
                </button>
              </div>
            </div>
          )}

          {tab === 'json' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
                <h3 className="text-lg font-extrabold text-[#1C1917]">
                  导出工程教程包（.tapguide.json）
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#57534E]">
                  完整保存所有截图、红圈坐标、大白话提示和子女方言录音（Schema v1 版本）。可发给兄弟姐妹一起复用，或在爸妈手机打开本网站后点首页「导入教程包」立刻演练！
                </p>

                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-white px-5 py-3 text-base font-extrabold text-[#1C1917] transition hover:bg-[#FAF6F0]"
                >
                  {downloadedJson ? (
                    <>
                      <Check className="h-5 w-5 text-emerald-600" />
                      已导出 .tapguide.json 教程包
                    </>
                  ) : (
                    <>
                      <FileJson className="h-5 w-5" />
                      下载 .tapguide.json 教程包
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
