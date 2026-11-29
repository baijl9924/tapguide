/**
 * Shared phone-UI kit (status bar, WeChat-like tab bar, base CSS, photo assets) extracted from
 * render-real-screens.mjs so additional tutorial flows can be rendered without re-rendering the original 21.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(__dirname, 'assets');
const OUT_DIR = path.join(ROOT, 'public', 'screens');
const META_OUT = path.join(ROOT, 'src', 'data', 'generatedScreensMeta.ts');

fs.mkdirSync(OUT_DIR, { recursive: true });

function readAssetDataUrl(filename) {
  const full = path.join(ASSETS_DIR, filename);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing generated photo asset: ${full}`);
  }
  const buf = fs.readFileSync(full);
  const ext = path.extname(filename).toLowerCase();
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

const PHOTOS = {
  wallpaper: readAssetDataUrl('wallpaper.jpg'),
  hospitalBanner: readAssetDataUrl('hospital-banner.jpg'),
  mapCity: readAssetDataUrl('map-city.jpg'),
  daughter: readAssetDataUrl('avatar-daughter.jpg'),
  mom: readAssetDataUrl('avatar-mom.jpg'),
  dad: readAssetDataUrl('avatar-dad.jpg'),
  doctor: readAssetDataUrl('doctor-male.jpg'),
  doctorFemale: readAssetDataUrl('doctor-female.jpg'),
  veggies: readAssetDataUrl('avatar-veggies.jpg'),
  marketGate: readAssetDataUrl('chat-market-gate.jpg'),
  familyWidget: readAssetDataUrl('family-widget.jpg'),
  lotus: readAssetDataUrl('avatar-lotus.jpg'),
};

const BASE_CSS = `
* { box-sizing: border-box; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }
html, body {
  width: 390px; height: 844px; overflow: hidden;
  font-family: "PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif;
  background: #EDEDED; color: #191919;
}
.phone { position: relative; width: 390px; height: 844px; display: flex; flex-direction: column; overflow: hidden; }
.status-bar {
  height: 48px; padding: 14px 22px 0; display: flex; align-items: center; justify-content: space-between;
  font-size: 15px; font-weight: 700; flex-shrink: 0; z-index: 10; position: relative;
}
.status-island {
  position: absolute; left: 50%; top: 10px; transform: translateX(-50%);
  background: #0B0B0C; color: rgba(255,255,255,0.78); border-radius: 999px;
  padding: 4px 13px; font-size: 10px; font-weight: 600; letter-spacing: 0.4px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.22);
}
.status-right { display: flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 700; }
.home-ind {
  position: absolute; bottom: 7px; left: 50%; transform: translateX(-50%);
  width: 134px; height: 5px; border-radius: 999px; background: rgba(0,0,0,0.3); z-index: 40;
}
.home-ind.light { background: rgba(255,255,255,0.78); }
.wx-nav {
  height: 44px; padding: 0 16px; display: flex; align-items: center; justify-content: space-between;
  background: #EDEDED; border-bottom: 0.5px solid rgba(0,0,0,0.08); flex-shrink: 0;
}
.wx-nav.white { background: #FFFFFF; }
.wx-nav-title { font-size: 17px; font-weight: 600; color: #191919; }
.wx-tabs {
  height: 82px; padding-bottom: 20px; background: #F7F7F7; border-top: 0.5px solid rgba(0,0,0,0.09);
  display: grid; grid-template-columns: repeat(4, 1fr); align-items: center; flex-shrink: 0;
}
.wx-tab { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; height: 56px; font-size: 10.5px; color: #191919; font-weight: 500; }
.wx-tab.active { color: #07C160; font-weight: 600; }
.wx-row {
  display: flex; align-items: center; padding: 11px 16px; background: #FFFFFF; gap: 12px; position: relative;
}
.wx-row + .wx-row::before {
  content: ""; position: absolute; top: 0; left: 60px; right: 0; height: 0.5px; background: #EAEAEA;
}
.wx-row.chat-row + .wx-row.chat-row::before { left: 76px; }
.wx-row.full-sep + .wx-row::before { left: 16px; }
.wx-group { background: #FFFFFF; margin-top: 8px; }
.wx-chevron { margin-left: auto; color: #C2C2C2; font-size: 18px; font-weight: 400; }
.avatar { width: 48px; height: 48px; border-radius: 7px; object-fit: cover; flex-shrink: 0; }
.badge-dot {
  position: absolute; top: -5px; right: -5px; min-width: 18px; height: 18px; padding: 0 5px;
  border-radius: 999px; background: #FA5151; color: #fff; font-size: 11px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 3px rgba(250,81,81,0.4);
}
.mini-capsule {
  display: inline-flex; align-items: center; gap: 8px; height: 30px; padding: 0 11px;
  border-radius: 999px; border: 0.5px solid rgba(0,0,0,0.14); background: rgba(255,255,255,0.78);
  font-size: 13px; font-weight: 700; color: #111;
}
.mini-capsule.dark { border-color: rgba(255,255,255,0.28); background: rgba(0,0,0,0.26); color: #fff; backdrop-filter: blur(8px); }
.ios-switch { width: 48px; height: 28px; border-radius: 999px; padding: 2px; display: flex; align-items: center; flex-shrink: 0; }
.ios-switch.on { background: #34C759; justify-content: flex-end; }
.ios-switch.off { background: #E5E5EA; justify-content: flex-start; }
.ios-switch > span { width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.18); }
`;

function statusBar(lightText = false, bg = 'transparent') {
  const ink = lightText ? '#FFFFFF' : '#111111';
  const battFill = lightText ? '#FFFFFF' : '#111111';
  return `
  <div class="status-bar" style="color:${ink};background:${bg};">
    <span style="letter-spacing:-0.3px;">09:41</span>
    <span class="status-island">模拟练习</span>
    <span class="status-right">
      <svg width="16" height="11" viewBox="0 0 16 11" fill="${ink}"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.3" y="5" width="3" height="6" rx="1"/><rect x="8.6" y="2.5" width="3" height="8.5" rx="1"/><rect x="13" y="0" width="3" height="11" rx="1"/></svg>
      <span>5G</span>
      <svg width="26" height="13" viewBox="0 0 26 13" fill="none">
        <rect x="0.8" y="0.8" width="21.4" height="11.4" rx="3" stroke="${ink}" stroke-opacity="0.65" stroke-width="1.2"/>
        <rect x="2.6" y="2.6" width="16.2" height="7.8" rx="1.5" fill="${battFill}"/>
        <rect x="23.4" y="4.2" width="1.8" height="4.6" rx="0.9" fill="${ink}" fill-opacity="0.65"/>
      </svg>
    </span>
  </div>`;
}

const MUTE_ICON = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#C5C5C5" stroke-width="2"><path d="M18.36 6.64A9 9 0 0 1 20.77 15"/><path d="M6.16 6.16a9 9 0 1 0 12.68 12.68"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`;

function wxTabBar(activeIdx, targetTabIdx = null) {
  const tabs = [
    { label: '微聊', svg: '<path d="M12 3C6.8 3 2.5 6.6 2.5 11c0 2.3 1.2 4.4 3.1 5.8L4.7 20l3.5-1.5c1.2.3 2.5.5 3.8.5 5.2 0 9.5-3.6 9.5-8S17.2 3 12 3z"/>' },
    { label: '通讯录', svg: '<path d="M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19"/><circle cx="10" cy="7.5" r="3.2"/><path d="M18 8h3m-1.5-1.5v3"/>' },
    { label: '发现', svg: '<circle cx="12" cy="12" r="8.5"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/>' },
    { label: '我', svg: '<path d="M19 20v-1.8a4.2 4.2 0 0 0-4.2-4.2H9.2A4.2 4.2 0 0 0 5 18.2V20"/><circle cx="12" cy="7.5" r="3.6"/>' },
  ];
  return `
  <div class="wx-tabs">
    ${tabs
      .map((t, idx) => {
        const isAct = idx === activeIdx;
        const isTgt = idx === targetTabIdx;
        const col = isAct ? '#07C160' : '#191919';
        return `<div class="wx-tab ${isAct ? 'active' : ''}" ${isTgt ? 'data-target="circle"' : ''}>
          <div style="position:relative;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="${isAct && idx === 0 ? '#07C160' : 'none'}" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${t.svg}</svg>
            ${idx === 2 ? '<span style="position:absolute;top:-1px;right:-3px;width:8px;height:8px;border-radius:50%;background:#FA5151;"></span>' : ''}
          </div>
          <span>${t.label}</span>
        </div>`;
      })
      .join('')}
  </div>`;
}

export { PHOTOS, BASE_CSS, statusBar, wxTabBar, MUTE_ICON, ROOT, OUT_DIR, chromium, fs, path };

