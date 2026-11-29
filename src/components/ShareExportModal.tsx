import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileJson,
  Lock,
  MessageCircle,
  Play,
  Printer,
  RefreshCw,
  Share2,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { generateOfflineHtml } from '../core/offlineHtml';
import { estimatePayloadSizeKB, serializeTutorial } from '../core/serialization';
import type { Tutorial } from '../core/types';
import {
  checkCloudHealth,
  formatExpiryDate,
  getLocalCloudRecord,
  publishEncryptedTutorial,
  revokeCloudTutorial,
  type CloudHealthInfo,
  type CloudShareRecord,
  type CloudTtlDays,
  type PublishStage,
} from '../services/cloudShare';
import { hydrateTutorialMedia } from '../services/media';
import { copyTextToClipboard } from '../services/share';
import { triggerFileDownload } from '../services/storage';

interface ShareExportModalProps {
  tutorial: Tutorial;
  onClose: () => void;
  onStartPractice: () => void;
  onOpenPrint: () => void;
  onCloudRecordChange?: () => void;
}

type ExportTab = 'play' | 'html' | 'print' | 'json';

function sanitizeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_').trim() || '手把手教程';
}

const STAGE_LABEL: Record<PublishStage, string> = {
  hydrating: '正在打包截图与语音…',
  encrypting: '正在本机 AES-256-GCM 加密…',
  uploading: '正在上传密文到云端…',
};

const TTL_OPTIONS: { days: CloudTtlDays; label: string }[] = [
  { days: 1, label: '1 天（练完即焚）' },
  { days: 7, label: '7 天' },
  { days: 30, label: '30 天（推荐）' },
];

export function ShareExportModal({
  tutorial,
  onClose,
  onStartPractice,
  onOpenPrint,
  onCloudRecordChange,
}: ShareExportModalProps) {
  const [tab, setTab] = useState<ExportTab>('play');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedWechat, setCopiedWechat] = useState(false);
  const [downloadedHtml, setDownloadedHtml] = useState(false);
  const [downloadedJson, setDownloadedJson] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [qrSvg, setQrSvg] = useState<string>('');

  // Cloud E2EE Share state (for custom tutorials)
  const [cloudHealth, setCloudHealth] = useState<CloudHealthInfo | null>(null);
  const [cloudRecord, setCloudRecord] = useState<CloudShareRecord | null>(() =>
    tutorial.isTemplate ? null : getLocalCloudRecord(tutorial.id),
  );
  const [ttlDays, setTtlDays] = useState<CloudTtlDays>(30);
  const [publishStage, setPublishStage] = useState<PublishStage | null>(null);
  const [revoking, setRevoking] = useState(false);
  const [cloudError, setCloudError] = useState<string>('');

  useEffect(() => {
    if (tutorial.isTemplate) return;
    let active = true;
    setCloudRecord(getLocalCloudRecord(tutorial.id));
    setCloudError('');
    void checkCloudHealth().then((info) => {
      if (active) setCloudHealth(info);
    });
    return () => {
      active = false;
    };
  }, [tutorial.id, tutorial.isTemplate]);

  const activeShareUrl = (() => {
    if (typeof window === 'undefined') return '';
    if (tutorial.isTemplate) {
      const base = `${window.location.origin}${window.location.pathname}`;
      return `${base}?play=${encodeURIComponent(tutorial.id)}`;
    }
    return cloudRecord?.shareUrl ?? '';
  })();

  const wechatScript = activeShareUrl
    ? `爸/妈，我给您准备了一份《${tutorial.title}》的手把手模拟练习，不用怕点错扣钱！点这个链接进去照着红框点两遍就会啦：\n${activeShareUrl}`
    : `爸/妈，我刚给您做了一份《${tutorial.title}》的专属练习卡片！把刚发您的离线文件点右上角「用浏览器打开」，就能跟着红框和我的语音练两遍，点错也不扣钱~`;

  const unhydratedBuiltins = tutorial.steps.filter(
    (s) => Boolean(s.imageDataUrl) && !s.imageDataUrl?.startsWith('data:'),
  ).length;
  const estimatedKB = estimatePayloadSizeKB(tutorial) + unhydratedBuiltins * 135;
  const voiceCount = tutorial.steps.filter((s) => Boolean(s.audioDataUrl)).length;

  useEffect(() => {
    let active = true;
    if (!activeShareUrl) {
      setQrSvg('');
      return;
    }
    QRCode.toString(activeShareUrl, {
      type: 'svg',
      width: 164,
      margin: 2,
      color: { dark: '#111827', light: '#FFFFFF' },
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
  }, [activeShareUrl]);

  const copyText = async (text: string, onSuccess: () => void) => {
    const ok = await copyTextToClipboard(text);
    if (ok) onSuccess();
  };

  const handlePublishToCloud = async () => {
    setCloudError('');
    const previousRecord = cloudRecord;
    try {
      const next = await publishEncryptedTutorial(tutorial, {
        ttlDays,
        onStage: (st) => setPublishStage(st),
      });
      setCloudRecord(next);
      onCloudRecordChange?.();
      // Quietly revoke superseded link so old ciphertexts don't linger
      if (previousRecord && previousRecord.shortId !== next.shortId) {
        void revokeCloudTutorial(previousRecord).catch(() => {
          // ignore cleanup failure
        });
      }
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : '云端加密上传失败，请稍后重试');
    } finally {
      setPublishStage(null);
    }
  };

  const handleRevokeCloud = async () => {
    if (!cloudRecord) return;
    if (
      !window.confirm(
        '确定立即销毁云端链接吗？销毁后原链接和二维码立刻失效，本机保存的教程不会受影响。',
      )
    ) {
      return;
    }
    setCloudError('');
    setRevoking(true);
    try {
      await revokeCloudTutorial(cloudRecord);
      setCloudRecord(null);
      onCloudRecordChange?.();
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : '撤回失败，请稍后再试');
    } finally {
      setRevoking(false);
    }
  };

  const handleDownloadOfflineHtml = async () => {
    setExporting(true);
    try {
      const hydrated = await hydrateTutorialMedia(tutorial);
      const html = generateOfflineHtml(hydrated);
      triggerFileDownload(
        html,
        `${sanitizeFilename(tutorial.title)}-手把手演练.html`,
        'text/html;charset=utf-8',
      );
      setDownloadedHtml(true);
      setTimeout(() => setDownloadedHtml(false), 2500);
    } finally {
      setExporting(false);
    }
  };

  const handlePreviewOfflineHtml = async () => {
    setExporting(true);
    try {
      const hydrated = await hydrateTutorialMedia(tutorial);
      const html = generateOfflineHtml(hydrated);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadJson = async () => {
    setExporting(true);
    try {
      const hydrated = await hydrateTutorialMedia(tutorial);
      const json = serializeTutorial(hydrated);
      triggerFileDownload(
        json,
        `${sanitizeFilename(tutorial.title)}.tapguide.json`,
        'application/json;charset=utf-8',
      );
      setDownloadedJson(true);
      setTimeout(() => setDownloadedJson(false), 2500);
    } finally {
      setExporting(false);
    }
  };

  const tabs: { id: ExportTab; label: string; icon: typeof Share2 }[] = [
    { id: 'play', label: tutorial.isTemplate ? '链接与扫码' : '加密云端链', icon: Smartphone },
    { id: 'html', label: '离线 HTML', icon: FileCode2 },
    { id: 'print', label: 'A4 与长图', icon: Printer },
    { id: 'json', label: '备份包', icon: FileJson },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="一键生成与交付中心"
    >
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E5E7EB] bg-[#F5F6F8] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#111827] text-[#07C160]">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#111827]">
                一键交付给爸妈
              </h2>
              <p className="text-xs text-[#6B7280]">
                {tutorial.title} · 共 {tutorial.steps.length} 步
                {voiceCount > 0 ? ` · 含 ${voiceCount} 段子女原声` : ' · 慢速语音朗读'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
            aria-label="关闭弹窗"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 border-b border-[#E5E7EB] bg-[#F3F4F6] p-3 sm:grid-cols-4">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'bg-[#111827] text-white shadow-sm'
                    : 'bg-white text-[#374151] hover:bg-[#F9FAFB]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'play' && (
            <div className="space-y-4">
              {tutorial.isTemplate ? (
                /* Built-in template direct link + QR */
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                  <div className="flex flex-col items-center gap-5 sm:flex-row">
                    {qrSvg && (
                      <div className="flex shrink-0 flex-col items-center rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
                        <div
                          className="h-[152px] w-[152px] [&>svg]:h-full [&>svg]:w-full"
                          dangerouslySetInnerHTML={{ __html: qrSvg }}
                        />
                        <p className="mt-2.5 text-center text-xs font-bold text-[#4B5563]">
                          微信扫码直接开练
                        </p>
                      </div>
                    )}

                    <div className="flex-1 space-y-3 text-center sm:text-left">
                      <h3 className="text-lg font-extrabold text-[#111827]">
                        已生成免登录直达链接与二维码
                      </h3>
                      <p className="text-sm leading-relaxed text-[#4B5563]">
                        把链接或二维码发给爸妈，点开即进入全屏模拟演练（支持红圈带练 + 关红圈盲练巩固）。
                      </p>

                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onStartPractice();
                          }}
                          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#07C160] px-5 py-3 text-base font-extrabold text-white shadow-md shadow-[#07C160]/20 transition hover:bg-[#059669]"
                        >
                          <Play className="h-5 w-5 fill-current" />
                          立刻进入长辈演练
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-2">
                    <input
                      type="text"
                      readOnly
                      value={activeShareUrl}
                      className="flex-1 bg-transparent px-2 text-xs text-[#374151] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(activeShareUrl, () => {
                          setCopiedUrl(true);
                          setTimeout(() => setCopiedUrl(false), 2000);
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#374151]"
                    >
                      {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedUrl ? '已复制' : '复制链接'}
                    </button>
                  </div>
                </div>
              ) : (
                /* Custom tutorial: Zero-Knowledge E2EE Cloud Short Link */
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                  <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#07C160]/30 bg-[#ECFDF5] px-3.5 py-2.5 text-xs leading-relaxed text-[#065F46]">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                    <span>
                      <strong>端到端零知识加密（AES-256-GCM）：</strong>
                      截图与方言语音先在你本机加密成密文再上传；解密密钥只放在链接 <code className="rounded bg-white/80 px-1 font-mono">#k=</code> 后面，不会传给服务器，服务器也看不见内容。
                    </span>
                  </div>

                  {cloudRecord ? (
                    /* Active encrypted link + QR + revoke */
                    <div>
                      <div className="flex flex-col items-center gap-5 sm:flex-row">
                        {qrSvg && (
                          <div className="flex shrink-0 flex-col items-center rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
                            <div
                              className="h-[152px] w-[152px] [&>svg]:h-full [&>svg]:w-full"
                              dangerouslySetInnerHTML={{ __html: qrSvg }}
                            />
                            <p className="mt-2.5 text-center text-xs font-bold text-[#4B5563]">
                              微信扫码直接解密开练
                            </p>
                          </div>
                        )}

                        <div className="flex-1 space-y-3 text-center sm:text-left">
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-extrabold text-[#059669]">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            云端加密短链已生效
                          </div>
                          <h3 className="text-lg font-extrabold text-[#111827]">
                            发微信给爸妈，点开就能练
                          </h3>
                          <p className="text-xs leading-relaxed text-[#6B7280]">
                            到期自动销毁：<strong>{formatExpiryDate(cloudRecord.expiresAt)}</strong> · 密文体积{' '}
                            {Math.max(1, Math.round(cloudRecord.sizeBytes / 1024))} KB
                          </p>

                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onStartPractice();
                              }}
                              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#07C160] px-4 text-sm font-extrabold text-white transition hover:bg-[#059669]"
                            >
                              <Play className="h-4 w-4 fill-current" />
                              本机演练
                            </button>
                            <a
                              href={cloudRecord.shareUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-xs font-extrabold text-[#111827] hover:border-[#111827]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              新窗口验链
                            </a>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-2">
                        <input
                          type="text"
                          readOnly
                          data-testid="cloud-share-url-input"
                          value={cloudRecord.shareUrl}
                          className="flex-1 bg-transparent px-2 font-mono text-xs text-[#374151] outline-none"
                        />
                        <button
                          type="button"
                          data-testid="copy-cloud-url-btn"
                          onClick={() =>
                            void copyText(cloudRecord.shareUrl, () => {
                              setCopiedUrl(true);
                              setTimeout(() => setCopiedUrl(false), 2000);
                            })
                          }
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#374151]"
                        >
                          {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedUrl ? '已复制' : '复制加密短链'}
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F4F6] pt-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-[#6B7280]">有效期：</span>
                          {TTL_OPTIONS.map((opt) => (
                            <button
                              key={opt.days}
                              type="button"
                              onClick={() => setTtlDays(opt.days)}
                              className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
                                ttlDays === opt.days
                                  ? 'bg-[#111827] text-white'
                                  : 'bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]'
                              }`}
                            >
                              {opt.days} 天
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={publishStage !== null || revoking}
                            onClick={() => void handlePublishToCloud()}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-bold text-[#374151] hover:border-[#111827] disabled:opacity-50"
                          >
                            <RefreshCw className={`h-3.5 w-3.5 ${publishStage ? 'animate-spin' : ''}`} />
                            {publishStage ? STAGE_LABEL[publishStage] : '重新加密更新'}
                          </button>
                          <button
                            type="button"
                            data-testid="revoke-cloud-btn"
                            disabled={publishStage !== null || revoking}
                            onClick={() => void handleRevokeCloud()}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-[#E5252A] hover:bg-red-100 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {revoking ? '销毁中…' : '立即销毁云端链接'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : cloudHealth?.available === false ? (
                    /* Static-only graceful fallback */
                    <div className="space-y-3">
                      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
                        <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                        <div>
                          <strong>当前以纯静态模式运行（未连接云端存储服务）</strong>
                          <p className="mt-1">
                            当面教可直接点击「本机演练」；远程发送给爸妈可切换到「离线 HTML」或「A4 与长图」。通过 <code className="font-mono">npm start</code> 或全栈部署启动后端后，此处会自动启用一键云端加密短链。
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onStartPractice();
                          }}
                          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#07C160] px-5 py-3 text-base font-extrabold text-white transition hover:bg-[#059669]"
                        >
                          <Play className="h-5 w-5 fill-current" />
                          立刻进入长辈演练
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('html')}
                          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#111827] bg-white px-4 text-sm font-extrabold text-[#111827] hover:bg-[#F9FAFB]"
                        >
                          <FileCode2 className="h-4 w-4" />
                          导出离线 HTML
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Ready to encrypt & upload */
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-lg font-extrabold text-[#111827]">
                          生成微信可点开的加密短链与二维码
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[#4B5563]">
                          别人打开链接就能直接演练你做的这 {tutorial.steps.length} 步教程（含截图与语音），无需安装、无需注册。
                        </p>
                      </div>

                      <div>
                        <div className="mb-2 text-xs font-extrabold text-[#374151]">
                          选择云端有效期（到期自动销毁密文）：
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {TTL_OPTIONS.map((opt) => (
                            <button
                              key={opt.days}
                              type="button"
                              onClick={() => setTtlDays(opt.days)}
                              className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                                ttlDays === opt.days
                                  ? 'border-[#111827] bg-[#111827] text-white'
                                  : 'border-[#E5E7EB] bg-[#F9FAFB] text-[#374151] hover:border-[#111827]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <button
                          type="button"
                          data-testid="publish-cloud-btn"
                          disabled={publishStage !== null || cloudHealth === null}
                          onClick={() => void handlePublishToCloud()}
                          className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#07C160] px-5 py-3 text-base font-extrabold text-white shadow-md shadow-[#07C160]/20 transition hover:bg-[#059669] disabled:opacity-60"
                        >
                          <Cloud className="h-5 w-5" />
                          {publishStage
                            ? STAGE_LABEL[publishStage]
                            : cloudHealth === null
                              ? '正在检测云端服务…'
                              : '加密上传，生成微信短链'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onStartPractice();
                          }}
                          className="inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#E5E7EB] bg-white px-4 text-sm font-extrabold text-[#111827] hover:border-[#111827]"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          本机直接练
                        </button>
                      </div>
                    </div>
                  )}

                  {cloudError && (
                    <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-[#DC2626]">
                      {cloudError}
                    </div>
                  )}
                </div>
              )}

              {/* 1-Click Warm WeChat Message Copy */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#111827]">
                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                    附赠发给爸妈的微信暖心话术
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(wechatScript, () => {
                        setCopiedWechat(true);
                        setTimeout(() => setCopiedWechat(false), 2000);
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700 hover:bg-emerald-100"
                  >
                    {copiedWechat ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedWechat ? '已复制话术' : '一键复制话术'}
                  </button>
                </div>
                <p className="mt-2 break-all rounded-xl bg-[#F9FAFB] p-3 text-xs leading-relaxed text-[#4B5563]">
                  {wechatScript}
                </p>
              </div>
            </div>
          )}

          {tab === 'html' && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-extrabold text-[#111827]">
                    单文件离线交互 HTML（断网也能点着练）
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#4B5563]">
                    内嵌全部 {tutorial.steps.length} 张截图
                    {voiceCount > 0 ? ` + ${voiceCount} 段子女方言原声` : ''}
                    、聚光灯红框演练与盲练考核引擎，打包为 <strong>1 个独立 .html 文件</strong>，零外部依赖！
                  </p>
                </div>
                <div className="shrink-0 rounded-2xl bg-[#FEF3C7] px-3.5 py-2 text-center">
                  <div className="text-lg font-black text-[#B45309]">{estimatedKB} KB</div>
                  <div className="text-[11px] font-bold text-[#92400E]">单文件体积</div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
                <strong>提示：</strong>
                发给爸妈后如在微信内置预览打不开脚本，请引导点右上角「···」→「在浏览器中打开」，即可全屏发声、离线畅练。
              </div>

              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleDownloadOfflineHtml()}
                  className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#111827] px-5 py-3 text-base font-extrabold text-white transition hover:bg-[#07C160] disabled:opacity-60"
                >
                  {downloadedHtml ? (
                    <>
                      <Check className="h-5 w-5" />
                      已下载离线演练文件！
                    </>
                  ) : exporting ? (
                    <>正在打包离线图文…</>
                  ) : (
                    <>
                      <Download className="h-5 w-5" />
                      下载单文件离线 HTML
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handlePreviewOfflineHtml()}
                  className="inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#E5E7EB] bg-white px-4 text-sm font-extrabold text-[#111827] hover:bg-[#F9FAFB] disabled:opacity-60"
                >
                  <ExternalLink className="h-4 w-4" />
                  新窗口试跑离线页
                </button>
              </div>
            </div>
          )}

          {tab === 'print' && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <h3 className="text-lg font-extrabold text-[#111827]">
                省墨 A4 口袋折页 & 微信大字长图 PNG
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#4B5563]">
                纯白底省墨排版，不浪费家用打印机墨水。打印出来沿虚线对折可夹进手机壳或贴在冰箱上；也支持一键导出 1080px 高清 PNG 大字长图发微信群！
              </p>

              <ul className="mt-4 grid grid-cols-1 gap-2 text-sm text-[#374151] sm:grid-cols-2">
                <li className="rounded-xl bg-[#F9FAFB] px-3 py-2.5 font-semibold">
                  ✓ 双列口袋折页 / 单列特大字版
                </li>
                <li className="rounded-xl bg-[#F9FAFB] px-3 py-2.5 font-semibold">
                  ✓ 一键导出高清 PNG 微信长图
                </li>
              </ul>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPrint();
                }}
                className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#111827] px-5 py-3 text-base font-extrabold text-white transition hover:bg-[#374151]"
              >
                <Printer className="h-5 w-5" />
                打开 A4 折页与高清长图预览
              </button>
            </div>
          )}

          {tab === 'json' && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <h3 className="text-lg font-extrabold text-[#111827]">
                导出工程教程包（.tapguide.json）
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#4B5563]">
                完整保存所有截图、红框坐标、大白话提示和子女方言原声（Schema v1）。发给家人后在首页点「导入教程包」即可恢复并直接演练！
              </p>

              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleDownloadJson()}
                className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#111827] bg-white px-5 py-3 text-base font-extrabold text-[#111827] transition hover:bg-[#F9FAFB] disabled:opacity-60"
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
          )}
        </div>
      </div>
    </div>
  );
}
