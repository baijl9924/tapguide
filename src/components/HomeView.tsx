import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FolderUp,
  Lock,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  Trash2,
  Volume2,
} from 'lucide-react';
import { generateOfflineHtml } from '../core/offlineHtml';
import { deserializeTutorial } from '../core/serialization';
import type { Tutorial } from '../core/types';
import {
  BUILTIN_TEMPLATES,
  TEMPLATE_CATEGORIES,
  TEMPLATE_GROUP_OF,
  type TemplateCategoryId,
} from '../data/templates';
import {
  playSuccessChime,
  playVictoryFanfare,
  unlockAudioOnGesture,
} from '../services/audio';
import type { CloudShareRecord } from '../services/cloudShare';
import { hydrateTutorialMedia } from '../services/media';
import { triggerFileDownload } from '../services/storage';
import {
  BrandMark,
  HandDrawnCurvedArrow,
  HandDrawnWordLoop,
} from './HandDrawnMark';

interface HomeViewProps {
  savedTutorials: Tutorial[];
  cloudRecords?: Record<string, CloudShareRecord>;
  onStartPractice: (tutorial: Tutorial, demo?: boolean) => void;
  onStartCreate: (fromTutorial?: Tutorial | null) => void;
  onOpenPrint: (tutorial: Tutorial) => void;
  onOpenShare: (tutorial: Tutorial) => void;
  onDeleteSaved: (id: string) => void;
  onImportTutorial: (tutorial: Tutorial) => Promise<void>;
}

const PARENT_QUOTES: Record<string, string> = {
  'tpl-wechat-autopay': '“又扣我 25 块，你发的红圈截图我划两下就乱了”',
  'tpl-send-location': '“我在菜市场南门呢，手机上咋把位置发给你？”',
  'tpl-hospital-booking': '“去医院排俩小时队，提前在手机上咋挂内科号？”',
  'tpl-big-font': '“戴老花镜都看不清微信字，咋把手机字调大？”',
  'tpl-video-call': '“想看看你，每次都得等你打过来，我咋打给你？”',
  'tpl-send-photo': '“公园荷花拍了一大堆，咋一张张发给你看？”',
  'tpl-pay-code': '“菜市场都让扫码，人家问我付款码在哪儿”',
  'tpl-block-scam-call': '“又有人打电话说我银行卡出问题了，咋不让他再打？”',
  'tpl-report-scam-sms': '“短信说快递丢了赔我 268，让点链接，能点不？”',
  'tpl-home-wifi': '“在家刷视频老提示流量不够，家里那个网咋连？”',
};

const SHORT_TABS: Record<string, string> = {
  'tpl-wechat-autopay': '关自动续费',
  'tpl-send-location': '发定位',
  'tpl-hospital-booking': '医院挂号',
  'tpl-big-font': '调大字体',
  'tpl-video-call': '视频通话',
  'tpl-block-scam-call': '拉黑诈骗电话',
};

/** Hero phone shows a few representative flows; the full library lives further down. */
const HERO_TEMPLATE_IDS = [
  'tpl-wechat-autopay',
  'tpl-block-scam-call',
  'tpl-video-call',
  'tpl-hospital-booking',
];
const HERO_TEMPLATES = HERO_TEMPLATE_IDS.map(
  (id) => BUILTIN_TEMPLATES.find((t) => t.id === id)!,
).filter(Boolean);
const TOTAL_BUILTIN_STEPS = BUILTIN_TEMPLATES.reduce((n, t) => n + t.steps.length, 0);

type LibraryFilter = 'all' | TemplateCategoryId;

type ShowcaseMode = 'guided' | 'blind' | 'rescue';

export function HomeView({
  savedTutorials,
  cloudRecords,
  onStartPractice,
  onStartCreate,
  onOpenPrint,
  onOpenShare,
  onDeleteSaved,
  onImportTutorial,
}: HomeViewProps) {
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [importNotice, setImportNotice] = useState<string>('');

  // Hero Live Multi-Scenario Playable Smartphone
  const [heroTplIdx, setHeroTplIdx] = useState(0);
  const [heroStepIdx, setHeroStepIdx] = useState(0);
  const [heroJustHit, setHeroJustHit] = useState(false);
  const [heroDone, setHeroDone] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('all');
  const libraryTemplates =
    libraryFilter === 'all'
      ? BUILTIN_TEMPLATES
      : BUILTIN_TEMPLATES.filter((t) => TEMPLATE_GROUP_OF[t.id] === libraryFilter);

  // Section 2 Deep Pine Interactive 3-State Elder UX Showcase (tasteskill pinned-chapters + cursor-spotlight)
  const [showcaseMode, setShowcaseMode] = useState<ShowcaseMode>('guided');
  const [spotlightPos, setSpotlightPos] = useState<{ x: number; y: number }>({ x: 65, y: 45 });
  const pinnedSectionRef = useRef<HTMLElement | null>(null);
  const manualOverrideRef = useRef<number>(0);

  useEffect(() => {
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const onScroll = () => {
      if (mqReduce.matches || !mqDesktop.matches) return;
      // Respect recent manual chapter click for 1.8s
      if (Date.now() - manualOverrideRef.current < 1800) return;
      const sec = pinnedSectionRef.current;
      if (!sec) return;
      const rect = sec.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      if (scrollable <= 40) return;
      const progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      const nextMode: ShowcaseMode =
        progress < 0.36 ? 'guided' : progress < 0.72 ? 'blind' : 'rescue';
      setShowcaseMode((prev) => (prev === nextMode ? prev : nextMode));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSelectShowcaseMode = (mode: ShowcaseMode) => {
    manualOverrideRef.current = Date.now();
    setShowcaseMode(mode);
  };

  const handleShowcasePointerMove = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return;
    setSpotlightPos({
      x: Math.round(((e.clientX - box.left) / box.width) * 100),
      y: Math.round(((e.clientY - box.top) / box.height) * 100),
    });
  };

  const activeHeroTpl = HERO_TEMPLATES[heroTplIdx];
  const heroStep = activeHeroTpl.steps[heroStepIdx];
  const showcaseStep = BUILTIN_TEMPLATES[0].steps[1]; // Step 2 "服务" wide row

  const selectHeroTemplate = (idx: number) => {
    setHeroTplIdx(idx);
    setHeroStepIdx(0);
    setHeroJustHit(false);
    setHeroDone(false);
  };

  const handleHeroTargetTap = () => {
    if (heroJustHit || heroDone) return;
    unlockAudioOnGesture();
    setHeroJustHit(true);
    if (heroStepIdx + 1 >= activeHeroTpl.steps.length) {
      playVictoryFanfare();
    } else {
      playSuccessChime();
    }
    setTimeout(() => {
      setHeroJustHit(false);
      if (heroStepIdx + 1 >= activeHeroTpl.steps.length) {
        setHeroDone(true);
      } else {
        setHeroStepIdx((i) => i + 1);
      }
    }, 480);
  };

  const handleQuickDownloadHtml = async (tutorial: Tutorial) => {
    const hydrated = await hydrateTutorialMedia(tutorial);
    const html = generateOfflineHtml(hydrated);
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
      setImportNotice(`已导入「${res.tutorial.title}」，在下方本机教程库中即可练习。`);
      setTimeout(() => setImportNotice(''), 4000);
    } catch {
      setImportNotice('读取失败，请选择有效的 .tapguide.json 文件');
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#111827]">
      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        onChange={(e) => void handleImportFile(e)}
        className="hidden"
      />

      {/* Minimal Architectural Header (single-line crisp on 390px mobile too) */}
      <header className="sticky top-0 z-30 border-b border-[#F0F1F3] bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-8 sm:py-3.5">
          <div className="flex shrink-0 items-center gap-2.5">
            <BrandMark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
            <div className="flex items-baseline gap-2">
              <span className="whitespace-nowrap text-[17px] font-black tracking-tight text-[#111827] sm:text-[19px]">
                手把手卡片
              </span>
              <span className="hidden text-xs font-semibold tracking-wide text-[#6B7280] sm:inline">
                TapGuide
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              aria-label="导入教程"
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-sm font-semibold text-[#374151] transition hover:bg-[#F3F4F6] hover:text-[#111827] sm:min-h-[42px] sm:px-3.5"
            >
              <FolderUp className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">导入教程</span>
            </button>
            <button
              type="button"
              onClick={() => onStartCreate(null)}
              className="tg-btn inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#111827] px-3 text-xs font-bold text-white hover:bg-[#1F2937] sm:min-h-[42px] sm:px-4 sm:text-sm"
            >
              <Plus className="h-4 w-4 shrink-0" />
              做一张教程
            </button>
          </div>
        </div>
      </header>

      <main>
        {importNotice && (
          <div className="mx-auto max-w-6xl px-5 pt-4 sm:px-8">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
              {importNotice}
            </div>
          </div>
        )}

        {/* =================================================================
            SCREEN 1: FULL-BLEED CERAMIC HERO + LIVE 4-SCENARIO PHONE (One section per screen)
           ================================================================= */}
        <section className="mx-auto flex min-h-[calc(100svh-68px)] max-w-6xl items-center px-5 py-10 sm:px-8 sm:py-12">
          <div className="grid w-full items-center gap-12 lg:grid-cols-12">
            {/* Left Editorial Typography & Real Mom Voice Bubble */}
            <div className="lg:col-span-6">
              <h1 className="tg-hero-rise text-[36px] font-black leading-[1.18] tracking-[-0.03em] text-[#111827] sm:text-[50px]">
                教长辈用手机，
                <span className="mt-2 block">
                  发红圈图不如亲手
                  <HandDrawnWordLoop>点着练</HandDrawnWordLoop>
                </span>
              </h1>

              {/* Authentic Relatable WeChat Mom Quote (Human Voice, Real Mom Portrait) */}
              <div className="tg-hero-rise-2 mt-7 flex items-start gap-3 rounded-2xl bg-[#F5F6F8] p-4">
                <img
                  src="./screens/avatar-mom-thumb.jpg"
                  alt="妈妈头像"
                  className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-black/5"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#6B7280]">
                    <span>妈妈发来一段 18 秒语音</span>
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#E7F8EE] px-1.5 py-0.5 text-[11px] text-[#059669]">
                      <Volume2 className="h-3 w-3" /> 18&quot;
                    </span>
                  </div>
                  <p className="mt-1 text-[15px] font-semibold leading-relaxed text-[#1F2937]">
                    “闺女，那个视频又扣我 25 块，你刚才发的 6 张红圈截图我划着划着就看乱了……”
                  </p>
                </div>
              </div>

              <p className="tg-hero-rise-2 mt-5 max-w-lg text-[16px] leading-[1.7] text-[#4B5563]">
                上传几张手机截图，点一下画红框、录一句家乡话，30 秒生成模拟演练卡。
                长辈一屏只练一步，必须伸手点中才能过关，第 2 遍关掉红框自己试，在真手机上再也不怕点错扣费。
              </p>

              {/* Two Clean Actions Only (No Badge Clutter) */}
              <div className="tg-hero-rise-3 mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  data-testid="hero-demo-btn"
                  onClick={() => onStartPractice(activeHeroTpl, false)}
                  className="tg-btn inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#111827] px-6 text-[16px] font-bold text-white shadow-sm hover:bg-[#1F2937]"
                >
                  <Play className="h-4 w-4 fill-current text-[#07C160]" />
                  看示例：{activeHeroTpl.title}
                </button>

                <button
                  type="button"
                  data-testid="hero-create-btn"
                  onClick={() => onStartCreate(null)}
                  className="tg-btn inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-[#D1D5DB] bg-white px-6 text-[16px] font-bold text-[#111827] hover:border-[#111827] hover:bg-[#F9FAFB]"
                >
                  <Plus className="h-4 w-4" />
                  我也来做一个
                </button>
              </div>
            </div>

            {/* Right Hardware-Grade Live Playable Smartphone + 4-Scenario Switcher */}
            <div className="tg-device-settle flex flex-col items-center lg:col-span-6">
              {/* Scenario Switcher Pill Bar directly above phone */}
              <div className="mb-4 flex flex-wrap justify-center gap-1.5 rounded-xl bg-[#F3F4F6] p-1">
                {HERO_TEMPLATES.map((tpl, idx) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => selectHeroTemplate(idx)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      idx === heroTplIdx
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    {SHORT_TABS[tpl.id] ?? tpl.title}
                  </button>
                ))}
                <a
                  href="#library"
                  className="rounded-lg px-3 py-1.5 text-xs font-bold text-[#07C160] transition hover:text-[#059669]"
                >
                  全部 {BUILTIN_TEMPLATES.length} 个 ↓
                </a>
              </div>

              <div className="relative flex items-center justify-center">
                {/* Hand-drawn Pointer Callout on Desktop */}
                {!heroDone && heroStepIdx === 0 && (
                  <div className="pointer-events-none absolute -left-28 top-1/2 hidden -translate-y-1/2 flex-col items-end xl:flex">
                    <span className="text-sm font-extrabold text-[#E5252A]">
                      试试直接点红框
                    </span>
                    <HandDrawnCurvedArrow className="mt-1 h-10 w-16" />
                  </div>
                )}

                {/* Sleek Realistic Phone Bezel (Exact 390:844 Retina Aspect) */}
                <div className="relative w-[258px] rounded-[42px] border-[8px] border-[#111827] bg-[#111827] p-1.5 shadow-[0_32px_70px_-15px_rgba(17,24,39,0.28)]">
                  <div className="relative aspect-[390/844] w-full overflow-hidden rounded-[30px] bg-white">
                    {heroDone ? (
                      <div className="flex h-full flex-col items-center justify-center bg-white p-6 text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E7F8EE] text-[#07C160]">
                          <CheckCircle2 className="h-10 w-10" />
                        </div>
                        <h3 className="mt-4 text-xl font-black text-[#111827]">
                          {activeHeroTpl.steps.length} 步全点对啦
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">
                          长辈就是这样零压力练会的，下一步可关掉红框盲练巩固。
                        </p>
                        <button
                          type="button"
                          onClick={() => onStartPractice(activeHeroTpl, false)}
                          className="mt-5 w-full rounded-xl bg-[#07C160] py-2.5 text-sm font-extrabold text-white transition hover:bg-[#059669]"
                        >
                          全屏带声音演练
                        </button>
                        <button
                          type="button"
                          onClick={() => selectHeroTemplate(heroTplIdx)}
                          className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#6B7280] hover:text-[#111827]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          再试一遍
                        </button>
                      </div>
                    ) : (
                      <>
                        <img
                          key={heroStep.id}
                          src={heroStep.imageDataUrl}
                          alt={heroStep.text}
                          className="tg-step-enter h-full w-full object-fill"
                        />

                        {/* SVG Cutout Spotlight (Exact 390x844 coordinate space) */}
                        <svg
                          className="pointer-events-none absolute inset-0 h-full w-full"
                          viewBox="0 0 390 844"
                          preserveAspectRatio="none"
                        >
                          <defs>
                            <mask id="hero-phone-spot">
                              <rect width="390" height="844" fill="white" />
                              {heroStep.target.shape === 'rect' ? (
                                <rect
                                  x={
                                    heroStep.target.x * 390 -
                                    ((heroStep.target.w ?? 0.4) * 390) / 2 -
                                    3
                                  }
                                  y={
                                    heroStep.target.y * 844 -
                                    ((heroStep.target.h ?? 0.1) * 844) / 2 -
                                    3
                                  }
                                  width={(heroStep.target.w ?? 0.4) * 390 + 6}
                                  height={(heroStep.target.h ?? 0.1) * 844 + 6}
                                  rx="16"
                                  fill="black"
                                />
                              ) : (
                                <circle
                                  cx={heroStep.target.x * 390}
                                  cy={heroStep.target.y * 844}
                                  r={Math.max(28, heroStep.target.r * 390) + 3}
                                  fill="black"
                                />
                              )}
                            </mask>
                          </defs>
                          <rect
                            width="390"
                            height="844"
                            fill="rgba(13,22,18,0.34)"
                            mask="url(#hero-phone-spot)"
                          />
                        </svg>

                        {/* Clickable Hollow Marker-Red Target */}
                        <button
                          type="button"
                          onClick={handleHeroTargetTap}
                          aria-label={`首页微体验：${heroStep.text}`}
                          style={{
                            left: `${heroStep.target.x * 100}%`,
                            top: `${heroStep.target.y * 100}%`,
                            width:
                              heroStep.target.shape === 'rect'
                                ? `${(heroStep.target.w ?? 0.4) * 100}%`
                                : `${Math.max(18, heroStep.target.r * 200)}%`,
                            height:
                              heroStep.target.shape === 'rect'
                                ? `${(heroStep.target.h ?? 0.1) * 100}%`
                                : `${Math.max(8.5, heroStep.target.r * 200 * (390 / 844))}%`,
                            borderRadius:
                              heroStep.target.shape === 'rect' ? '12px' : '9999px',
                          }}
                          className={`tg-ring-base absolute z-20 cursor-pointer border-[3px] transition ${
                            heroJustHit
                              ? 'border-[#07C160] bg-[#07C160]/18 ring-2 ring-white'
                              : 'tg-ring-breathe border-[#E5252A] bg-transparent'
                          }`}
                        >
                          {heroJustHit && (
                            <span className="absolute -top-2.5 -right-2.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#07C160] text-white">
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            </span>
                          )}
                        </button>

                        {/* Clean Whitespace Step Floating Bar */}
                        <div
                          className={`pointer-events-none absolute right-2.5 left-2.5 z-10 rounded-xl border border-[#E5E7EB] bg-white/96 px-3 py-2 shadow-md ${
                            heroStep.target.y > 0.72 ? 'bottom-[18%]' : 'bottom-3'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold text-[#6B7280]">
                            <span>
                              第 {heroStepIdx + 1} / {activeHeroTpl.steps.length} 步
                            </span>
                            <span className="text-[#E5252A]">点红框试一试</span>
                          </div>
                          <div className="mt-0.5 text-[13px] font-black text-[#111827]">
                            {heroStep.text}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Subtle Hardware Chin */}
                  <div className="mt-2 flex items-center justify-between px-2.5 pb-0.5 text-[11px] font-semibold text-[#9CA3AF]">
                    <span>{activeHeroTpl.title}</span>
                    <button
                      type="button"
                      onClick={() => onStartPractice(activeHeroTpl, false)}
                      className="font-bold text-[#07C160] hover:underline"
                    >
                      全屏演练
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            SCREEN 2: DEEP PINE PINNED-CHAPTERS MOMENT + CURSOR SPOTLIGHT (tasteskill 2.5)
           ================================================================= */}
        <section
          ref={pinnedSectionRef}
          onPointerMove={handleShowcasePointerMove}
          style={{
            backgroundImage: `radial-gradient(620px circle at ${spotlightPos.x}% ${spotlightPos.y}%, rgba(7, 193, 96, 0.14), transparent 62%)`,
          }}
          className="relative bg-[#0D1A14] text-white lg:min-h-[185svh]"
        >
          <div className="mx-auto flex max-w-6xl items-center px-5 py-16 sm:px-8 lg:sticky lg:top-[68px] lg:min-h-[calc(100svh-68px)] lg:py-12">
            <div className="grid w-full items-center gap-12 lg:grid-cols-12">
              {/* Left Interactive State Selector */}
              <div className="lg:col-span-6">
                <h2 className="text-3xl font-black leading-[1.2] tracking-[-0.02em] sm:text-4xl">
                  为什么长辈练两遍就记住，
                  <span className="mt-1 block text-[#6EE7B7]">
                    而且绝不会被卡死？
                  </span>
                </h2>
                <p className="mt-4 text-[15px] leading-relaxed text-[#9CA3AF]">
                  向下滚动或点击下方三种真实演练状态，直接查看右侧长辈端画面变化。没有复杂设置，每一步都围绕老年人手抖、怕点错和记不住而设计。
                </p>

                <div className="mt-7 space-y-3">
                  <button
                    type="button"
                    onClick={() => handleSelectShowcaseMode('guided')}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      showcaseMode === 'guided'
                        ? 'border-[#07C160] bg-white/10'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-extrabold text-white">
                        第 1 遍：聚光红框带练
                      </span>
                      <span className="rounded-md bg-[#E5252A]/20 px-2 py-0.5 text-xs font-bold text-[#FCA5A5]">
                        零遮挡
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#D1D5DB]">
                      无关区域柔和压暗，目标按钮 100% 明亮无遮挡；红框自动外扩 20% 容错，手微微发抖也能准确点中。
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectShowcaseMode('blind')}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      showcaseMode === 'blind'
                        ? 'border-[#07C160] bg-white/10'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-extrabold text-white">
                        第 2 遍：关掉红框盲练考核
                      </span>
                      <span className="rounded-md bg-[#07C160]/20 px-2 py-0.5 text-xs font-bold text-[#6EE7B7]">
                        真学会
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#D1D5DB]">
                      带练完趁热打铁隐藏红框，让长辈靠自己记忆找到按钮；如果连点错 2 次，红框温柔重新亮起绝不挫败。
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectShowcaseMode('rescue')}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      showcaseMode === 'rescue'
                        ? 'border-[#07C160] bg-white/10'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-extrabold text-white">
                        连错 3 次：语音重播 + 箭头指路
                      </span>
                      <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-xs font-bold text-amber-300">
                        防卡关
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#D1D5DB]">
                      点错时立即重播子女方言原声（或慢速普通话），第 3 次误触弹出跳动「点这里」红标直指按钮。
                    </p>
                  </button>
                </div>
              </div>

              {/* Right Live Visual Morphing Phone Showcase */}
              <div className="flex justify-center lg:col-span-6">
                <div className="w-[266px] rounded-[42px] border-[7px] border-[#26352E] bg-[#16231D] p-2 shadow-2xl">
                  <div className="relative aspect-[390/844] w-full overflow-hidden rounded-[28px] bg-white">
                    <img
                      src={showcaseStep.imageDataUrl}
                      alt="长辈演练状态演示"
                      className="h-full w-full object-fill"
                    />

                    {/* Dynamic SVG Spotlight aligned directly to showcaseStep.target */}
                    {showcaseMode !== 'blind' && (
                      <svg
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        viewBox="0 0 390 844"
                        preserveAspectRatio="none"
                      >
                        <defs>
                          <mask id="showcase-spot">
                            <rect width="390" height="844" fill="white" />
                            <rect
                              x={
                                showcaseStep.target.x * 390 -
                                ((showcaseStep.target.w ?? 0.94) * 390) / 2 -
                                3
                              }
                              y={
                                showcaseStep.target.y * 844 -
                                ((showcaseStep.target.h ?? 0.083) * 844) / 2 -
                                3
                              }
                              width={(showcaseStep.target.w ?? 0.94) * 390 + 6}
                              height={(showcaseStep.target.h ?? 0.083) * 844 + 6}
                              rx="16"
                              fill="black"
                            />
                          </mask>
                        </defs>
                        <rect
                          width="390"
                          height="844"
                          fill="rgba(13,22,18,0.44)"
                          mask="url(#showcase-spot)"
                        />
                      </svg>
                    )}

                    {/* Target Red Box in guided & rescue */}
                    {showcaseMode !== 'blind' && (
                      <div
                        style={{
                          left: `${showcaseStep.target.x * 100}%`,
                          top: `${showcaseStep.target.y * 100}%`,
                          width: `${(showcaseStep.target.w ?? 0.94) * 100}%`,
                          height: `${(showcaseStep.target.h ?? 0.083) * 100}%`,
                        }}
                        className="tg-ring-base tg-ring-breathe pointer-events-none absolute z-10 rounded-xl border-[3.5px] border-[#E5252A]"
                      />
                    )}

                    {/* Blind mode subtle status header */}
                    {showcaseMode === 'blind' && (
                      <div className="absolute top-12 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#111827]/90 px-3.5 py-1 text-xs font-extrabold text-[#6EE7B7] shadow">
                        盲练考核中 · 靠记忆找「服务」
                      </div>
                    )}

                    {/* Rescue mode animated arrow + toast */}
                    {showcaseMode === 'rescue' && (
                      <>
                        <div className="absolute top-11 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/70 bg-[#EA580C] px-3.5 py-1 text-xs font-extrabold text-white shadow">
                          看箭头这里，点红框！
                        </div>
                        <div
                          style={{
                            left: `${showcaseStep.target.x * 100}%`,
                            top: `${(showcaseStep.target.y + (showcaseStep.target.h ?? 0.083) / 2 + 0.045) * 100}%`,
                          }}
                          className="tg-finger-up pointer-events-none absolute z-20 rounded-full border-2 border-white bg-[#E5252A] px-3.5 py-1 text-sm font-black text-white shadow-lg"
                        >
                          ↑ 点这里
                        </div>
                      </>
                    )}

                    {/* Bottom Elder 28px+ Bar Simulation */}
                    <div className="absolute right-0 bottom-0 left-0 border-t-2 border-[#E5E7EB] bg-white px-3.5 py-3 text-[#111827]">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#E5252A]">
                          <Volume2 className="h-5 w-5" />
                        </span>
                        <div className="text-[16px] font-black leading-snug">
                          第 2 步：点绿图标「服务」
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            SCREEN 3: ARCHITECTURAL 2x2 SCENARIO INDEX (Zero Generic Card Clutter)
           ================================================================= */}
        <section id="library" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 sm:px-8 sm:py-20">
          <div className="border-b border-[#E5E7EB] pb-6">
            <h2 className="text-3xl font-black tracking-[-0.02em] text-[#111827]">
              {BUILTIN_TEMPLATES.length} 个长辈最常求助的场景，打开即练
            </h2>
            <p className="mt-2 text-[15px] text-[#4B5563]">
              内置 {BUILTIN_TEMPLATES.length} 套完整操作流程（共 {TOTAL_BUILTIN_STEPS} 步模拟手机屏），可直接演练、看小手演示，或一键套用改红框、导出离线页与 A4 折页。没有想教的？自己截图做一个。
            </p>

            {/* Category filter: keeps 10+ tutorials scannable for a hurried child */}
            <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="按场景筛选">
              {[{ id: 'all' as const, label: '全部' }, ...TEMPLATE_CATEGORIES].map((c) => {
                const count =
                  c.id === 'all'
                    ? BUILTIN_TEMPLATES.length
                    : BUILTIN_TEMPLATES.filter((t) => TEMPLATE_GROUP_OF[t.id] === c.id).length;
                const active = libraryFilter === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setLibraryFilter(c.id)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 text-sm font-bold transition ${
                      active
                        ? 'border-[#111827] bg-[#111827] text-white'
                        : 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#111827]'
                    }`}
                  >
                    {c.label}
                    <span className={active ? 'text-white/70' : 'text-[#9CA3AF]'}>{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-x-10 md:grid-cols-2">
            {libraryTemplates.map((tpl) => (
              <article
                key={tpl.id}
                className="flex flex-col gap-6 border-b border-[#E5E7EB] py-8 sm:flex-row sm:items-center"
              >
                {/* Crisp Phone Thumbnail (Exact 390:844 Ratio, Zero Distortion) */}
                <button
                  type="button"
                  onClick={() => onStartPractice(tpl, false)}
                  aria-label={`进入演练：${tpl.title}`}
                  className="group relative mx-auto w-[114px] shrink-0 overflow-hidden rounded-[22px] border-[4px] border-[#111827] bg-white shadow-md transition hover:-translate-y-0.5 hover:shadow-xl sm:mx-0"
                >
                  <img
                    src={tpl.steps[0].imageDataUrl}
                    alt={tpl.title}
                    className="block aspect-[390/844] w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                  />
                </button>

                {/* Editorial Details + Clean Actions */}
                <div className="flex flex-1 flex-col">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#6B7280]">
                    <span className="rounded bg-[#F3F4F6] px-2 py-0.5 text-[#111827]">
                      {tpl.category}
                    </span>
                    <span>共 {tpl.steps.length} 步</span>
                  </div>

                  <h3 className="mt-2.5 text-xl font-black tracking-tight text-[#111827]">
                    {tpl.title}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                    {PARENT_QUOTES[tpl.id] ?? tpl.subtitle}
                  </p>

                  {/* Primary + Quiet Secondary Links */}
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartPractice(tpl, false)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#111827] px-4 text-sm font-bold text-white transition hover:bg-[#07C160]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      长辈演练
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartPractice(tpl, true)}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#E5E7EB] px-3 text-xs font-bold text-[#374151] transition hover:border-[#111827] hover:text-[#111827]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      看演示
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartCreate(tpl)}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#E5E7EB] px-3 text-xs font-bold text-[#374151] transition hover:border-[#111827] hover:text-[#111827]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      改一改
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-bold text-[#6B7280]">
                    <button
                      type="button"
                      onClick={() => void handleQuickDownloadHtml(tpl)}
                      className="inline-flex items-center gap-1 hover:text-[#111827] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      下载离线 HTML
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPrint(tpl)}
                      className="inline-flex items-center gap-1 hover:text-[#111827] hover:underline"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      省墨 A4 折页
                    </button>
                  </div>
                </div>
              </article>
            ))}

            {/* "Add more": any other phone task becomes a tutorial from the child's own screenshots */}
            <article className="flex flex-col justify-center gap-4 border-b border-[#E5E7EB] py-8">
              <div className="rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#F9FAFB] p-6">
                <h3 className="text-xl font-black tracking-tight text-[#111827]">
                  没有你想教的？自己做一个
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                  打车、交电费、看医保余额、抢红包……在自己手机上一步步截图，上传后在每张图上点一下放红圈、录一句话，30 秒就是长辈专属的练习卡。
                </p>
                <button
                  type="button"
                  onClick={() => onStartCreate(null)}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#07C160] px-5 text-sm font-bold text-white transition hover:bg-[#059669]"
                >
                  <Plus className="h-4 w-4" />
                  用我的截图做一张
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* =================================================================
            SCREEN 4: TANGIBLE 3-ARTIFACT DELIVERY + MY LOCAL LIBRARY
           ================================================================= */}
        <section className="border-t border-[#E5E7EB] bg-[#F5F6F8] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl font-black tracking-[-0.02em] text-[#111827]">
                  一次制作，三种形态送到长辈手里
                </h2>
                <p className="mt-2 text-[15px] text-[#4B5563]">
                  无需注册账号：既支持 AES-256 端到端加密生成微信短链（密钥不传服务器），也支持断网离线 HTML 与省墨 A4 折页。
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStartCreate(null)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#111827] px-5 text-sm font-bold text-white transition hover:bg-[#1F2937]"
              >
                <Plus className="h-4 w-4" />
                上传截图开始制作
              </button>
            </div>

            {/* Tangible Artifact Previews */}
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {/* Artifact 1: E2EE Cloud Short Link + Offline HTML */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6">
                <div>
                  <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Lock className="h-5 w-5 text-[#07C160]" />
                      <div>
                        <div className="font-mono text-xs font-extrabold text-[#111827]">
                          ?s=k9m3x8p2#k=…
                        </div>
                        <div className="text-[11px] text-[#6B7280]">
                          AES-256 加密 · 30 天过期可撤回
                        </div>
                      </div>
                    </div>
                    <span className="rounded bg-[#E7F8EE] px-2 py-0.5 text-[11px] font-bold text-[#059669]">
                      零知识
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-black text-[#111827]">
                    端到端加密云端短链 & 离线页
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                    本机加密后上传云端，生成微信可点开的短链与二维码，密钥仅在 # 片段绝不传给服务器；也支持导出单文件离线 HTML。
                  </p>
                </div>
              </div>

              {/* Artifact 2: Printable Ink-Saving A4 Foldable Sheet */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6">
                <div>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-dashed border-[#CBD5E1] bg-white p-2.5">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="flex items-center gap-1.5 rounded-md border border-[#E5E7EB] px-2 py-1.5 text-[11px] font-bold text-[#374151]"
                      >
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#E5252A] text-[10px] font-black text-white">
                          {n}
                        </span>
                        第 {n} 步
                      </div>
                    ))}
                  </div>
                  <h3 className="mt-5 text-lg font-black text-[#111827]">
                    省墨 A4 折页与高清长图
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                    纯白底省墨排版，打印沿虚线对折夹进手机壳或贴在冰箱上；同时支持一键导出 1080px 微信大字长图 PNG。
                  </p>
                </div>
              </div>

              {/* Artifact 3: Local Privacy-First Library */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6">
                <div>
                  <div className="flex items-center justify-between rounded-xl bg-[#0D1A14] px-4 py-3 text-white">
                    <span className="text-xs font-bold text-[#D1D5DB]">
                      隐私保护：本地马赛克 + 密文传输
                    </span>
                    <span className="rounded bg-[#07C160] px-2 py-0.5 text-[11px] font-black text-white">
                      不泄明文
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-black text-[#111827]">
                    本地马赛克 + 方言原声
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                    上传前可在本机涂抹手机号与余额，支持 15 秒家乡话录音与口播提词器，即使云端分享也只存密文。
                  </p>
                </div>
              </div>
            </div>

            {/* Saved Local Tutorials Library */}
            {savedTutorials.length > 0 && (
              <div className="mt-12">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-black text-[#111827]">
                    我保存的本机教程（{savedTutorials.length}）
                  </h3>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {savedTutorials.map((tut) => {
                    const voiceCount = tut.steps.filter((s) => Boolean(s.audioDataUrl)).length;
                    return (
                      <article
                        key={tut.id}
                        className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-base font-black text-[#111827]">
                              {tut.title}
                            </h4>
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `确定删除「${tut.title}」吗？截图和录好的语音都会从本机删掉，无法恢复。`,
                                  )
                                ) {
                                  onDeleteSaved(tut.id);
                                }
                              }}
                              aria-label="删除教程"
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-red-50 hover:text-[#E5252A]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#6B7280]">
                            <span>
                              共 {tut.steps.length} 步
                              {voiceCount > 0 ? `，含 ${voiceCount} 段真人语音` : '，系统慢速朗读'}
                            </span>
                            {cloudRecords?.[tut.id] && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-bold text-[#059669]">
                                <Lock className="h-3 w-3" />
                                云端加密链有效
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => onStartPractice(tut, false)}
                            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-3 text-xs font-bold text-white hover:bg-[#07C160]"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            演练
                          </button>
                          <button
                            type="button"
                            onClick={() => onStartCreate(tut)}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-[#E5E7EB] px-3 text-xs font-bold text-[#374151] hover:border-[#111827]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            编辑
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenShare(tut)}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-[#E5E7EB] px-3 text-xs font-bold text-[#374151] hover:border-[#111827]"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            交付
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenPrint(tut)}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-[#E5E7EB] px-3 text-xs font-bold text-[#374151] hover:border-[#111827]"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            A4
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white py-7">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 text-xs font-medium text-[#6B7280] sm:px-8">
          <div className="flex items-center gap-2">
            <BrandMark className="h-5 w-5" />
            <span className="font-bold text-[#111827]">手把手卡片 TapGuide</span>
          </div>
          <span>2026 Qoder 高校创造力大赛 Hack4Good 作品 · 内置 {BUILTIN_TEMPLATES.length} 套演练流程（共 {TOTAL_BUILTIN_STEPS} 步），界面均为原创模拟，不含真实个人信息</span>
        </div>
      </footer>
    </div>
  );
}
