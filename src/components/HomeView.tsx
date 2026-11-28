import { useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileCode2,
  Flame,
  FolderUp,
  Hand,
  HeartHandshake,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { generateOfflineHtml } from '../core/offlineHtml';
import { deserializeTutorial } from '../core/serialization';
import type { Tutorial } from '../core/types';
import { BUILTIN_TEMPLATES } from '../data/templates';
import {
  playSuccessChime,
  playVictoryFanfare,
  unlockAudioOnGesture,
} from '../services/audio';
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

const CARD_STAGE_BG = [
  'bg-gradient-to-b from-[#FCEFE8] to-[#F7E3D7]',
  'bg-gradient-to-b from-[#E9F6EE] to-[#D8EEDF]',
  'bg-gradient-to-b from-[#E7F4F3] to-[#D4EAE8]',
  'bg-gradient-to-b from-[#FCF3E4] to-[#F5E4C8]',
];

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

  // Live Interactive Mini-Simulator right inside the Hero Phone!
  const featuredTemplate = BUILTIN_TEMPLATES[0];
  const [heroStepIdx, setHeroStepIdx] = useState(0);
  const [heroJustHit, setHeroJustHit] = useState(false);
  const [heroDone, setHeroDone] = useState(false);

  const heroStep = featuredTemplate.steps[heroStepIdx];

  const handleHeroTargetTap = () => {
    if (heroJustHit || heroDone) return;
    unlockAudioOnGesture();
    setHeroJustHit(true);
    if (heroStepIdx + 1 >= featuredTemplate.steps.length) {
      playVictoryFanfare();
    } else {
      playSuccessChime();
    }
    setTimeout(() => {
      setHeroJustHit(false);
      if (heroStepIdx + 1 >= featuredTemplate.steps.length) {
        setHeroDone(true);
      } else {
        setHeroStepIdx((i) => i + 1);
      }
    }, 520);
  };

  const resetHeroMiniSim = () => {
    setHeroStepIdx(0);
    setHeroDone(false);
    setHeroJustHit(false);
  };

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
    <div className="min-h-screen bg-[#FBF8F3] text-[#1E1B18]">
      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        onChange={(e) => void handleImportFile(e)}
        className="hidden"
      />

      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-[#E7DFD4]/90 bg-[#FBF8F3]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D94832] text-white shadow-md shadow-[#D94832]/25">
              <Hand className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black tracking-tight text-[#1E1B18]">
                  手把手卡片
                </span>
                <span className="rounded-md bg-[#1E1B18] px-1.5 py-0.5 text-[11px] font-extrabold text-[#FBF8F3]">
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#D94832] px-4 text-sm font-extrabold text-white shadow-md shadow-[#D94832]/20 transition hover:bg-[#BC3824]"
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

        {/* HERO SECTION with Real Playable Mini-Phone Simulator */}
        <section className="relative overflow-hidden rounded-[36px] border border-[#E7DFD4] bg-gradient-to-br from-white via-[#FFFDF9] to-[#FCF1E9] p-6 shadow-sm sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Left Narrative & Instant Judge CTAs */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#F3D2C8] bg-[#FFF2EE] px-3.5 py-1.5 text-xs font-extrabold text-[#BC3824]">
                <HeartHandshake className="h-4 w-4" />
                Hack4Good 技术向善 · 弥合父母数字鸿沟
              </div>

              <h1 className="mt-4 text-3xl font-black leading-[1.2] tracking-tight text-[#1E1B18] sm:text-[44px]">
                30 秒，给爸妈做一份
                <span className="mt-1 block text-[#D94832]">
                  能「亲手点着练」的教程
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5C564F] sm:text-lg">
                微信发一堆红圈截图全看乱，打语音教 20 分钟双方急得冒火？
                上传截图画个聚光红框、录句家乡话——爸妈<strong>第 1 遍跟着红框点，第 2 遍关红框盲练巩固</strong>，练两遍真记住，还不怕在真手机上点错扣费。
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  data-testid="hero-demo-btn"
                  onClick={() => onStartPractice(featuredTemplate, false)}
                  className="inline-flex min-h-[60px] items-center justify-center gap-2.5 rounded-2xl bg-[#D94832] px-6 py-3.5 text-lg font-black text-white shadow-xl shadow-[#D94832]/25 transition hover:bg-[#BC3824] active:scale-[0.98]"
                >
                  <Play className="h-5 w-5 fill-current" />
                  看示例：教妈妈关掉自动续费
                </button>

                <button
                  type="button"
                  data-testid="hero-create-btn"
                  onClick={() => onStartCreate(null)}
                  className="inline-flex min-h-[60px] items-center justify-center gap-2 rounded-2xl border-2 border-[#1E1B18] bg-white px-6 py-3.5 text-lg font-extrabold text-[#1E1B18] transition hover:bg-[#1E1B18] hover:text-white active:scale-[0.98]"
                >
                  <Plus className="h-5 w-5" />
                  我也来做一个
                </button>
              </div>

              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-bold text-[#78716C]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  聚光灯零遮挡模拟演练
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-amber-600" />
                  红圈带练 + 盲练巩固双闭环
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileCode2 className="h-4 w-4 text-[#D94832]" />
                  单文件离线 HTML + 省墨 A4 折页
                </span>
              </div>
            </div>

            {/* Right Interactive Playable Hero Phone (Judges can literally tap Steps 1->4 right here!) */}
            <div className="flex flex-col items-center lg:col-span-5">
              <div className="relative w-[268px] rounded-[36px] border-[7px] border-[#24201C] bg-[#24201C] p-1.5 shadow-[0_28px_60px_rgba(30,27,24,0.22)]">
                {/* Screen Area (540:960 exact aspect ratio -> 240 x 426) */}
                <div className="relative h-[426px] w-full overflow-hidden rounded-[26px] bg-white">
                  {heroDone ? (
                    <div className="flex h-full flex-col items-center justify-center bg-[#FBF8F3] p-5 text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                        <CheckCircle2 className="h-10 w-10" />
                      </div>
                      <h3 className="mt-3 text-xl font-black text-[#1E1B18]">
                        4 步全点对啦！
                      </h3>
                      <p className="mt-1.5 text-xs font-medium text-[#5C564F]">
                        爸妈就是这样一步步练会的
                      </p>
                      <button
                        type="button"
                        onClick={() => onStartPractice(featuredTemplate, false)}
                        className="mt-4 w-full rounded-xl bg-[#D94832] py-2.5 text-sm font-extrabold text-white"
                      >
                        进入全屏带声音演练
                      </button>
                      <button
                        type="button"
                        onClick={resetHeroMiniSim}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#78716C] hover:text-[#1E1B18]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        再点一遍预览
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

                      {/* Spotlight Cutout in Hero Mini Phone */}
                      <svg
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        viewBox="0 0 240 426"
                        preserveAspectRatio="none"
                      >
                        <defs>
                          <mask id="hero-mini-spot">
                            <rect width="240" height="426" fill="white" />
                            {heroStep.target.shape === 'rect' ? (
                              <rect
                                x={
                                  heroStep.target.x * 240 -
                                  ((heroStep.target.w ?? 0.4) * 240) / 2 -
                                  2
                                }
                                y={
                                  heroStep.target.y * 426 -
                                  ((heroStep.target.h ?? 0.12) * 426) / 2 -
                                  2
                                }
                                width={(heroStep.target.w ?? 0.4) * 240 + 4}
                                height={(heroStep.target.h ?? 0.12) * 426 + 4}
                                rx="10"
                                fill="black"
                              />
                            ) : (
                              <circle
                                cx={heroStep.target.x * 240}
                                cy={heroStep.target.y * 426}
                                r={Math.max(18, heroStep.target.r * 240) + 2}
                                fill="black"
                              />
                            )}
                          </mask>
                        </defs>
                        <rect
                          width="240"
                          height="426"
                          fill="rgba(16,14,12,0.34)"
                          mask="url(#hero-mini-spot)"
                        />
                      </svg>

                      {/* Clickable Hollow Breathing Red Target right inside Hero! */}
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
                              : `${Math.max(22, heroStep.target.r * 200)}%`,
                          height:
                            heroStep.target.shape === 'rect'
                              ? `${(heroStep.target.h ?? 0.12) * 100}%`
                              : `${Math.max(13, heroStep.target.r * 114)}%`,
                          borderRadius:
                            heroStep.target.shape === 'rect' ? '12px' : '9999px',
                        }}
                        className={`tg-ring-base absolute z-20 cursor-pointer border-[3px] transition ${
                          heroJustHit
                            ? 'border-emerald-400 bg-emerald-500/20 ring-2 ring-white'
                            : 'tg-ring-breathe border-[#EF4444] bg-transparent'
                        }`}
                      >
                        {heroJustHit && (
                          <span className="absolute -top-2.5 -right-2.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white">
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </span>
                        )}
                      </button>

                      {/* Mini Elder Prompt Pill positioned in empty whitespace area */}
                      <div
                        className={`pointer-events-none absolute right-2.5 left-2.5 z-10 rounded-xl border border-[#E7DFD4] bg-white/95 px-3 py-2 shadow-lg backdrop-blur-xs ${
                          heroStep.target.y > 0.78 ? 'bottom-16' : 'bottom-3'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-extrabold text-[#BC3824]">
                          <span>直接点红框试玩</span>
                          <span>
                            {heroStepIdx + 1} / {featuredTemplate.steps.length}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs font-black text-[#1E1B18]">
                          第 {heroStepIdx + 1} 步：{heroStep.text}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Bottom Bar of Hero Phone */}
                <div className="mt-2 flex items-center justify-between px-2 pb-1 text-[11px] font-bold text-[#E7DFD4]">
                  <span className="inline-flex items-center gap-1 text-[#FDE68A]">
                    <Sparkles className="h-3.5 w-3.5" />
                    可直接在图上点红框体验
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartPractice(featuredTemplate, false)}
                    className="underline hover:text-white"
                  >
                    全屏练 →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 HIGH-FREQUENCY BUILT-IN TEMPLATES (Warm Bezel Stage — ZERO ugly black boxes!) */}
        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-black text-[#1E1B18]">
                4 套高频内置演练模板 · 打开即练
              </h2>
              <p className="mt-1 text-sm text-[#78716C]">
                覆盖爸妈最常求助的 4 大生活刚需，原创高清矢量示意屏，秒体验交互演练、自动演示、离线 HTML 与 A4 折页
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {BUILTIN_TEMPLATES.map((tpl, idx) => (
              <article
                key={tpl.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-[#E7DFD4] bg-white shadow-xs transition hover:-translate-y-1 hover:shadow-lg"
              >
                {/* Warm Pastel Phone Showcase Stage (Zero Black Letterbox Bars!) */}
                <div
                  onClick={() => onStartPractice(tpl, false)}
                  className={`relative flex h-56 cursor-pointer items-end justify-center overflow-hidden pt-8 ${CARD_STAGE_BG[idx % CARD_STAGE_BG.length]}`}
                >
                  <span className="absolute top-3 left-3 z-10 rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#1E1B18] shadow-xs">
                    {tpl.category}
                  </span>
                  <span className="absolute top-3 right-3 z-10 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-bold text-[#5C564F]">
                    {tpl.steps.length} 步
                  </span>

                  {/* Sleek Floating Mini Smartphone Frame */}
                  <div className="h-[220px] w-[134px] translate-y-4 overflow-hidden rounded-t-[20px] border-[4px] border-b-0 border-[#24201C] bg-white shadow-xl transition duration-300 hover:translate-y-2">
                    <img
                      src={tpl.steps[0].imageDataUrl}
                      alt={tpl.title}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-lg font-black text-[#1E1B18]">{tpl.title}</h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#5C564F]">
                    {tpl.subtitle}
                  </p>

                  <button
                    type="button"
                    onClick={() => onStartPractice(tpl, false)}
                    className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[#D94832] text-sm font-extrabold text-white transition hover:bg-[#BC3824]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    长辈演练
                  </button>

                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onStartPractice(tpl, true)}
                      title="观看滑行小手自动演示"
                      className="flex flex-col items-center justify-center rounded-xl bg-[#FBF8F3] py-2 text-[11px] font-bold text-[#44403C] transition hover:bg-[#F3ECE2]"
                    >
                      <Eye className="mb-0.5 h-3.5 w-3.5 text-[#D94832]" />
                      演示
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartCreate(tpl)}
                      title="套用模板自定义红框或录方言"
                      className="flex flex-col items-center justify-center rounded-xl bg-[#FBF8F3] py-2 text-[11px] font-bold text-[#44403C] transition hover:bg-[#F3ECE2]"
                    >
                      <Edit3 className="mb-0.5 h-3.5 w-3.5 text-[#44403C]" />
                      改一改
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDownloadHtml(tpl)}
                      title="下载单文件离线HTML"
                      className="flex flex-col items-center justify-center rounded-xl bg-[#FBF8F3] py-2 text-[11px] font-bold text-[#44403C] transition hover:bg-[#F3ECE2]"
                    >
                      <Download className="mb-0.5 h-3.5 w-3.5 text-[#0F766E]" />
                      离线页
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPrint(tpl)}
                      title="打开省墨A4折页与高清长图"
                      className="flex flex-col items-center justify-center rounded-xl bg-[#FBF8F3] py-2 text-[11px] font-bold text-[#44403C] transition hover:bg-[#F3ECE2]"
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

        {/* MY SAVED CUSTOM TUTORIALS */}
        <section className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-black text-[#1E1B18]">
                我的自制教程库（本机离线保存）
              </h2>
              <p className="mt-1 text-sm text-[#78716C]">
                为家里长辈定制的专属教程存在本机浏览器，断网也能随时拿来复练
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartCreate(null)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1E1B18] px-4 text-sm font-extrabold text-white transition hover:bg-[#332E2A]"
            >
              <Plus className="h-4 w-4" />
              新建一套教程
            </button>
          </div>

          {savedTutorials.length === 0 ? (
            <div className="mt-4 rounded-3xl border border-dashed border-[#D6C8B8] bg-white p-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-[#FBF8F3] p-4">
                  <div className="text-sm font-black text-[#D94832]">STEP 01 · 传截图打码</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5C564F]">
                    多选上传手机截图自动压缩，马赛克笔涂掉手机号和余额，隐私绝不外泄。
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FBF8F3] p-4">
                  <div className="text-sm font-black text-[#D94832]">STEP 02 · 套红框录方言</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5C564F]">
                    点击放置圆形或方框聚光目标，写一句大白话，再按一下录一句亲切家乡话。
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FBF8F3] p-4">
                  <div className="text-sm font-black text-[#D94832]">STEP 03 · 三端一键交付</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5C564F]">
                    全屏带练 + 盲练考核、单文件离线 HTML、省墨 A4 折页与微信高清长图一键出炉。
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
                    className="flex flex-col justify-between rounded-3xl border border-[#E7DFD4] bg-white p-5 shadow-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-black text-[#1E1B18]">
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
                        {voiceCount > 0 ? ` · 含 ${voiceCount} 段子女原声` : ' · 慢速朗读'}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onStartPractice(tut, false)}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#D94832] px-3 text-sm font-extrabold text-white hover:bg-[#BC3824]"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        演练
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartCreate(tut)}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#E2D8C8] px-3 text-xs font-extrabold text-[#44403C] hover:bg-[#FBF8F3]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenShare(tut)}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#E2D8C8] px-3 text-xs font-extrabold text-[#44403C] hover:bg-[#FBF8F3]"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        交付
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPrint(tut)}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#E2D8C8] px-3 text-xs font-extrabold text-[#44403C] hover:bg-[#FBF8F3]"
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

        {/* BEFORE vs AFTER PAIN-POINT COMPARISON */}
        <section className="mt-14 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl border border-[#E7DFD4] bg-[#F5F0E8] p-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-[#78716C]">
              <XCircle className="h-3.5 w-3.5 text-[#A8A29E]" />
              以前：微信发红圈截图 + 打语音
            </div>
            <ul className="mt-4 space-y-3 text-sm font-medium text-[#5C564F]">
              <li>• 一口气发 6 张红圈截图，爸妈在聊天窗口和 App 之间切两下就找不着北</li>
              <li>• 打 20 分钟语音“点右下角！不是那个！”，两边着急上火还伤感情</li>
              <li>• 被动看图文教程，回到真手机还是怕点错扣费，不敢伸手操作</li>
            </ul>
          </div>

          <div className="rounded-3xl border border-[#F3D2C8] bg-white p-6 shadow-xs">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF2EE] px-3 py-1 text-xs font-extrabold text-[#BC3824]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#D94832]" />
              现在：手把手卡片 TapGuide 双阶段演练
            </div>
            <ul className="mt-4 space-y-3 text-sm font-bold text-[#1E1B18]">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 text-[#D94832]">✓</span>
                <span>聚光灯聚焦、一屏只教一步，空心红框绝不遮挡按钮文字，老花眼一眼看清</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 text-[#D94832]">✓</span>
                <span>第 1 遍红框带练 + 第 2 遍关红框盲练考核，20% 手抖容错、错 3 次小手兜底</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 text-[#D94832]">✓</span>
                <span>子女家乡话原声 + 慢速朗读，一键输出单文件离线 HTML、省墨 A4 折页与微信长图</span>
              </li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E7DFD4] bg-white/75 py-6 text-center text-xs font-medium text-[#78716C]">
        手把手卡片 TapGuide · 2026 Qoder 高校创造力大赛 Hack4Good 参赛作品 · 全部示意界面均为纯矢量原创绘制
      </footer>
    </div>
  );
}
