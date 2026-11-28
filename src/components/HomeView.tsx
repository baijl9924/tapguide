import { useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  Edit3,
  Eye,
  FileCode2,
  FolderUp,
  Hand,
  HeartHandshake,
  Mic,
  Play,
  Plus,
  Printer,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { generateOfflineHtml } from '../core/offlineHtml';
import { deserializeTutorial } from '../core/serialization';
import type { Tutorial } from '../core/types';
import { BUILTIN_TEMPLATES } from '../data/templates';
import { triggerFileDownload } from '../services/storage';

interface HomeViewProps {
  savedTutorials: Tutorial[];
  onStartPractice: (tutorial: Tutorial, demo?: boolean) => void;
  onStartCreate: (fromTutorial?: Tutorial | null) => void;
  onOpenPrint: (tutorial: Tutorial) => void;
  onOpenShare: (tutorial: Tutorial) => void;
  onDeleteSaved: (id: string) => void;
  onImportTutorial: (tutorial: Tutorial) => Promise<void>;
}

export function HomeView({
  savedTutorials,
  onStartPractice,
  onStartCreate,
  onOpenPrint,
  onOpenShare,
  onDeleteSaved,
  onImportTutorial,
}: HomeViewProps) {
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [importNotice, setImportNotice] = useState<string>('');

  const featuredTemplate = BUILTIN_TEMPLATES[0];

  const handleQuickDownloadHtml = (tutorial: Tutorial) => {
    const html = generateOfflineHtml(tutorial);
    const safeName = tutorial.title.replace(/[\\/:*?"<>|]/g, '_') || '手把手教程';
    triggerFileDownload(html, `${safeName}-手把手演练.html`, 'text/html;charset=utf-8');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = deserializeTutorial(text);
      if (!res.ok) {
        setImportNotice(`导入失败：${res.error}`);
        return;
      }
      await onImportTutorial(res.tutorial);
      setImportNotice(`已成功导入「${res.tutorial.title}」，现在就可以练习！`);
      setTimeout(() => setImportNotice(''), 4000);
    } catch {
      setImportNotice('读取文件失败，请选择有效的 .tapguide.json 教程包');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1C1917]">
      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        onChange={(e) => void handleImportFile(e)}
        className="hidden"
      />

      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-[#E8DFD3]/90 bg-[#FAF6F0]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0533C] text-white shadow-md shadow-[#E0533C]/25">
              <Hand className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black tracking-tight text-[#1C1917]">
                  手把手卡片
                </span>
                <span className="rounded-md bg-[#1C1917] px-1.5 py-0.5 text-[11px] font-extrabold text-[#FAF6F0]">
                  TapGuide
                </span>
              </div>
              <p className="hidden text-xs font-medium text-[#78716C] sm:block">
                30 秒给爸妈做离线交互式手机教程
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DFD5C5] bg-white px-3.5 text-sm font-bold text-[#44403C] transition hover:bg-[#F5EFE6]"
            >
              <FolderUp className="h-4 w-4" />
              <span className="hidden sm:inline">导入教程包</span>
            </button>
            <button
              type="button"
              onClick={() => onStartCreate(null)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#E0533C] px-4 text-sm font-extrabold text-white shadow-md shadow-[#E0533C]/20 transition hover:bg-[#C8422C]"
            >
              <Plus className="h-4 w-4" />
              我也来做一个
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6">
        {importNotice && (
          <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
            {importNotice}
          </div>
        )}

        {/* HERO SECTION */}
        <section className="relative overflow-hidden rounded-[32px] border border-[#E8DFD3] bg-gradient-to-br from-white via-[#FFFBF5] to-[#FFF2EB] p-6 shadow-sm sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Left Copy & Instant Judge CTAs */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#F3D5CC] bg-[#FFF1EE] px-3.5 py-1.5 text-xs font-extrabold text-[#C8422C]">
                <HeartHandshake className="h-4 w-4" />
                Hack4Good 技术向善 · 弥合父母数字鸿沟
              </div>

              <h1 className="mt-4 text-3xl font-black leading-[1.22] tracking-tight text-[#1C1917] sm:text-[42px]">
                30 秒，给爸妈做一份
                <span className="block text-[#E0533C]">
                  能「亲手点着练」的教程
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#57534E] sm:text-lg">
                微信发一堆红圈截图全看乱，打语音教 20 分钟双方都着急？
                上传截图画个呼吸灯红圈、录句家乡话——爸妈<strong>一屏只练一步，点中红圈才过关</strong>，
                练两遍就学会，还不怕在真手机上点错扣费。
              </p>

              {/* Judge 1-click Demo CTA + Create CTA */}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  data-testid="hero-demo-btn"
                  onClick={() => onStartPractice(featuredTemplate, false)}
                  className="inline-flex min-h-[60px] items-center justify-center gap-2.5 rounded-2xl bg-[#E0533C] px-6 py-3.5 text-lg font-black text-white shadow-xl shadow-[#E0533C]/25 transition hover:bg-[#C8422C] active:scale-[0.98]"
                >
                  <Play className="h-5 w-5 fill-current" />
                  看示例：教妈妈关掉自动续费
                </button>

                <button
                  type="button"
                  data-testid="hero-create-btn"
                  onClick={() => onStartCreate(null)}
                  className="inline-flex min-h-[60px] items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-white px-6 py-3.5 text-lg font-extrabold text-[#1C1917] transition hover:bg-[#1C1917] hover:text-white active:scale-[0.98]"
                >
                  <Plus className="h-5 w-5" />
                  我也来做一个
                </button>
              </div>

              {/* Trust Badges */}
              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-bold text-[#78716C]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  模拟演练不扣费
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mic className="h-4 w-4 text-[#E0533C]" />
                  子女方言原声 + 慢速朗读
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileCode2 className="h-4 w-4 text-amber-600" />
                  离线单文件 HTML + 可打印 A4 折页
                </span>
              </div>
            </div>

            {/* Right Interactive Live Phone Preview Card */}
            <div className="flex justify-center lg:col-span-5">
              <button
                type="button"
                onClick={() => onStartPractice(featuredTemplate, false)}
                aria-label="点击体验教妈妈关掉自动续费演练"
                className="group relative w-[264px] rounded-[34px] border-[7px] border-[#1C1917] bg-[#1C1917] p-1.5 text-left shadow-2xl transition hover:-translate-y-1"
              >
                <div className="relative overflow-hidden rounded-[26px] bg-white">
                  <img
                    src={featuredTemplate.steps[0].imageDataUrl}
                    alt="关掉自动续费演练预览"
                    className="h-[370px] w-full object-cover object-bottom"
                  />
                  {/* Live Breathing Red Ring Preview on "我" */}
                  <div
                    style={{ left: '87%', top: '92%' }}
                    className="tg-ring-breathe pointer-events-none absolute h-14 w-14 rounded-full border-4 border-[#EF4444] bg-[#EF4444]/20"
                  />
                  {/* Floating Speech Bubble */}
                  <div className="absolute right-2.5 bottom-16 left-2.5 rounded-2xl border border-[#E8DFD3] bg-white/95 p-3 shadow-lg backdrop-blur-xs">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-sm">
                        🔊
                      </span>
                      <div className="text-sm font-black text-[#1C1917]">
                        第 1 步：点右下角的「我」
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-center gap-1.5 pb-1 text-xs font-extrabold text-[#FDE68A]">
                  <Sparkles className="h-3.5 w-3.5" />
                  点击手机画面立即试玩
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* 4 BUILT-IN HIGH-FREQUENCY TEMPLATES */}
        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-black text-[#1C1917]">
                4 套高频内置演练模板 · 打开即练
              </h2>
              <p className="mt-1 text-sm text-[#78716C]">
                精选爸妈最常问、最容易点错的 4 个真实场景，无需上传即可秒体验完整演练、离线 HTML 与 A4 折页
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {BUILTIN_TEMPLATES.map((tpl) => (
              <article
                key={tpl.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-[#E8DFD3] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
              >
                {/* Preview Thumbnail */}
                <div
                  onClick={() => onStartPractice(tpl, false)}
                  className="relative h-48 cursor-pointer overflow-hidden bg-[#1C1917]"
                >
                  <img
                    src={tpl.steps[0].imageDataUrl}
                    alt={tpl.title}
                    className="h-full w-full object-contain opacity-95 transition duration-300 hover:scale-[1.03]"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#C8422C] shadow-xs">
                    {tpl.category}
                  </span>
                  <span className="absolute right-3 bottom-3 rounded-full bg-black/75 px-2.5 py-1 text-xs font-bold text-white">
                    共 {tpl.steps.length} 步
                  </span>
                </div>

                {/* Card Content */}
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-lg font-black text-[#1C1917]">{tpl.title}</h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#57534E]">
                    {tpl.subtitle}
                  </p>

                  {/* Primary Action */}
                  <button
                    type="button"
                    onClick={() => onStartPractice(tpl, false)}
                    className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[#E0533C] text-sm font-extrabold text-white transition hover:bg-[#C8422C]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    长辈演练
                  </button>

                  {/* Secondary Quick Actions */}
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onStartPractice(tpl, true)}
                      title="先看一遍自动演示"
                      className="flex flex-col items-center justify-center rounded-xl bg-[#FAF6F0] py-2 text-[11px] font-bold text-[#44403C] transition hover:bg-[#F3ECE2]"
                    >
                      <Eye className="mb-0.5 h-3.5 w-3.5 text-[#E0533C]" />
                      演示
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartCreate(tpl)}
                      title="套用模板改红圈或录方言"
                      className="flex flex-col items-center justify-center rounded-xl bg-[#FAF6F0] py-2 text-[11px] font-bold text-[#44403C] transition hover:bg-[#F3ECE2]"
                    >
                      <Edit3 className="mb-0.5 h-3.5 w-3.5 text-[#44403C]" />
                      改一改
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDownloadHtml(tpl)}
                      title="下载单文件离线HTML"
                      className="flex flex-col items-center justify-center rounded-xl bg-[#FAF6F0] py-2 text-[11px] font-bold text-[#44403C] transition hover:bg-[#F3ECE2]"
                    >
                      <Download className="mb-0.5 h-3.5 w-3.5 text-[#0F766E]" />
                      离线页
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPrint(tpl)}
                      title="打开可打印A4折页"
                      className="flex flex-col items-center justify-center rounded-xl bg-[#FAF6F0] py-2 text-[11px] font-bold text-[#44403C] transition hover:bg-[#F3ECE2]"
                    >
                      <Printer className="mb-0.5 h-3.5 w-3.5 text-[#B45309]" />
                      A4折页
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* MY CUSTOM SAVED TUTORIALS (IndexedDB) */}
        <section className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-black text-[#1C1917]">
                我的自制教程库（本机离线保存）
              </h2>
              <p className="mt-1 text-sm text-[#78716C]">
                为您父母定制的专属教程存在本机浏览器中，断网也能随时打开练习
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartCreate(null)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1C1917] px-4 text-sm font-extrabold text-white transition hover:bg-[#332E2A]"
            >
              <Plus className="h-4 w-4" />
              新建一套教程
            </button>
          </div>

          {savedTutorials.length === 0 ? (
            <div className="mt-4 rounded-3xl border border-dashed border-[#D6C8B8] bg-white/80 p-7">
              <div className="grid gap-4 text-center sm:grid-cols-3">
                <div className="rounded-2xl bg-[#FAF6F0] p-4">
                  <div className="text-2xl font-black text-[#E0533C]">① 传截图</div>
                  <p className="mt-1 text-xs font-medium text-[#57534E]">
                    上传几张手机操作截图，可用马赛克笔一键遮住手机号余额
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF6F0] p-4">
                  <div className="text-2xl font-black text-[#E0533C]">② 画红圈录方言</div>
                  <p className="mt-1 text-xs font-medium text-[#57534E]">
                    点一下放呼吸红圈，写一句大白话，还能录一句家乡话语音
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF6F0] p-4">
                  <div className="text-2xl font-black text-[#E0533C]">③ 三端交付</div>
                  <p className="mt-1 text-xs font-medium text-[#57534E]">
                    一键生成全屏演练页、单文件离线 HTML 或可打印 A4 折页
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {savedTutorials.map((tut) => {
                const voiceCount = tut.steps.filter((s) => Boolean(s.audioDataUrl)).length;
                return (
                  <article
                    key={tut.id}
                    className="flex flex-col justify-between rounded-3xl border border-[#E8DFD3] bg-white p-5 shadow-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-black text-[#1C1917]">
                          {tut.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onDeleteSaved(tut.id)}
                          aria-label="删除教程"
                          className="rounded-lg p-1.5 text-[#A8A29E] hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#78716C]">
                        共 {tut.steps.length} 步
                        {voiceCount > 0 ? ` · 含 ${voiceCount} 段子女原声` : ' · 语音朗读'}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onStartPractice(tut, false)}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#E0533C] px-3 text-sm font-extrabold text-white hover:bg-[#C8422C]"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        演练
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartCreate(tut)}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#E2D8C8] px-3 text-xs font-extrabold text-[#44403C] hover:bg-[#FAF6F0]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenShare(tut)}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#E2D8C8] px-3 text-xs font-extrabold text-[#44403C] hover:bg-[#FAF6F0]"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        交付
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPrint(tut)}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#E2D8C8] px-3 text-xs font-extrabold text-[#44403C] hover:bg-[#FAF6F0]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        A4
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* WHY IT WORKS FOR PARENTS */}
        <section className="mt-14 rounded-3xl border border-[#E8DFD3] bg-white p-6 sm:p-8">
          <h2 className="text-xl font-black text-[#1C1917]">
            为什么「亲手点着练」比发一长串图文管用 10 倍？
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-[#FAF6F0] p-4">
              <div className="text-base font-black text-[#1C1917]">🎯 一屏只教一步</div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
                彻底告别微信 9 张图来回滑看晕，全屏超大字 ≥28px，老花眼也一眼看清。
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF6F0] p-4">
              <div className="text-base font-black text-[#1C1917]">👆 连错 3 次指路</div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
                红圈外扩 20% 容错不怕手抖；点错了语音重读、连错 3 次小手指直接指路，绝不卡关。
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF6F0] p-4">
              <div className="text-base font-black text-[#1C1917]">🔊 方言原声陪伴</div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
                优先播子女亲录家乡话，无录音自动降级为慢速中文朗读，解锁微信/iOS 播放限制。
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF6F0] p-4">
              <div className="text-base font-black text-[#1C1917]">📄 离线页 + A4折页</div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
                不仅能在线练，还能导出零依赖单文件离线 HTML，或打印成 A4 便携折页夹在手机壳里。
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E8DFD3] bg-white/70 py-6 text-center text-xs font-medium text-[#78716C]">
        手把手卡片 TapGuide · 2026 Qoder 高校创造力大赛 Hack4Good 作品 · 所有示意图均为原创绘制
      </footer>
    </div>
  );
}
