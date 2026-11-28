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
 * Generates a 100% self-contained, zero-dependency offline interactive HTML practice page.
 * Embeds images, child dialect voice recordings (Base64), normalized coordinates,
 * forgiving hit detection, 3-miss pointing-hand escalation, Web Audio chimes,
 * Chinese TTS fallback, and auto-demo mode.
 */
export function generateOfflineHtml(tutorial: Tutorial): string {
  const safeTitle = escapeHtml(tutorial.title);
  const safeSubtitle = escapeHtml(
    tutorial.subtitle || '点红圈跟着练，点错了也不会扣费，放心试！',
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
    --bg: #FAF6F0;
    --ink: #1C1917;
    --accent: #E0533C;
    --red: #EF4444;
    --green: #16A34A;
    --stage: #151311;
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; user-select: none; }
  html, body { margin: 0; padding: 0; height: 100%; background: var(--bg); color: var(--ink); font-family: "PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", system-ui, sans-serif; overflow: hidden; }
  .screen { position: fixed; inset: 0; display: none; flex-direction: column; }
  .screen.active { display: flex; }

  /* Intro & Done screens */
  .center-card { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; text-align: center; max-width: 520px; margin: 0 auto; width: 100%; }
  .badge { display: inline-block; background: #FEE2E2; color: #B91C1C; font-weight: 700; padding: 8px 18px; border-radius: 999px; font-size: 18px; margin-bottom: 18px; }
  h1 { font-size: 36px; line-height: 1.25; margin: 0 0 14px; font-weight: 800; }
  .sub { font-size: 22px; color: #57534E; line-height: 1.5; margin: 0 0 28px; }
  .btn-primary { width: 100%; min-height: 68px; border: none; border-radius: 20px; background: var(--accent); color: #fff; font-size: 26px; font-weight: 800; cursor: pointer; box-shadow: 0 10px 24px rgba(224,83,60,0.28); margin-bottom: 14px; }
  .btn-primary:active { transform: scale(0.98); }
  .btn-secondary { width: 100%; min-height: 58px; border: 2px solid #D6CCC2; border-radius: 18px; background: #fff; color: var(--ink); font-size: 22px; font-weight: 700; cursor: pointer; margin-bottom: 12px; }
  .safe-note { font-size: 17px; color: #78716C; margin-top: 10px; }

  /* Practice Screen */
  .topbar { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: #1C1917; color: #FAF6F0; flex-shrink: 0; gap: 8px; }
  .top-btn { min-height: 44px; padding: 0 14px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.25); background: rgba(255,255,255,0.1); color: #fff; font-size: 17px; font-weight: 700; cursor: pointer; }
  .step-pill { font-size: 20px; font-weight: 800; color: #FDE68A; }
  .stage { position: relative; flex: 1; background: var(--stage); overflow: hidden; touch-action: manipulation; cursor: pointer; }
  .stage img { position: absolute; pointer-events: none; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.45); }
  .ring { position: absolute; border-radius: 50%; border: 5px solid var(--red); background: rgba(239,68,68,0.16); transform: translate(-50%, -50%); pointer-events: none; box-shadow: 0 0 0 0 rgba(239,68,68,0.65); animation: breathe 1.6s ease-in-out infinite; }
  .ring.alert { border-width: 7px; background: rgba(239,68,68,0.28); animation: alertPulse 0.45s ease-in-out 2; }
  .ring.ok { border-color: var(--green); background: rgba(22,163,74,0.28); animation: none; }
  .finger-hint { position: absolute; transform: translate(-50%, 10px); pointer-events: none; font-size: 40px; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.5)); animation: bounceUp 0.9s ease-in-out infinite; display: none; white-space: nowrap; }
  .finger-hint span { display: inline-block; background: #DC2626; color: #fff; font-size: 20px; font-weight: 800; padding: 4px 12px; border-radius: 999px; vertical-align: middle; margin-left: 4px; }
  .toast { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); padding: 10px 22px; border-radius: 999px; font-size: 22px; font-weight: 800; color: #fff; pointer-events: none; opacity: 0; transition: opacity 0.2s; z-index: 20; white-space: nowrap; }
  .toast.show { opacity: 1; }
  .toast.ok { background: var(--green); }
  .toast.warn { background: #EA580C; }
  .miss-dot { position: absolute; width: 44px; height: 44px; border-radius: 50%; border: 4px solid #FDBA74; transform: translate(-50%, -50%); pointer-events: none; animation: ripple 0.55s ease-out forwards; }

  /* Bottom Elder Prompt */
  .bottom { background: #FFFDF9; border-top: 3px solid #E7DDD0; padding: 14px 16px calc(14px + env(safe-area-inset-bottom)); flex-shrink: 0; }
  .prompt-row { display: flex; align-items: center; gap: 12px; max-width: 720px; margin: 0 auto; }
  .speak-btn { flex-shrink: 0; width: 64px; height: 64px; border-radius: 18px; border: none; background: #FEE2E2; color: #B91C1C; font-size: 28px; font-weight: 800; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1; }
  .speak-btn small { font-size: 13px; margin-top: 4px; }
  .prompt-text { flex: 1; font-size: 28px; line-height: 1.35; font-weight: 800; color: var(--ink); word-break: break-word; }
  .prompt-text.xl { font-size: 34px; }
  .demo-bar { background: #FEF3C7; color: #92400E; text-align: center; padding: 8px; font-size: 19px; font-weight: 800; display: none; }
  .demo-bar.show { display: block; }

  @keyframes breathe {
    0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.65); transform: translate(-50%, -50%) scale(1); }
    50% { box-shadow: 0 0 0 18px rgba(239,68,68,0); transform: translate(-50%, -50%) scale(1.06); }
  }
  @keyframes alertPulse {
    0%, 100% { transform: translate(-50%, -50%) scale(1); }
    50% { transform: translate(-50%, -50%) scale(1.24); }
  }
  @keyframes bounceUp {
    0%, 100% { transform: translate(-50%, 14px); }
    50% { transform: translate(-50%, 2px); }
  }
  @keyframes ripple {
    0% { opacity: 1; transform: translate(-50%, -50%) scale(0.5); }
    100% { opacity: 0; transform: translate(-50%, -50%) scale(1.8); }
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
      <button id="btn-demo" class="btn-secondary">先看一遍怎么点</button>
      <div class="safe-note">共 <strong id="intro-count">0</strong> 步 · 模拟练习放心点，不会扣费</div>
    </div>
  </section>

  <section id="s-practice" class="screen">
    <div class="topbar">
      <button id="btn-home" class="top-btn">首页</button>
      <div id="step-pill" class="step-pill">第 1 步 / 共 1 步</div>
      <div>
        <button id="btn-font" class="top-btn">特大字</button>
      </div>
    </div>
    <div id="demo-bar" class="demo-bar">正在演示每一步怎么点… 看完就能自己练</div>
    <div id="stage" class="stage">
      <img id="stage-img" alt="演练画面" />
      <div id="ring" class="ring"></div>
      <div id="finger" class="finger-hint">👆<span>点这里</span></div>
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
      <div style="font-size:72px;margin-bottom:10px;">🎉</div>
      <h1>学会啦！您真棒！</h1>
      <p id="done-stat" class="sub"></p>
      <button id="btn-retry" class="btn-primary">再练一遍（巩固记忆）</button>
      <button id="btn-done-home" class="btn-secondary">回到封面</button>
      <div class="safe-note">这是模拟练习，回到真手机上按刚才的位置点就行！</div>
    </div>
  </section>

<script>
(function(){
  const DATA = ${embeddedPayload};
  const steps = DATA.steps || [];
  let idx = 0, wrong = 0, firstTry = 0, startTs = 0, locked = false, demoTimer = null, isDemo = false, xlFont = false;
  let rect = { x: 0, y: 0, w: 0, h: 0 };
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
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
  }

  function chime(ok) {
    try {
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const notes = ok ? [523.25, 659.25, 783.99] : [300, 240];
      notes.forEach((f, i) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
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
    if (currentAudio) { try { currentAudio.pause(); } catch (e) {} currentAudio = null; }
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
  }

  function speakStep(step, stepNum) {
    stopVoice();
    if (step.audioDataUrl) {
      try {
        currentAudio = new Audio(step.audioDataUrl);
        currentAudio.play().catch(function(){ speakTts('第' + stepNum + '步，' + step.text); });
        return;
      } catch (e) {}
    }
    speakTts('第' + stepNum + '步，' + step.text);
  }

  function speakTts(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.rate = 0.82;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function layout() {
    const step = steps[idx];
    if (!step) return;
    const stage = $('stage');
    const cw = stage.clientWidth, ch = stage.clientHeight;
    const img = $('stage-img');
    const iw = img.naturalWidth || step.imageWidth || 540;
    const ih = img.naturalHeight || step.imageHeight || 960;
    const pad = 12;
    const aw = Math.max(10, cw - pad * 2), ah = Math.max(10, ch - pad * 2);
    let w, h;
    if (iw / ih > aw / ah) { w = aw; h = aw / (iw / ih); } else { h = ah; w = ah * (iw / ih); }
    const x = (cw - w) / 2, y = (ch - h) / 2;
    rect = { x, y, w, h };
    img.style.left = x + 'px'; img.style.top = y + 'px'; img.style.width = w + 'px'; img.style.height = h + 'px';
    const cx = x + step.target.x * w, cy = y + step.target.y * h;
    const r = Math.max(22, step.target.r * Math.min(w, h));
    const ring = $('ring');
    ring.style.left = cx + 'px'; ring.style.top = cy + 'px'; ring.style.width = (r * 2) + 'px'; ring.style.height = (r * 2) + 'px';
    const finger = $('finger');
    finger.style.left = cx + 'px'; finger.style.top = (cy + r) + 'px';
  }

  function showToast(text, ok) {
    const t = $('toast');
    t.textContent = text;
    t.className = 'toast show ' + (ok ? 'ok' : 'warn');
    setTimeout(() => { t.classList.remove('show'); }, 1100);
  }

  function renderStep() {
    const step = steps[idx];
    if (!step) return;
    wrong = 0; locked = false;
    $('step-pill').textContent = '第 ' + (idx + 1) + ' 步 / 共 ' + steps.length + ' 步';
    $('prompt-text').textContent = '第 ' + (idx + 1) + ' 步：' + step.text;
    $('ring').className = 'ring';
    $('finger').style.display = isDemo ? 'block' : 'none';
    $('demo-bar').classList.toggle('show', isDemo);
    const img = $('stage-img');
    img.onload = layout;
    img.src = step.imageDataUrl;
    requestAnimationFrame(layout);
    speakStep(step, idx + 1);
  }

  function startPractice() {
    unlockAudio();
    clearTimeout(demoTimer);
    isDemo = false; idx = 0; firstTry = 0; startTs = Date.now();
    show('s-practice');
    renderStep();
  }

  function startDemo() {
    unlockAudio();
    clearTimeout(demoTimer);
    isDemo = true; idx = 0;
    show('s-practice');
    function nextDemo() {
      renderStep();
      demoTimer = setTimeout(() => {
        idx++;
        if (idx >= steps.length) {
          isDemo = false;
          stopVoice();
          show('s-intro');
        } else {
          nextDemo();
        }
      }, 2800);
    }
    nextDemo();
  }

  $('stage').addEventListener('pointerdown', function(e) {
    if (locked || isDemo || !steps[idx]) return;
    const box = $('stage').getBoundingClientRect();
    const px = e.clientX - box.left, py = e.clientY - box.top;
    const step = steps[idx];
    const cx = rect.x + step.target.x * rect.w;
    const cy = rect.y + step.target.y * rect.h;
    const r = Math.max(28, step.target.r * Math.min(rect.w, rect.h) * 1.2);
    const dist = Math.hypot(px - cx, py - cy);
    if (dist <= r) {
      locked = true;
      if (wrong === 0) firstTry++;
      $('ring').className = 'ring ok';
      $('finger').style.display = 'none';
      chime(true);
      showToast('对啦！真棒 ✓', true);
      setTimeout(() => {
        idx++;
        if (idx >= steps.length) {
          stopVoice();
          const sec = Math.max(1, Math.round((Date.now() - startTs) / 1000));
          $('done-stat').textContent = '完成全部 ' + steps.length + ' 步 · 一次点对 ' + firstTry + ' 步 · 用时 ' + sec + ' 秒';
          show('s-done');
          speakTts('学会啦，您真棒！');
        } else {
          renderStep();
        }
      }, 850);
    } else {
      wrong++;
      chime(false);
      const dot = document.createElement('div');
      dot.className = 'miss-dot';
      dot.style.left = px + 'px'; dot.style.top = py + 'px';
      $('stage').appendChild(dot);
      setTimeout(() => dot.remove(), 600);
      const ring = $('ring');
      ring.className = 'ring';
      void ring.offsetWidth;
      ring.className = 'ring alert';
      showToast(wrong >= 3 ? '看小手指这里，点红圈！' : '点亮着的红圈里面哦', false);
      if (wrong >= 3) $('finger').style.display = 'block';
      speakStep(step, idx + 1);
    }
  });

  $('btn-start').onclick = startPractice;
  $('btn-retry').onclick = startPractice;
  $('btn-demo').onclick = startDemo;
  $('btn-home').onclick = () => { clearTimeout(demoTimer); isDemo = false; stopVoice(); show('s-intro'); };
  $('btn-done-home').onclick = () => { stopVoice(); show('s-intro'); };
  $('btn-speak').onclick = () => { if (steps[idx]) speakStep(steps[idx], idx + 1); };
  $('btn-font').onclick = () => { xlFont = !xlFont; $('prompt-text').classList.toggle('xl', xlFont); $('btn-font').textContent = xlFont ? '标准字' : '特大字'; };
  window.addEventListener('resize', layout);
})();
</script>
</body>
</html>`;
}
