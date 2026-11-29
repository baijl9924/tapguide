import type { Tutorial } from './types';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Generates a 100% self-contained, zero-dependency offline interactive HTML practice app.
 * Features:
 * - SVG Cutout Spotlight mask + hollow unobstructed circle/rounded-rect guide
 * - 2-Stage Mastery Loop (Guided Round 1 -> Blind Mastery Round 2)
 * - Embedded screenshots + child dialect voice recordings (Base64) + slow Chinese TTS fallback
 * - 20% tremor tolerance, Web Audio harmonic chimes, 3-miss pointing-arrow rescue, auto-demo
 */
export function generateOfflineHtml(tutorial: Tutorial): string {
  const safeTitle = escapeHtml(tutorial.title);
  const safeSubtitle = escapeHtml(
    tutorial.subtitle || '第 1 遍跟着红框练，第 2 遍自己试，点错了也不会扣费！',
  );
  const embeddedPayload = safeJsonForScript({
    title: tutorial.title,
    subtitle: tutorial.subtitle || '',
    version: tutorial.version,
    steps: tutorial.steps.map((s) => ({
      id: s.id,
      text: s.text,
      target: s.target,
      imageDataUrl: s.imageDataUrl || '',
      imageWidth: s.imageWidth || 540,
      imageHeight: s.imageHeight || 960,
      audioDataUrl: s.audioDataUrl || '',
    })),
  });

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
<title>${safeTitle} · 手把手卡片离线演练</title>
<style>
  :root {
    --bg: #FFFFFF;
    --ink: #111827;
    --accent: #07C160;
    --red: #E5252A;
    --green: #07C160;
    --stage: #0D1A14;
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; user-select: none; }
  html, body { margin: 0; padding: 0; height: 100%; background: var(--bg); color: var(--ink); font-family: "PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", system-ui, sans-serif; overflow: hidden; }
  .screen { position: fixed; inset: 0; display: none; flex-direction: column; }
  .screen.active { display: flex; }

  .center-card { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; text-align: center; max-width: 520px; margin: 0 auto; width: 100%; }
  .badge { display: inline-block; background: #FFF2EE; border: 1px solid #F3D2C8; color: #BC3824; font-weight: 800; padding: 8px 18px; border-radius: 999px; font-size: 17px; margin-bottom: 16px; }
  h1 { font-size: 34px; line-height: 1.25; margin: 0 0 12px; font-weight: 900; }
  .sub { font-size: 20px; color: #5C564F; line-height: 1.5; margin: 0 0 26px; }
  .btn-primary { width: 100%; min-height: 68px; border: none; border-radius: 22px; background: var(--accent); color: #fff; font-size: 24px; font-weight: 900; cursor: pointer; box-shadow: 0 10px 24px rgba(217,72,50,0.28); margin-bottom: 12px; }
  .btn-primary:active { transform: scale(0.98); }
  .btn-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 100%; margin-bottom: 12px; }
  .btn-secondary { width: 100%; min-height: 56px; border: 2px solid #DDD4C6; border-radius: 18px; background: #fff; color: var(--ink); font-size: 19px; font-weight: 800; cursor: pointer; }
  .safe-note { font-size: 16px; color: #15803D; background: #ECFDF5; padding: 8px 16px; border-radius: 14px; font-weight: 700; margin-top: 8px; }

  .topbar { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: #25211D; color: #FBF8F3; flex-shrink: 0; gap: 8px; }
  .top-btn { min-height: 44px; padding: 0 14px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.22); background: rgba(255,255,255,0.1); color: #fff; font-size: 16px; font-weight: 700; cursor: pointer; }
  .step-pill { font-size: 19px; font-weight: 900; color: #FDE68A; }
  .stage { position: relative; flex: 1; background: var(--stage); overflow: hidden; touch-action: manipulation; cursor: pointer; }
  .phone-frame { position: absolute; border-radius: 24px; overflow: hidden; box-shadow: 0 22px 54px rgba(0,0,0,0.6), 0 0 0 4px #332E29; pointer-events: none; }
  .phone-frame img { width: 100%; height: 100%; display: block; }
  .spotlight { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .ring { position: absolute; border: 4.5px solid var(--red); background: transparent; transform: translate(-50%, -50%); pointer-events: none; animation: breathe 1.6s ease-in-out infinite; }
  .ring.alert { animation: alertSwell 0.42s ease-in-out 2, breathe 1.6s ease-in-out 0.85s infinite; }
  .ring.ok { border-color: #34D399; background: rgba(22,163,74,0.14); box-shadow: 0 0 0 4px #fff; animation: none; }
  .ring.hidden { display: none; }
  .finger-hint { position: absolute; transform: translate(-50%, 10px); pointer-events: none; background: #DC2626; color: #fff; border: 2px solid #fff; font-size: 19px; font-weight: 900; padding: 6px 16px; border-radius: 999px; box-shadow: 0 8px 20px rgba(0,0,0,0.45); animation: bounceUp 0.85s ease-in-out infinite; display: none; white-space: nowrap; }
  .toast { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); padding: 9px 22px; border-radius: 999px; border: 2px solid rgba(255,255,255,0.85); font-size: 20px; font-weight: 900; color: #fff; pointer-events: none; opacity: 0; transition: opacity 0.2s; z-index: 30; white-space: nowrap; }
  .toast.show { opacity: 1; }
  .toast.ok { background: var(--green); }
  .toast.warn { background: #EA580C; }
  .miss-dot { position: absolute; width: 44px; height: 44px; border-radius: 50%; border: 4px solid #FDBA74; transform: translate(-50%, -50%); pointer-events: none; animation: ripple 0.55s ease-out forwards; }

  .bottom { background: #FFFDF9; border-top: 4px solid #E7DFD4; padding: 14px 16px calc(14px + env(safe-area-inset-bottom)); flex-shrink: 0; }
  .prompt-row { display: flex; align-items: center; gap: 12px; max-width: 720px; margin: 0 auto; }
  .speak-btn { flex-shrink: 0; width: 64px; height: 64px; border-radius: 18px; border: none; background: #FEE2E2; color: #B91C1C; font-size: 26px; font-weight: 800; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1; }
  .speak-btn small { font-size: 12px; margin-top: 4px; }
  .prompt-text { flex: 1; font-size: 28px; line-height: 1.35; font-weight: 900; color: var(--ink); word-break: break-word; }
  .demo-bar { background: #FCD34D; color: #451A03; text-align: center; padding: 8px; font-size: 17px; font-weight: 800; display: none; }
  .demo-bar.show { display: block; }

  @keyframes breathe {
    0%, 100% { box-shadow: 0 0 0 2px rgba(255,255,255,0.92), 0 0 0 0 rgba(239,68,68,0.7); transform: translate(-50%, -50%) scale(1); }
    50% { box-shadow: 0 0 0 2px rgba(255,255,255,0.95), 0 0 0 16px rgba(239,68,68,0); transform: translate(-50%, -50%) scale(1.05); }
  }
  @keyframes alertSwell {
    0%, 100% { transform: translate(-50%, -50%) scale(1); }
    50% { transform: translate(-50%, -50%) scale(1.16); }
  }
  @keyframes bounceUp {
    0%, 100% { transform: translate(-50%, 12px); }
    50% { transform: translate(-50%, 0px); }
  }
  @keyframes ripple {
    0% { opacity: 1; transform: translate(-50%, -50%) scale(0.5); }
    100% { opacity: 0; transform: translate(-50%, -50%) scale(1.9); }
  }
</style>
</head>
<body>
  <section id="s-intro" class="screen active">
    <div class="center-card">
      <div class="badge">手把手卡片 · 离线模拟演练</div>
      <h1>${safeTitle}</h1>
      <p class="sub">${safeSubtitle}</p>
      <button id="btn-start" class="btn-primary">开始练习（带声音）</button>
      <div class="btn-row">
        <button id="btn-demo" class="btn-secondary">先看一遍怎么点</button>
        <button id="btn-blind" class="btn-secondary">盲练巩固考核</button>
      </div>
      <div class="safe-note">共 <strong id="intro-count">0</strong> 步 · 模拟练习放心点，不会扣费</div>
    </div>
  </section>

  <section id="s-practice" class="screen">
    <div class="topbar">
      <button id="btn-home" class="top-btn">首页</button>
      <div id="step-pill" class="step-pill">第 1 步 / 共 1 步</div>
      <span class="top-btn" aria-hidden="true" style="visibility:hidden;">首页</span>
    </div>
    <div id="demo-bar" class="demo-bar">正在演示每一步点哪里… 看完就能自己练</div>
    <div id="stage" class="stage">
      <div id="phone-frame" class="phone-frame">
        <img id="stage-img" alt="演练画面" />
        <svg id="spotlight" class="spotlight"></svg>
      </div>
      <div id="ring" class="ring"></div>
      <div id="finger" class="finger-hint">点这里</div>
      <div id="toast" class="toast">对啦！</div>
    </div>
    <div class="bottom">
      <div class="prompt-row">
        <button id="btn-speak" class="speak-btn" aria-label="再听一遍">🔊<small>重听</small></button>
        <div id="prompt-text" class="prompt-text"></div>
      </div>
    </div>
  </section>

  <section id="s-done" class="screen">
    <div class="center-card">
      <div id="done-badge" class="badge">第 1 遍带练完成</div>
      <h1 id="done-title">学会啦！您真棒！</h1>
      <p id="done-stat" class="sub"></p>
      <button id="btn-tell" class="btn-primary" style="background:#07C160;">告诉孩子：我学会了</button>
      <p id="tell-status" class="sub" style="font-size:16px;margin-top:-6px;"></p>
      <button id="btn-next-blind" class="btn-primary">关掉红圈，盲练一遍巩固！</button>
      <button id="btn-retry" class="btn-secondary" style="margin-bottom:10px;">再跟着红圈练一遍</button>
      <button id="btn-done-home" class="btn-secondary">回到封面</button>
    </div>
  </section>

<script>
(function(){
  const DATA = ${embeddedPayload};
  const steps = DATA.steps || [];
  let idx = 0, wrong = 0, firstTry = 0, startTs = 0, locked = false, demoTimer = null, isDemo = false, mode = 'guided';
  let rect = { x: 0, y: 0, w: 0, h: 0 };
  let lastReport = null;
  let audioCtx = null, currentAudio = null;
  const $ = (id) => document.getElementById(id);
  $('intro-count').textContent = steps.length;

  function show(id) {
    ['s-intro','s-practice','s-done'].forEach(k => $(k).classList.toggle('active', k === id));
  }

  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC && !audioCtx) audioCtx = new AC();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) {}
    try {
      if (!currentAudio) {
        currentAudio = new Audio();
        currentAudio.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
        currentAudio.muted = true;
        var p = currentAudio.play();
        if (p && p.then) p.then(function(){ currentAudio.pause(); currentAudio.muted = false; }).catch(function(){ currentAudio.muted = false; });
        else currentAudio.muted = false;
      }
    } catch (e) {}
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        if (!window.__tgPrimed && typeof SpeechSynthesisUtterance !== 'undefined') {
          var primer = new SpeechSynthesisUtterance(' ');
          primer.volume = 0; primer.lang = 'zh-CN';
          window.speechSynthesis.speak(primer);
          window.__tgPrimed = true;
        }
      }
    } catch (e) {}
  }

  function chime(ok) {
    try {
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const notes = ok ? [523.25, 659.25, 783.99] : [300, 240];
      notes.forEach((f, i) => {
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.08);
        g.gain.setValueAtTime(0.001, now + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.14, now + i * 0.08 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.22);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now + i * 0.08); osc.stop(now + i * 0.08 + 0.24);
      });
    } catch (e) {}
  }

  function stopVoice() {
    if (currentAudio) { try { currentAudio.pause(); currentAudio.currentTime = 0; } catch (e) {} }
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
  }

  function speakTts(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN'; u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function speakStep(step, stepNum) {
    stopVoice();
    if (step.audioDataUrl) {
      try {
        if (!currentAudio) currentAudio = new Audio();
        currentAudio.muted = false;
        currentAudio.src = step.audioDataUrl;
        currentAudio.playbackRate = 0.94;
        currentAudio.preservesPitch = true;
        currentAudio.play().catch(function(){ speakTts('第' + stepNum + '步，' + step.text); });
        return;
      } catch (e) {}
    }
    speakTts('第' + stepNum + '步，' + step.text);
  }

  function getShapeMetrics(step) {
    const shortSide = Math.min(rect.w, rect.h);
    const r = Math.max(24, step.target.r * shortSide);
    const isRect = step.target.shape === 'rect';
    const w = isRect ? Math.max(r * 2, (step.target.w || step.target.r * 2.8) * rect.w) : r * 2;
    const h = isRect ? Math.max(44, (step.target.h || step.target.r * 1.35) * rect.h) : r * 2;
    return { cx: rect.x + step.target.x * rect.w, cy: rect.y + step.target.y * rect.h, r, w, h, isRect };
  }

  function renderSpotlight(m, visible) {
    const svg = $('spotlight');
    if (!visible) { svg.innerHTML = ''; return; }
    const lx = m.cx - rect.x, ly = m.cy - rect.y;
    const hole = m.isRect
      ? '<rect x="' + (lx - m.w/2 - 4) + '" y="' + (ly - m.h/2 - 4) + '" width="' + (m.w + 8) + '" height="' + (m.h + 8) + '" rx="18" fill="black"/>'
      : '<circle cx="' + lx + '" cy="' + ly + '" r="' + (m.r + 4) + '" fill="black"/>';
    svg.setAttribute('viewBox', '0 0 ' + rect.w + ' ' + rect.h);
    svg.innerHTML = '<defs><mask id="sp"><rect width="' + rect.w + '" height="' + rect.h + '" fill="white"/>' + hole + '</mask></defs><rect width="' + rect.w + '" height="' + rect.h + '" fill="rgba(16,14,12,0.42)" mask="url(#sp)"/>';
  }

  function layout() {
    const step = steps[idx];
    if (!step) return;
    const stage = $('stage');
    const cw = stage.clientWidth, ch = stage.clientHeight;
    const img = $('stage-img');
    const iw = img.naturalWidth || step.imageWidth || 540;
    const ih = img.naturalHeight || step.imageHeight || 960;
    const pad = 14;
    const aw = Math.max(10, cw - pad * 2), ah = Math.max(10, ch - pad * 2);
    let w, h;
    if (iw / ih > aw / ah) { w = aw; h = aw / (iw / ih); } else { h = ah; w = ah * (iw / ih); }
    const x = (cw - w) / 2, y = (ch - h) / 2;
    rect = { x, y, w, h };
    const pf = $('phone-frame');
    pf.style.left = x + 'px'; pf.style.top = y + 'px'; pf.style.width = w + 'px'; pf.style.height = h + 'px';

    const m = getShapeMetrics(step);
    const guideVisible = isDemo || mode === 'guided' || wrong >= 2 || locked;
    renderSpotlight(m, guideVisible && !locked);
    const ring = $('ring');
    ring.style.left = m.cx + 'px'; ring.style.top = m.cy + 'px';
    ring.style.width = m.w + 'px'; ring.style.height = m.h + 'px';
    ring.style.borderRadius = m.isRect ? '18px' : '9999px';
    ring.classList.toggle('hidden', !guideVisible);

    const finger = $('finger');
    const above = step.target.y > 0.74;
    finger.textContent = (above ? '↓ ' : '↑ ') + '点这里';
    finger.style.left = m.cx + 'px';
    finger.style.top = above ? Math.max(20, m.cy - m.h/2 - 50) + 'px' : (m.cy + m.h/2 + 10) + 'px';
  }

  function showToast(text, ok) {
    const t = $('toast');
    t.textContent = text;
    t.className = 'toast show ' + (ok ? 'ok' : 'warn');
    setTimeout(() => { t.classList.remove('show'); }, 1200);
  }

  function renderStep() {
    const step = steps[idx];
    if (!step) return;
    wrong = 0; locked = false;
    $('step-pill').textContent = (mode === 'blind' ? '盲练 · ' : '') + '第 ' + (idx + 1) + ' 步 / 共 ' + steps.length + ' 步';
    $('prompt-text').textContent = '第 ' + (idx + 1) + ' 步：' + step.text;
    $('ring').className = 'ring' + (mode === 'blind' && !isDemo ? ' hidden' : '');
    $('finger').style.display = isDemo ? 'block' : 'none';
    $('demo-bar').classList.toggle('show', isDemo);
    const img = $('stage-img');
    img.onload = layout;
    img.src = step.imageDataUrl;
    requestAnimationFrame(layout);
    speakStep(step, idx + 1);
  }

  function startPractice(nextMode) {
    unlockAudio();
    clearTimeout(demoTimer);
    mode = nextMode || 'guided';
    isDemo = false; idx = 0; firstTry = 0; startTs = Date.now();
    show('s-practice');
    renderStep();
  }

  function startDemo() {
    unlockAudio();
    clearTimeout(demoTimer);
    mode = 'guided'; isDemo = true; idx = 0;
    show('s-practice');
    function nextDemo() {
      renderStep();
      demoTimer = setTimeout(() => {
        idx++;
        if (idx >= steps.length) { isDemo = false; stopVoice(); show('s-intro'); }
        else nextDemo();
      }, 2800);
    }
    nextDemo();
  }

  $('stage').addEventListener('pointerdown', function(e) {
    if (locked || isDemo || !steps[idx]) return;
    const box = $('stage').getBoundingClientRect();
    const px = e.clientX - box.left, py = e.clientY - box.top;
    const step = steps[idx];
    const m = getShapeMetrics(step);
    let hit = false;
    if (m.isRect) {
      const pad = Math.max(10, Math.min(m.w, m.h) * 0.16);
      hit = Math.abs(px - m.cx) <= m.w/2 + pad && Math.abs(py - m.cy) <= m.h/2 + pad;
    } else {
      hit = Math.hypot(px - m.cx, py - m.cy) <= Math.max(28, m.r * 1.2);
    }
    if (hit) {
      locked = true;
      if (wrong === 0) firstTry++;
      $('ring').className = 'ring ok';
      $('spotlight').innerHTML = '';
      $('finger').style.display = 'none';
      chime(true);
      showToast(mode === 'blind' && wrong === 0 ? '记真牢！盲练一次过 ✓' : '对啦！真棒 ✓', true);
      setTimeout(() => {
        idx++;
        if (idx >= steps.length) {
          stopVoice();
          const sec = Math.max(1, Math.round((Date.now() - startTs) / 1000));
          $('done-badge').textContent = mode === 'blind' ? '第 2 遍 · 盲练通关' : '第 1 遍 · 带练完成';
          $('done-title').textContent = mode === 'blind' ? '彻底学会啦！' : '学会啦！您真棒！';
          $('done-stat').textContent = '完成全部 ' + steps.length + ' 步 · 一次点对 ' + firstTry + ' 步 · 用时 ' + sec + ' 秒';
          lastReport = { mode: mode, total: steps.length, firstTry: firstTry, sec: sec };
          $('tell-status').textContent = '';
          $('btn-next-blind').style.display = mode === 'blind' ? 'none' : '';
          show('s-done');
          speakTts('学会啦，您真棒！');
        } else {
          renderStep();
        }
      }, 820);
    } else {
      wrong++;
      chime(false);
      const dot = document.createElement('div');
      dot.className = 'miss-dot';
      dot.style.left = px + 'px'; dot.style.top = py + 'px';
      $('stage').appendChild(dot);
      setTimeout(() => dot.remove(), 600);
      layout();
      const ring = $('ring');
      if (mode === 'guided' || wrong >= 2) {
        ring.className = 'ring';
        void ring.offsetWidth;
        ring.className = 'ring alert';
      }
      if (mode === 'blind' && wrong === 1) showToast('再想想，刚才那个按钮在哪儿？', false);
      else if (mode === 'blind' && wrong === 2) showToast('已为您亮出红框提示！', false);
      else showToast(wrong >= 3 ? '看箭头这里，点红框！' : '点亮着的红框里面哦', false);
      if (wrong >= 3) $('finger').style.display = 'block';
      speakStep(step, idx + 1);
    }
  });

  $('btn-start').onclick = () => startPractice('guided');
  $('btn-blind').onclick = () => startPractice('blind');
  $('btn-next-blind').onclick = () => startPractice('blind');
  $('btn-retry').onclick = () => startPractice('guided');
  $('btn-demo').onclick = startDemo;
  $('btn-home').onclick = () => { clearTimeout(demoTimer); isDemo = false; stopVoice(); show('s-intro'); };
  $('btn-done-home').onclick = () => { stopVoice(); show('s-intro'); };
  $('btn-tell').onclick = function() {
    if (!lastReport) return;
    var title = (DATA.title || '').trim() || '手机操作';
    var r = lastReport;
    var head = r.mode === 'blind'
      ? '我把《' + title + '》练会啦！关掉红圈也能自己点完全部 ' + r.total + ' 步。'
      : '我跟着红圈练完了《' + title + '》，' + r.total + ' 步都点对了。';
    var dur = r.sec < 60 ? r.sec + ' 秒' : Math.floor(r.sec / 60) + ' 分 ' + (r.sec % 60) + ' 秒';
    var ft = Math.min(r.firstTry, r.total);
    var msg = head + '（' + (ft > 0 ? '一次就点对 ' + ft + ' 步，' : '') + '用了 ' + dur + '）'
      + (r.mode === 'blind' ? '下回在真手机上我自己来试试。' : '我再关掉红圈练一遍。') + '——来自「手把手卡片」';
    var status = $('tell-status');
    function copied(ok) {
      status.textContent = ok
        ? '已复制好啦！打开微信，在和孩子的聊天框里长按 → 点「粘贴」→ 发送。'
        : '没复制成功，可以直接截个屏发给孩子。';
    }
    function legacyCopy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = msg; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px';
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, msg.length);
        var ok = document.execCommand('copy'); document.body.removeChild(ta); copied(ok);
      } catch (e) { copied(false); }
    }
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (navigator.share && coarse) {
      navigator.share({ text: msg }).then(function(){ status.textContent = '已经发出去啦，孩子收到会很开心！'; })
        .catch(function(err){ if (!err || err.name !== 'AbortError') legacyCopy(); });
    } else if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(msg).then(function(){ copied(true); }, legacyCopy);
    } else {
      legacyCopy();
    }
  };
  $('btn-speak').onclick = () => { if (steps[idx]) speakStep(steps[idx], idx + 1); };
  window.addEventListener('resize', layout);
})();
</script>
</body>
</html>`;
}
