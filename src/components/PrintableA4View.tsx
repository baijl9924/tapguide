import { useState } from 'react';
import { ArrowLeft, Check, ImageDown, Printer, Scissors } from 'lucide-react';
import type { Tutorial } from '../core/types';
import { exportTutorialPngPoster } from '../services/posterExport';

interface PrintableA4ViewProps {
  tutorial: Tutorial;
  onBack: () => void;
}

export function PrintableA4View({ tutorial, onBack }: PrintableA4ViewProps) {
  const [layout, setLayout] = useState<'fold4' | 'large2'>('fold4');
  const [showFoldLines, setShowFoldLines] = useState(true);
  const [exportingPng, setExportingPng] = useState(false);
  const [pngDone, setPngDone] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleExportPng = async () => {
    setExportingPng(true);
    try {
      const dataUrl = await exportTutorialPngPoster(tutorial);
      const a = document.createElement('a');
      const safeName = tutorial.title.replace(/[\\/:*?"<>|]/g, '_').trim() || '手把手教程';
      a.href = dataUrl;
      a.download = `${safeName}-大字图解长图.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setPngDone(true);
      setTimeout(() => setPngDone(false), 2500);
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F4F7] pb-16">
      {/* Top Toolbar (hidden on print) */}
      <header className="no-print sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 px-4 py-3 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-bold text-[#111827] hover:bg-[#F5F6F8]"
            >
              <ArrowLeft className="h-4 w-4" />
              返回
            </button>
            <div>
              <h1 className="text-base font-extrabold text-[#111827]">
                省墨可打印 A4 折页与高清长图
              </h1>
              <p className="text-xs text-[#6B7280]">
                纯白底省墨排版 · 沿虚线对折塞手机壳，或导出 1080px 高清长图发微信
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl bg-[#F3F4F6] p-1">
              <button
                type="button"
                onClick={() => setLayout('fold4')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  layout === 'fold4'
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#4B5563]'
                }`}
              >
                双列口袋折页
              </button>
              <button
                type="button"
                onClick={() => setLayout('large2')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  layout === 'large2'
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#4B5563]'
                }`}
              >
                单列特大字版
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowFoldLines((v) => !v)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                showFoldLines
                  ? 'border-[#111827]/25 bg-[#F3F4F6] text-[#111827]'
                  : 'border-[#E5E7EB] bg-white text-[#6B7280]'
              }`}
            >
              <Scissors className="h-3.5 w-3.5" />
              {showFoldLines ? '显示折痕线' : '隐藏折痕线'}
            </button>

            <button
              type="button"
              disabled={exportingPng}
              onClick={() => void handleExportPng()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#111827] bg-white px-4 py-2 text-sm font-extrabold text-[#111827] transition hover:bg-[#F5F6F8] disabled:opacity-50"
            >
              {pngDone ? (
                <>
                  <Check className="h-4 w-4 text-[#07C160]" />
                  已导出长图
                </>
              ) : (
                <>
                  <ImageDown className="h-4 w-4" />
                  导出高清长图 PNG
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#111827] px-5 py-2 text-sm font-extrabold text-white transition hover:bg-[#07C160]"
            >
              <Printer className="h-4 w-4" />
              立即打印 / 存 PDF
            </button>
          </div>
        </div>
      </header>

      {/* Clean White Printer-Friendly A4 Sheet (ZERO black ink blocks!) */}
      <main className="mx-auto mt-6 max-w-[210mm] px-3 sm:px-0">
        <article className="a4-sheet rounded-2xl border border-[#DFD5C5] bg-white p-6 shadow-xl sm:p-9">
          {/* Paper Header */}
          <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#1E1B18] pb-4">
            <div>
              <div className="inline-block rounded-full border border-[#F3D2C8] bg-[#FFF2EE] px-3 py-0.5 text-xs font-extrabold text-[#BC3824]">
                手把手卡片 TapGuide · 纸质防忘折页
              </div>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-[#1E1B18]">
                {tutorial.title}
              </h2>
              {tutorial.subtitle && (
                <p className="mt-1 text-sm font-medium text-[#5C564F]">
                  {tutorial.subtitle}
                </p>
              )}
            </div>
            <div className="text-right text-xs font-bold text-[#5C564F]">
              <div>共 {tutorial.steps.length} 步 · 照着红框顺序点</div>
              <div className="mt-1 text-[#BC3824]">点错别着急，多练两遍就会！</div>
            </div>
          </div>

          {showFoldLines && (
            <div className="mt-3 flex items-center justify-center gap-2 text-[11px] font-bold text-[#94A3B8]">
              <span>✂ 省墨排版：打印后沿卡片虚线对折，可夹在手机壳背后或贴在冰箱上随时看</span>
            </div>
          )}

          {/* Steps Grid */}
          <div
            className={`mt-4 grid gap-4 ${
              layout === 'fold4' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {tutorial.steps.map((step, index) => {
              const iw = step.imageWidth || 780;
              const ih = step.imageHeight || 1688;
              const shortSide = Math.min(iw, ih);
              const cx = step.target.x * iw;
              const cy = step.target.y * ih;
              const r = step.target.r * shortSide;
              const isRect = step.target.shape === 'rect';
              const rw = isRect ? Math.max(r * 1.4, (step.target.w ?? step.target.r * 2.8) * iw) : r * 2;
              const rh = isRect ? Math.max(shortSide * 0.08, (step.target.h ?? step.target.r * 1.35) * ih) : r * 2;
              const badgeR = Math.round(shortSide * 0.044);
              const strokeOuter = Math.round(shortSide * 0.028);
              const strokeInner = Math.round(shortSide * 0.017);
              const rxVal = Math.round(shortSide * 0.045);
              const badgeX = Math.min(iw - badgeR - 6, cx + (isRect ? rw / 2 : r) - 4);
              const badgeY = Math.max(badgeR + 6, cy - (isRect ? rh / 2 : r) + 4);

              return (
                <section
                  key={step.id}
                  className={`a4-step-card flex flex-col justify-between rounded-2xl p-4 ${
                    showFoldLines
                      ? 'border-2 border-dashed border-[#CBD5E1]'
                      : 'border border-[#E2E8F0]'
                  } bg-white`}
                >
                  {/* Step Header */}
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#DC2626] text-base font-black text-white">
                        {index + 1}
                      </span>
                      <span className="text-xs font-extrabold tracking-wide text-[#64748B]">
                        第 {index + 1} 步 / 共 {tutorial.steps.length} 步
                      </span>
                    </div>
                  </div>

                  {/* Clean White-Paper Phone Outline (ZERO solid black letterbox ink waste!) */}
                  <div className="flex justify-center py-1">
                    <div
                      className={`overflow-hidden rounded-[22px] border-[3px] border-[#CBD5E1] bg-[#F8FAFC] p-1 shadow-xs ${
                        layout === 'fold4' ? 'w-[172px]' : 'w-[260px]'
                      }`}
                    >
                      <svg
                        viewBox={`0 0 ${iw} ${ih}`}
                        className="block h-auto w-full rounded-[16px]"
                        aria-label={`第 ${index + 1} 步示意图`}
                      >
                        {step.imageDataUrl && (
                          <image
                            href={step.imageDataUrl}
                            x="0"
                            y="0"
                            width={iw}
                            height={ih}
                            preserveAspectRatio="none"
                          />
                        )}
                        {/* Crisp High-Contrast Print Highlight (Circle or Rounded Rect) */}
                        {isRect ? (
                          <>
                            <rect
                              x={cx - rw / 2}
                              y={cy - rh / 2}
                              width={rw}
                              height={rh}
                              rx={rxVal}
                              fill="rgba(220,38,38,0.08)"
                              stroke="#FFFFFF"
                              strokeWidth={strokeOuter}
                            />
                            <rect
                              x={cx - rw / 2}
                              y={cy - rh / 2}
                              width={rw}
                              height={rh}
                              rx={rxVal}
                              fill="none"
                              stroke="#DC2626"
                              strokeWidth={strokeInner}
                            />
                          </>
                        ) : (
                          <>
                            <circle
                              cx={cx}
                              cy={cy}
                              r={r * 1.08}
                              fill="rgba(220,38,38,0.08)"
                              stroke="#FFFFFF"
                              strokeWidth={strokeOuter}
                            />
                            <circle
                              cx={cx}
                              cy={cy}
                              r={r * 1.08}
                              fill="none"
                              stroke="#DC2626"
                              strokeWidth={strokeInner}
                            />
                          </>
                        )}
                        {/* Step Number Badge */}
                        <circle
                          cx={badgeX}
                          cy={badgeY}
                          r={badgeR}
                          fill="#DC2626"
                          stroke="#FFFFFF"
                          strokeWidth={Math.max(4, Math.round(badgeR * 0.22))}
                        />
                        <text
                          x={badgeX}
                          y={badgeY + Math.round(badgeR * 0.36)}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontWeight="900"
                          fontSize={Math.round(badgeR * 1.08)}
                        >
                          {index + 1}
                        </text>
                      </svg>
                    </div>
                  </div>

                  {/* Large Print Instruction */}
                  <div className="mt-3 rounded-xl border border-[#E7DFD4] bg-[#FBF8F3] px-3.5 py-2.5 text-center">
                    <p
                      className={`font-black leading-snug text-[#1E1B18] ${
                        layout === 'fold4' ? 'text-lg' : 'text-3xl'
                      }`}
                    >
                      第 {index + 1} 步：{step.text}
                    </p>
                  </div>
                </section>
              );
            })}
          </div>

          {/* Warm Practice Checklist Footer */}
          <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#CBD5E1] pt-4 text-sm font-bold text-[#44403C]">
            <div className="flex flex-wrap items-center gap-4">
              <span>练习打卡：</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-4 w-4 rounded border-2 border-[#1E1B18]" />
                红圈带练第 1 遍
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-4 w-4 rounded border-2 border-[#1E1B18]" />
                盲练巩固第 2 遍
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                <span className="inline-block h-4 w-4 rounded border-2 border-[#15803D]" />
                我完全学会啦！
              </span>
            </div>
            <span className="text-xs text-[#78716C]">
              由「手把手卡片 TapGuide」生成
            </span>
          </footer>
        </article>
      </main>
    </div>
  );
}
