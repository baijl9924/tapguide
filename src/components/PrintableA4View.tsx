import { useState } from 'react';
import { ArrowLeft, Printer, Scissors } from 'lucide-react';
import type { Tutorial } from '../core/types';

interface PrintableA4ViewProps {
  tutorial: Tutorial;
  onBack: () => void;
}

export function PrintableA4View({ tutorial, onBack }: PrintableA4ViewProps) {
  const [layout, setLayout] = useState<'fold4' | 'large2'>('fold4');
  const [showFoldLines, setShowFoldLines] = useState(true);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#EFE9DF] pb-16">
      {/* Top Toolbar (hidden on print) */}
      <header className="no-print sticky top-0 z-30 border-b border-[#E2D8C8] bg-white/95 px-4 py-3 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D8C8] bg-white px-3.5 py-2 text-sm font-bold text-[#1C1917] hover:bg-[#FAF6F0]"
            >
              <ArrowLeft className="h-4 w-4" />
              返回
            </button>
            <div>
              <h1 className="text-base font-extrabold text-[#1C1917]">
                可打印 A4 折页排版预览
              </h1>
              <p className="text-xs text-[#78716C]">
                高对比大字版 · 打印出来可沿虚线对折装进口袋或贴冰箱
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl bg-[#F3ECE2] p-1">
              <button
                type="button"
                onClick={() => setLayout('fold4')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  layout === 'fold4'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E]'
                }`}
              >
                四格便携折页
              </button>
              <button
                type="button"
                onClick={() => setLayout('large2')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  layout === 'large2'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E]'
                }`}
              >
                两格特大字版
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowFoldLines((v) => !v)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                showFoldLines
                  ? 'border-[#E0533C]/40 bg-[#FFF3EF] text-[#C8422C]'
                  : 'border-[#E2D8C8] bg-white text-[#57534E]'
              }`}
            >
              <Scissors className="h-3.5 w-3.5" />
              {showFoldLines ? '显示折痕线' : '隐藏折痕线'}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#E0533C] px-5 py-2 text-sm font-extrabold text-white shadow-md shadow-[#E0533C]/25 transition hover:bg-[#C8422C]"
            >
              <Printer className="h-4 w-4" />
              立即打印 / 存 PDF
            </button>
          </div>
        </div>
      </header>

      {/* A4 Paper Sheet */}
      <main className="mx-auto mt-6 max-w-[210mm] px-3 sm:px-0">
        <article className="a4-sheet rounded-2xl border border-[#DFD5C5] bg-white p-6 shadow-xl sm:p-9">
          {/* Paper Header */}
          <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#1C1917] pb-4">
            <div>
              <div className="inline-block rounded-full bg-[#FEE2E2] px-3 py-0.5 text-xs font-extrabold text-[#B91C1C]">
                手把手卡片 TapGuide · 纸质防忘指南
              </div>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-[#1C1917]">
                {tutorial.title}
              </h2>
              {tutorial.subtitle && (
                <p className="mt-1 text-sm font-medium text-[#57534E]">
                  {tutorial.subtitle}
                </p>
              )}
            </div>
            <div className="text-right text-xs font-bold text-[#57534E]">
              <div>共 {tutorial.steps.length} 步 · 照着红圈顺序点</div>
              <div className="mt-1 text-[#B91C1C]">点错别着急，多练两遍就会！</div>
            </div>
          </div>

          {/* Fold hint line */}
          {showFoldLines && (
            <div className="mt-3 flex items-center justify-center gap-2 text-[11px] font-bold text-[#A8A29E]">
              <span>✂ 提示：打印后可沿卡片虚线对折成巴掌大小，随身揣兜或压在手机壳里</span>
            </div>
          )}

          {/* Steps Grid */}
          <div
            className={`mt-4 grid gap-4 ${
              layout === 'fold4' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {tutorial.steps.map((step, index) => {
              const iw = step.imageWidth || 540;
              const ih = step.imageHeight || 960;
              const shortSide = Math.min(iw, ih);
              const cx = step.target.x * iw;
              const cy = step.target.y * ih;
              const r = step.target.r * shortSide;

              return (
                <section
                  key={step.id}
                  className={`a4-step-card flex flex-col justify-between rounded-2xl p-4 ${
                    showFoldLines
                      ? 'border-2 border-dashed border-[#CBD5E1]'
                      : 'border border-[#E5E7EB]'
                  } bg-[#FFFDF9]`}
                >
                  {/* Step Header */}
                  <div className="mb-3 flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DC2626] text-lg font-black text-white">
                      {index + 1}
                    </span>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#78716C]">
                      第 {index + 1} 步 / 共 {tutorial.steps.length} 步
                    </div>
                  </div>

                  {/* Annotated Image with exact SVG overlay */}
                  <div
                    className={`relative mx-auto overflow-hidden rounded-xl border border-[#D6D3D1] bg-[#1C1917] ${
                      layout === 'fold4' ? 'h-72 w-full' : 'h-[420px] w-full'
                    }`}
                  >
                    <svg
                      viewBox={`0 0 ${iw} ${ih}`}
                      className="h-full w-full"
                      preserveAspectRatio="xMidYMid meet"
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
                      {/* High-contrast print red circle */}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r * 1.15}
                        fill="rgba(239,68,68,0.16)"
                        stroke="#FFFFFF"
                        strokeWidth={Math.max(10, shortSide * 0.024)}
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r * 1.15}
                        fill="none"
                        stroke="#DC2626"
                        strokeWidth={Math.max(7, shortSide * 0.017)}
                      />
                      {/* Step number tag next to circle */}
                      <circle
                        cx={Math.min(iw - 28, cx + r * 0.9)}
                        cy={Math.max(28, cy - r * 0.9)}
                        r={Math.max(20, shortSide * 0.044)}
                        fill="#DC2626"
                        stroke="#FFFFFF"
                        strokeWidth="4"
                      />
                      <text
                        x={Math.min(iw - 28, cx + r * 0.9)}
                        y={Math.max(28, cy - r * 0.9) + Math.max(8, shortSide * 0.016)}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontWeight="800"
                        fontSize={Math.max(22, shortSide * 0.048)}
                      >
                        {index + 1}
                      </text>
                    </svg>
                  </div>

                  {/* Large Print Instruction */}
                  <div className="mt-3 rounded-xl border border-[#E7DDD0] bg-white px-3.5 py-3">
                    <p
                      className={`font-black leading-snug text-[#1C1917] ${
                        layout === 'fold4' ? 'text-xl' : 'text-3xl'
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
          <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#D6CCC2] pt-4 text-sm font-bold text-[#44403C]">
            <div className="flex flex-wrap items-center gap-4">
              <span>练习打卡：</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-4 w-4 rounded border-2 border-[#1C1917]" />
                练第 1 遍
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-4 w-4 rounded border-2 border-[#1C1917]" />
                练第 2 遍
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
