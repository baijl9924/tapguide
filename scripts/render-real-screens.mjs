/**
 * Renders 21 hyper-realistic native smartphone screenshots (390x844 @ 2x Retina -> 780x1688)
 * compositing 12 AI-generated candid photographs (family portraits, doctors, hospital building,
 * morning vegetable market, street corner snapshot, city street map, spring wallpaper, lotus)
 * inside dense, zero-void native mobile UI layouts.
 *
 * Simultaneously measures exact DOM bounding boxes of `[data-target]` elements to emit
 * `src/data/generatedScreensMeta.ts` with 0.0px coordinate misalignment, and also exports
 * a lightweight web avatar thumbnail `public/screens/avatar-mom-thumb.jpg` for the Hero quote card.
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

function chatListHtml({ targetDaughter = false, targetMeTab = false }) {
  return `
  <div class="phone" style="background:#EDEDED;">
    ${statusBar(false, '#EDEDED')}
    <div class="wx-nav" style="border-bottom:none;">
      <div style="width:44px"></div>
      <div class="wx-nav-title">微聊(3)</div>
      <div style="display:flex;gap:15px;align-items:center;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#191919" stroke-width="2"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#191919" stroke-width="2"><circle cx="12" cy="12" r="9.5"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
      </div>
    </div>

    <!-- Authentic WeChat Search Pill -->
    <div style="padding:2px 10px 8px;background:#EDEDED;">
      <div style="height:34px;border-radius:6px;background:#FFFFFF;display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;color:#A6A6A6;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#A6A6A6" stroke-width="2.1"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.5" y2="16.5"/></svg>
        搜索
      </div>
    </div>

    <div style="flex:1;background:#FFFFFF;overflow:hidden;">
      <!-- Row 1: 宝贝闺女 (Pinned, Real Daughter Portrait) -->
      <div class="wx-row chat-row" ${targetDaughter ? 'data-target="rect"' : ''} style="background:#F7F7F7;">
        <div style="position:relative;">
          <img class="avatar" src="${PHOTOS.daughter}" />
          <span class="badge-dot">${targetDaughter ? '2' : '1'}</span>
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:16px;font-weight:600;color:#111;">宝贝闺女</span>
            <span style="font-size:11.5px;color:#B2B2B2;">09:38</span>
          </div>
          <div style="margin-top:3px;font-size:13.5px;color:#7F7F7F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${targetDaughter ? '妈，你在哪呢？发个位置我开车接你！' : '妈，点右下角「我」把视频自动续费关掉'}
          </div>
        </div>
      </div>

      <!-- Row 2: 相亲相爱一家人 (4-Photo Real Family Collage!) -->
      <div class="wx-row chat-row" style="background:#F7F7F7;">
        <div style="width:48px;height:48px;border-radius:7px;background:#E5E7EB;padding:2.5px;display:grid;grid-template-columns:1fr 1fr;gap:2px;flex-shrink:0;">
          <img src="${PHOTOS.mom}" style="width:100%;height:100%;object-fit:cover;border-radius:2.5px;" />
          <img src="${PHOTOS.dad}" style="width:100%;height:100%;object-fit:cover;border-radius:2.5px;" />
          <img src="${PHOTOS.daughter}" style="width:100%;height:100%;object-fit:cover;border-radius:2.5px;" />
          <img src="${PHOTOS.lotus}" style="width:100%;height:100%;object-fit:cover;border-radius:2.5px;" />
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:16px;font-weight:500;">相亲相爱一家人 (6)</span>
            <span style="font-size:11.5px;color:#B2B2B2;">09:12</span>
          </div>
          <div style="margin-top:3px;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:13.5px;color:#7F7F7F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">大伯：[语音] 周末回家吃包饺子</span>
            ${MUTE_ICON}
          </div>
        </div>
      </div>

      <!-- Row 3: 支付扣费通知 -->
      <div class="wx-row chat-row">
        <div style="position:relative;">
          <div style="width:48px;height:48px;border-radius:7px;background:linear-gradient(145deg,#2AAE67,#07C160);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
          </div>
          <span class="badge-dot">1</span>
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:16px;font-weight:500;">支付扣费通知</span>
            <span style="font-size:11.5px;color:#B2B2B2;">昨天</span>
          </div>
          <div style="margin-top:3px;font-size:13.5px;color:#E5252A;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">自动续费扣款成功：极光影视月卡 ¥25.00</div>
        </div>
      </div>

      <!-- Row 4: 阳光小区买菜团购群 (Real Fresh Veggies Photo!) -->
      <div class="wx-row chat-row">
        <img class="avatar" src="${PHOTOS.veggies}" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:16px;font-weight:500;">阳光小区买菜团购群</span>
            <span style="font-size:11.5px;color:#B2B2B2;">昨天</span>
          </div>
          <div style="margin-top:3px;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:13.5px;color:#7F7F7F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">团长：今早新鲜散养土鸡蛋到了，速拿</span>
            ${MUTE_ICON}
          </div>
        </div>
      </div>

      <!-- Row 5: 老伴儿 (Real Dad Park Portrait!) -->
      <div class="wx-row chat-row">
        <img class="avatar" src="${PHOTOS.dad}" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:16px;font-weight:500;">老伴儿</span>
            <span style="font-size:11.5px;color:#B2B2B2;">昨天</span>
          </div>
          <div style="margin-top:3px;font-size:13.5px;color:#7F7F7F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">晚上熬小米粥，顺路买一把青菜</div>
        </div>
      </div>

      <!-- Row 6: 市第一人民医院服务号 (Real Hospital Photo!) -->
      <div class="wx-row chat-row">
        <img class="avatar" src="${PHOTOS.hospitalBanner}" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:16px;font-weight:500;">市第一人民医院服务号</span>
            <span style="font-size:11.5px;color:#B2B2B2;">周四</span>
          </div>
          <div style="margin-top:3px;font-size:13.5px;color:#7F7F7F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">秋季老年人免费体检预约已开放</div>
        </div>
      </div>

      <!-- Row 7: 夕阳红健身姐妹群 (Real Lotus Photo!) -->
      <div class="wx-row chat-row">
        <img class="avatar" src="${PHOTOS.lotus}" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:16px;font-weight:500;">夕阳红健身姐妹群 (18)</span>
            <span style="font-size:11.5px;color:#B2B2B2;">周三</span>
          </div>
          <div style="margin-top:3px;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:13.5px;color:#7F7F7F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">王姐：[图片] 今晚七点南门广场集合</span>
            ${MUTE_ICON}
          </div>
        </div>
      </div>

      <!-- Row 8: 快递驿站通知 -->
      <div class="wx-row chat-row">
        <div style="width:48px;height:48px;border-radius:7px;background:linear-gradient(145deg,#FB923C,#EA580C);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:16px;font-weight:500;">阳光小区快递驿站</span>
            <span style="font-size:11.5px;color:#B2B2B2;">周二</span>
          </div>
          <div style="margin-top:3px;font-size:13.5px;color:#7F7F7F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">您的包裹已入库，取件码 3-2-108</div>
        </div>
      </div>

      <!-- Row 9: 社区健康科普 -->
      <div class="wx-row chat-row">
        <img class="avatar" src="${PHOTOS.doctor}" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:16px;font-weight:500;">家庭医生张主任</span>
            <span style="font-size:11.5px;color:#B2B2B2;">11月20日</span>
          </div>
          <div style="margin-top:3px;font-size:13.5px;color:#7F7F7F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">阿姨，天冷了降压药记得每天按时吃</div>
        </div>
      </div>
    </div>
    ${wxTabBar(0, targetMeTab ? 3 : null)}
    <div class="home-ind"></div>
  </div>`;
}

function richChatHistory(compact = false) {
  return `
  <div style="text-align:center;font-size:11.5px;color:#999;">上午 09:32</div>

  <!-- Mom sent an authentic smartphone photo of the sunny neighborhood market gate! -->
  <div style="display:flex;align-items:flex-start;justify-content:flex-end;gap:9px;">
    <div style="border-radius:8px;overflow:hidden;width:${compact ? '156px' : '188px'};box-shadow:0 2px 6px rgba(0,0,0,0.09);border:0.5px solid rgba(0,0,0,0.06);">
      <img src="${PHOTOS.marketGate}" style="display:block;width:100%;height:${compact ? '110px' : '132px'};object-fit:cover;" />
    </div>
    <img src="${PHOTOS.mom}" style="width:40px;height:40px;border-radius:6px;object-fit:cover;flex-shrink:0;" />
  </div>

  <div style="display:flex;align-items:flex-start;gap:9px;">
    <img src="${PHOTOS.daughter}" style="width:40px;height:40px;border-radius:6px;object-fit:cover;flex-shrink:0;" />
    <div style="background:#FFFFFF;padding:10px 13px;border-radius:6px;max-width:246px;font-size:15px;line-height:1.48;color:#111;box-shadow:0 1px 2px rgba(0,0,0,0.04);">
      妈，菜市场门口车太多不好认，你把定位发给我，我直接导航过去接你！
    </div>
  </div>

  ${
    compact
      ? ''
      : `
  <div style="display:flex;align-items:flex-start;gap:9px;">
    <img src="${PHOTOS.daughter}" style="width:40px;height:40px;border-radius:6px;object-fit:cover;flex-shrink:0;" />
    <div style="display:flex;align-items:center;gap:8px;">
      <div style="background:#FFFFFF;padding:9px 13px;border-radius:6px;width:128px;display:flex;align-items:center;gap:8px;font-size:14.5px;color:#111;box-shadow:0 1px 2px rgba(0,0,0,0.04);">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2"><path d="M5 10a5 5 0 0 1 0 4"/><path d="M9 7a9 9 0 0 1 0 10"/><path d="M13 4a13 13 0 0 1 0 16"/></svg>
        <span>6&quot;</span>
      </div>
      <span style="width:7px;height:7px;border-radius:50%;background:#FA5151;"></span>
    </div>
  </div>`
  }

  <div style="display:flex;align-items:flex-start;justify-content:flex-end;gap:9px;">
    <div style="background:#95EC69;padding:10px 13px;border-radius:6px;max-width:230px;font-size:15px;line-height:1.45;color:#111;">
      好嘞，我马上把位置发给你
    </div>
    <img src="${PHOTOS.mom}" style="width:40px;height:40px;border-radius:6px;object-fit:cover;flex-shrink:0;" />
  </div>`;
}

function doctorScheduleCards() {
  return `
  <div style="background:#FFFFFF;padding:10px 12px 13px;display:grid;grid-template-columns:repeat(5,1fr);gap:6px;text-align:center;border-bottom:0.5px solid #EAEAEA;">
    <div style="padding:7px 0;border-radius:10px;background:#F8FAFC;color:#94A3B8;">
      <div style="font-size:11px;">今天</div><div style="font-size:14px;font-weight:700;margin:2px 0;">28</div><div style="font-size:10.5px;">已满</div>
    </div>
    <div style="padding:7px 0;border-radius:10px;background:#0F766E;color:#FFFFFF;box-shadow:0 3px 10px rgba(15,118,110,0.28);">
      <div style="font-size:11px;">明天</div><div style="font-size:14px;font-weight:800;margin:2px 0;">29</div><div style="font-size:10.5px;color:#CCFBF1;">有号</div>
    </div>
    ${[
      ['周一', '30'],
      ['周二', '01'],
      ['周三', '02'],
    ]
      .map(
        ([w, d]) => `
      <div style="padding:7px 0;border-radius:10px;background:#F8FAFC;color:#334155;">
        <div style="font-size:11px;color:#64748B;">${w}</div><div style="font-size:14px;font-weight:700;margin:2px 0;">${d}</div><div style="font-size:10.5px;color:#0F766E;">有号</div>
      </div>`,
      )
      .join('')}
  </div>

  <div style="padding:12px 14px;display:flex;flex-direction:column;gap:11px;">
    <div style="display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:700;color:#475569;">
      <span>11 月 29 日（明天）· 上午门诊</span>
      <span style="font-size:11.5px;color:#0F766E;font-weight:600;">仅看有号 ✓</span>
    </div>

    <!-- Doctor 1: Dr. Zhang (Real Male Physician Portrait) -->
    <div style="background:#FFFFFF;border-radius:16px;padding:14px;box-shadow:0 2px 10px rgba(15,23,42,0.05);">
      <div style="display:flex;gap:12px;">
        <img src="${PHOTOS.doctor}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;flex-shrink:0;border:2px solid #CCFBF1;" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="font-size:17px;font-weight:800;color:#111;">张明</span>
            <span style="font-size:11.5px;color:#0F766E;background:#F0FDFA;padding:1px 7px;border-radius:4px;font-weight:600;">副主任医师</span>
            <span style="margin-left:auto;font-size:11.5px;color:#F59E0B;font-weight:700;">★ 4.9</span>
          </div>
          <div style="margin-top:4px;font-size:12.5px;color:#64748B;line-height:1.45;">擅长：中老年高血压、慢病调药及常见内科诊治，耐心细致。</div>
        </div>
      </div>
      <div style="margin-top:12px;padding-top:11px;border-top:0.5px solid #F1F5F9;display:flex;align-items:center;justify-content:space-between;">
        <div>
          <span style="font-size:12px;color:#64748B;">医事服务费 </span>
          <span style="font-size:17px;font-weight:800;color:#DC2626;">¥15</span>
          <span style="font-size:11px;color:#059669;background:#ECFDF5;padding:1px 5px;border-radius:4px;margin-left:4px;">医保报销</span>
        </div>
        <div data-target="rect" style="background:linear-gradient(135deg,#0F766E,#0D9488);color:#fff;padding:8px 18px;border-radius:999px;font-size:14px;font-weight:700;box-shadow:0 3px 10px rgba(15,118,110,0.28);">
          余 6 · 挂号
        </div>
      </div>
    </div>

    <!-- Doctor 2: Dr. Li Fang (REAL Female Chief Physician Portrait!) -->
    <div style="background:#FFFFFF;border-radius:16px;padding:14px;box-shadow:0 2px 10px rgba(15,23,42,0.04);">
      <div style="display:flex;gap:12px;">
        <img src="${PHOTOS.doctorFemale}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;flex-shrink:0;border:2px solid #E2E8F0;" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="font-size:17px;font-weight:800;color:#1E293B;">李芳</span>
            <span style="font-size:11.5px;color:#475569;background:#F1F5F9;padding:1px 7px;border-radius:4px;font-weight:600;">主任医师</span>
            <span style="margin-left:auto;font-size:11.5px;color:#F59E0B;font-weight:700;">★ 5.0</span>
          </div>
          <div style="margin-top:4px;font-size:12.5px;color:#64748B;line-height:1.45;">擅长：心脑血管综合门诊、疑难慢性病复查与老年健康评估。</div>
        </div>
      </div>
      <div style="margin-top:12px;padding-top:11px;border-top:0.5px solid #F1F5F9;display:flex;align-items:center;justify-content:space-between;">
        <div>
          <span style="font-size:12px;color:#64748B;">医事服务费 </span>
          <span style="font-size:16px;font-weight:700;color:#64748B;">¥25</span>
        </div>
        <div style="background:#E2E8F0;color:#94A3B8;padding:8px 18px;border-radius:999px;font-size:13.5px;font-weight:700;">已约满</div>
      </div>
    </div>

    <!-- Afternoon schedule & Senior Priority Card -->
    <div style="margin-top:2px;font-size:13px;font-weight:700;color:#475569;">11 月 29 日（明天）· 下午门诊</div>
    <div style="background:#FFFFFF;border-radius:16px;padding:14px;box-shadow:0 2px 10px rgba(15,23,42,0.04);display:flex;align-items:center;justify-content:space-between;gap:12px;">
      <div style="display:flex;align-items:center;gap:11px;">
        <div style="width:46px;height:46px;border-radius:50%;background:#F0FDFA;border:1.5px solid #99F6E4;color:#0F766E;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0F766E" stroke-width="2.1"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
        </div>
        <div>
          <div style="font-size:15px;font-weight:700;color:#1E293B;">普通内科 · 下午便民号</div>
          <div style="margin-top:3px;font-size:12px;color:#64748B;">13:30 - 17:00 出诊 · 65岁以上老人优先叫号</div>
        </div>
      </div>
      <span style="font-size:12.5px;color:#0F766E;font-weight:700;white-space:nowrap;">余 12 号 ›</span>
    </div>
  </div>`;
}

/* ============================================================================
 * Define all 21 Hyper-Realistic Real-Flow Screens
 * ========================================================================== */
const SCREENS = [
  /* ---------- FLOW 1: 教妈妈关掉自动续费 (6 Steps) ---------- */
  {
    id: 'autopay-01',
    html: chatListHtml({ targetMeTab: true }),
  },
  {
    id: 'autopay-02',
    html: `
    <div class="phone" style="background:#EDEDED;">
      ${statusBar(false, '#FFFFFF')}
      <div style="background:#FFFFFF;padding:18px 20px 26px;display:flex;align-items:center;gap:16px;">
        <img src="${PHOTOS.mom}" style="width:66px;height:66px;border-radius:10px;object-fit:cover;flex-shrink:0;box-shadow:0 2px 6px rgba(0,0,0,0.08);" />
        <div style="flex:1;min-width:0;">
          <div style="font-size:21px;font-weight:700;color:#111;">花开富贵</div>
          <div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;font-size:13.5px;color:#7F7F7F;">
            <span>微聊号：wang_1968_demo</span>
            <span style="display:inline-flex;align-items:center;gap:10px;color:#888;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#888" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="3" height="3"/><rect x="19" y="19" width="2" height="2"/></svg>
              <span style="font-size:18px;color:#B2B2B2;">›</span>
            </span>
          </div>
          <div style="margin-top:10px;display:flex;align-items:center;gap:8px;">
            <span style="display:inline-flex;align-items:center;gap:4px;border:1px solid #E5E7EB;border-radius:999px;padding:3px 10px;font-size:12px;color:#555;">＋ 状态</span>
            <span style="display:inline-flex;align-items:center;gap:4px;border:1px solid #E5E7EB;border-radius:999px;padding:3px 9px;font-size:12px;color:#555;">
              <img src="${PHOTOS.daughter}" style="width:15px;height:15px;border-radius:50%;object-fit:cover;" />
              <img src="${PHOTOS.dad}" style="width:15px;height:15px;border-radius:50%;object-fit:cover;margin-left:-6px;border:1px solid #fff;" />
              2 个朋友
            </span>
          </div>
        </div>
      </div>

      <div class="wx-group">
        <div class="wx-row" data-target="rect" style="padding:15px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:linear-gradient(145deg,#2AAE67,#07C160);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <span style="font-size:16.5px;font-weight:500;">服务</span>
          <span class="wx-chevron">›</span>
        </div>
      </div>

      <div class="wx-group">
        <div class="wx-row" style="padding:14px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#F59E0B;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><polygon points="12 2 15 9 22 9.5 17 14 18.5 21 12 17.5 5.5 21 7 14 2 9.5 9 9 12 2"/></svg></div>
          <span style="font-size:16px;">收藏</span><span class="wx-chevron">›</span>
        </div>
        <div class="wx-row" style="padding:12px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#3B82F6;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>
          <span style="font-size:16px;">朋友圈</span>
          <img src="${PHOTOS.familyWidget}" style="margin-left:auto;width:30px;height:30px;border-radius:4px;object-fit:cover;margin-right:4px;" />
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
        <div class="wx-row" style="padding:14px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#F97316;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><polygon points="5 3 19 12 5 21 5 3"/></svg></div>
          <span style="font-size:16px;">视频号</span><span class="wx-chevron">›</span>
        </div>
        <div class="wx-row" style="padding:14px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#10B981;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg></div>
          <span style="font-size:16px;">卡包</span><span class="wx-chevron">›</span>
        </div>
        <div class="wx-row" style="padding:14px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#FBBF24;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8"/></svg></div>
          <span style="font-size:16px;">表情</span><span class="wx-chevron">›</span>
        </div>
      </div>

      <div class="wx-group">
        <div class="wx-row" style="padding:14px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#2563EB;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></div>
          <span style="font-size:16px;">设置</span><span class="wx-chevron">›</span>
        </div>
      </div>

      <div style="flex:1"></div>
      ${wxTabBar(3)}
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'autopay-03',
    html: `
    <div class="phone" style="background:#EDEDED;">
      ${statusBar(false, '#EDEDED')}
      <div class="wx-nav">
        <span style="font-size:24px;color:#191919;">‹</span>
        <span class="wx-nav-title">服务</span>
        <span style="font-size:18px;font-weight:800;letter-spacing:1px;">···</span>
      </div>

      <div style="padding:10px 10px 0;flex:1;overflow:hidden;">
        <!-- Iconic Green Pay/Wallet Hero Card -->
        <div style="background:linear-gradient(155deg,#2AAE67 0%,#1E9D57 100%);border-radius:12px;height:136px;display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:12px;color:#fff;box-shadow:0 6px 18px rgba(31,157,88,0.22);">
          <div style="display:flex;flex-direction:column;align-items:center;gap:8px;border-right:0.5px solid rgba(255,255,255,0.24);padding:12px 0;">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3z"/><path d="M20 14v3m-6 3h6"/></svg>
            <span style="font-size:16px;font-weight:600;">收付款</span>
          </div>
          <div data-target="rect" style="display:flex;flex-direction:column;align-items:center;gap:5px;padding:12px 10px;border-radius:10px;">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2Z"/><path d="M16 14h.01"/><path d="M2 10h20"/></svg>
            <span style="font-size:16px;font-weight:700;">钱包</span>
            <span style="font-size:13px;color:rgba(255,255,255,0.9);font-weight:500;">¥328.40</span>
          </div>
        </div>

        <!-- Life Services Grid -->
        <div style="margin-top:9px;background:#FFFFFF;border-radius:12px;padding:14px 12px 18px;">
          <div style="font-size:12.5px;color:#7F7F7F;margin-bottom:14px;padding-left:6px;">生活服务</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);row-gap:18px;text-align:center;">
            ${[
              ['手机充值', '#2563EB', '<rect x="7" y="2" width="10" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>'],
              ['生活缴费', '#16A34A', '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'],
              ['医疗健康', '#0D9488', '<rect x="3" y="3" width="18" height="18" rx="4"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>'],
              ['城市服务', '#0284C7', '<path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>'],
              ['公益捐步', '#E11D48', '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>'],
              ['信用卡还款', '#D97706', '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>'],
            ]
              .map(
                ([name, col, p]) => `
              <div style="display:flex;flex-direction:column;align-items:center;gap:7px;">
                <div style="width:36px;height:36px;border-radius:10px;background:${col}15;display:flex;align-items:center;justify-content:center;">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>
                </div>
                <span style="font-size:13px;color:#191919;">${name}</span>
              </div>`,
              )
              .join('')}
          </div>
        </div>

        <!-- Transit Services -->
        <div style="margin-top:9px;background:#FFFFFF;border-radius:12px;padding:14px 12px 18px;">
          <div style="font-size:12.5px;color:#7F7F7F;margin-bottom:14px;padding-left:6px;">交通出行</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);text-align:center;">
            ${[
              ['公交乘车码', '#0284C7', '<rect x="4" y="4" width="16" height="14" rx="3"/><line x1="4" y1="11" x2="20" y2="11"/>'],
              ['叫车出行', '#EA580C', '<path d="M5 17h14v-5l-2-5H7l-2 5v5z"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/>'],
              ['火车票机票', '#16A34A', '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/>'],
            ]
              .map(
                ([name, col, p]) => `
              <div style="display:flex;flex-direction:column;align-items:center;gap:7px;">
                <div style="width:36px;height:36px;border-radius:10px;background:${col}15;display:flex;align-items:center;justify-content:center;">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2">${p}</svg>
                </div>
                <span style="font-size:13px;color:#191919;">${name}</span>
              </div>`,
              )
              .join('')}
          </div>
        </div>

        <!-- Shopping & Dining (peeking at bottom so screen looks complete & scrollable) -->
        <div style="margin-top:9px;background:#FFFFFF;border-radius:12px;padding:14px 12px 18px;">
          <div style="font-size:12.5px;color:#7F7F7F;margin-bottom:14px;padding-left:6px;">购物消费</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);text-align:center;">
            ${[
              ['买菜生鲜', '#16A34A', '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/>'],
              ['外卖团购', '#F59E0B', '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/>'],
              ['电影演出', '#DC2626', '<rect x="2" y="4" width="20" height="16" rx="2"/><line x1="8" y1="4" x2="8" y2="20"/>'],
            ]
              .map(
                ([name, col, p]) => `
              <div style="display:flex;flex-direction:column;align-items:center;gap:7px;">
                <div style="width:36px;height:36px;border-radius:10px;background:${col}15;display:flex;align-items:center;justify-content:center;">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2">${p}</svg>
                </div>
                <span style="font-size:13px;color:#191919;">${name}</span>
              </div>`,
              )
              .join('')}
          </div>
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'autopay-04',
    html: `
    <div class="phone" style="background:#EDEDED;">
      ${statusBar(false, '#EDEDED')}
      <div class="wx-nav">
        <span style="font-size:24px;color:#191919;">‹</span>
        <span class="wx-nav-title">钱包</span>
        <span style="font-size:14.5px;color:#191919;">账单</span>
      </div>

      <div class="wx-group" style="margin-top:0;">
        <div class="wx-row" style="padding:15px 16px;">
          <div style="width:28px;height:28px;border-radius:50%;background:linear-gradient(145deg,#FBBF24,#F59E0B);color:#fff;font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center;">¥</div>
          <span style="font-size:16px;font-weight:500;">零钱</span>
          <span style="margin-left:auto;font-size:16px;color:#191919;font-weight:600;margin-right:6px;">¥328.40</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
        <div class="wx-row" style="padding:15px 16px;">
          <div style="width:28px;height:28px;border-radius:50%;background:linear-gradient(145deg,#FACC15,#CA8A04);color:#fff;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center;">通</div>
          <span style="font-size:16px;">零钱通</span>
          <span style="margin-left:auto;font-size:13px;color:#7F7F7F;margin-right:6px;">收益率 1.85%</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
        <div class="wx-row" style="padding:15px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#2563EB;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg></div>
          <span style="font-size:16px;">银行卡</span>
          <span style="margin-left:auto;font-size:13.5px;color:#7F7F7F;margin-right:6px;">2 张 · 尾号 4821</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
      </div>

      <div class="wx-group">
        <div class="wx-row" style="padding:15px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#EC4899;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></div>
          <span style="font-size:16px;">亲属卡</span>
          <span style="margin-left:auto;font-size:13px;color:#7F7F7F;margin-right:6px;">女儿赠送</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
        <div class="wx-row" style="padding:15px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#07C160;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
          <span style="font-size:16px;">信用支付分</span>
          <span style="margin-left:auto;font-size:14px;color:#07C160;font-weight:600;margin-right:6px;">742 分</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
        <div class="wx-row" style="padding:15px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#0EA5E9;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 10h10M7 14h6"/></svg></div>
          <span style="font-size:16px;">身份信息</span>
          <span style="margin-left:auto;font-size:13px;color:#7F7F7F;margin-right:6px;">已完善</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
      </div>

      <div class="wx-group">
        <div class="wx-row" style="padding:15px 16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#10B981;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg></div>
          <span style="font-size:16px;">消费者保护</span>
          <span style="margin-left:auto;font-size:12.5px;color:#059669;margin-right:6px;">安全保障中</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
        <div class="wx-row" data-target="rect" style="padding:16px;">
          <div style="width:28px;height:28px;border-radius:7px;background:#3B82F6;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09"/></svg></div>
          <div style="flex:1;">
            <div style="font-size:16.5px;font-weight:600;color:#111;">支付设置</div>
            <div style="font-size:12px;color:#7F7F7F;margin-top:2px;">自动续费、免密支付在这里管理</div>
          </div>
          <span class="wx-chevron">›</span>
        </div>
      </div>

      <div style="margin-top:auto;padding-bottom:32px;text-align:center;font-size:12.5px;color:#576B95;">
        帮助中心 ｜ 客服中心 ｜ 账户安全险
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'autopay-05',
    html: `
    <div class="phone" style="background:#EDEDED;">
      ${statusBar(false, '#EDEDED')}
      <div class="wx-nav">
        <span style="font-size:24px;color:#191919;">‹</span>
        <span class="wx-nav-title">支付设置</span>
        <span style="width:24px;"></span>
      </div>

      <div class="wx-group" style="margin-top:0;">
        <div class="wx-row full-sep" style="padding:15px 16px;">
          <span style="font-size:16px;">实名认证</span>
          <span style="margin-left:auto;font-size:14px;color:#7F7F7F;margin-right:6px;">王*兰（已认证）</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
        <div class="wx-row full-sep" style="padding:15px 16px;">
          <span style="font-size:16px;">修改支付密码</span><span class="wx-chevron">›</span>
        </div>
        <div class="wx-row full-sep" style="padding:15px 16px;">
          <span style="font-size:16px;">忘记支付密码</span><span class="wx-chevron">›</span>
        </div>
        <div class="wx-row full-sep" style="padding:15px 16px;">
          <span style="font-size:16px;">指纹 / 面容支付</span>
          <span style="margin-left:auto;font-size:14px;color:#7F7F7F;margin-right:6px;">已开启</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
      </div>

      <div class="wx-group">
        <div class="wx-row full-sep" data-target="rect" style="padding:16px;">
          <span style="font-size:16.5px;font-weight:600;color:#111;">自动续费</span>
          <span style="margin-left:auto;background:#FEF2F2;color:#DC2626;font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;margin-right:6px;">1 项扣费中</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
        <div class="wx-row full-sep" style="padding:15px 16px;">
          <span style="font-size:16px;">免密支付</span>
          <span style="margin-left:auto;font-size:14px;color:#7F7F7F;margin-right:6px;">公交乘车码</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
        <div class="wx-row full-sep" style="padding:15px 16px;">
          <span style="font-size:16px;">扣费服务顺序</span>
          <span style="margin-left:auto;font-size:14px;color:#7F7F7F;margin-right:6px;">零钱优先</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
        <div class="wx-row full-sep" style="padding:15px 16px;">
          <span style="font-size:16px;">转账到账时间</span>
          <span style="margin-left:auto;font-size:14px;color:#7F7F7F;margin-right:6px;">实时到账</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
      </div>

      <div class="wx-group">
        <div class="wx-row full-sep" style="padding:15px 16px;">
          <span style="font-size:16px;">支付安全锁</span>
          <span style="margin-left:auto;font-size:14px;color:#07C160;margin-right:6px;">已保护</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
        <div class="wx-row full-sep" style="padding:15px 16px;">
          <span style="font-size:16px;">关怀模式大字播报</span>
          <span style="margin-left:auto;font-size:14px;color:#7F7F7F;margin-right:6px;">已开启</span>
          <span style="color:#C2C2C2;font-size:18px;">›</span>
        </div>
      </div>

      <div style="padding:14px 16px;font-size:12.5px;color:#7F7F7F;line-height:1.6;">
        您可以在「自动续费」中查看所有已签约的月卡会员，随时一键停止扣费。
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'autopay-06',
    html: `
    <div class="phone" style="background:#EDEDED;">
      ${statusBar(false, '#FFFFFF')}
      <div class="wx-nav white">
        <span style="font-size:24px;color:#191919;">‹</span>
        <span class="wx-nav-title">扣费服务详情</span>
        <span style="width:24px;"></span>
      </div>

      <div style="background:#FFFFFF;padding:26px 20px 22px;text-align:center;">
        <div style="width:60px;height:60px;margin:0 auto;border-radius:16px;background:linear-gradient(145deg,#FB923C,#DC2626);display:flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(220,38,38,0.22);">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="#fff"><polygon points="8 5 19 12 8 19 8 5"/></svg>
        </div>
        <div style="margin-top:13px;font-size:19px;font-weight:700;color:#111;">极光影视 · 黄金会员连续包月</div>
        <div style="margin-top:8px;display:inline-flex;align-items:center;gap:5px;background:#FEF2F2;color:#DC2626;font-size:12.5px;font-weight:700;padding:4px 12px;border-radius:999px;">
          <span style="width:6px;height:6px;border-radius:50%;background:#DC2626;"></span>
          自动扣费生效中
        </div>
      </div>

      <div style="background:#FFFFFF;margin-top:1px;padding:16px 20px;display:flex;flex-direction:column;gap:13px;font-size:14.5px;">
        <div style="display:flex;justify-content:space-between;"><span style="color:#7F7F7F;">扣费金额</span><span style="font-weight:700;color:#DC2626;">¥25.00 / 每月</span></div>
        <div style="display:flex;justify-content:space-between;"><span style="color:#7F7F7F;">签约账号</span><span>138****6629</span></div>
        <div style="display:flex;justify-content:space-between;"><span style="color:#7F7F7F;">下次预计扣款</span><span style="font-weight:600;">2026 年 12 月 15 日</span></div>
        <div style="display:flex;justify-content:space-between;"><span style="color:#7F7F7F;">扣款方式</span><span>零钱优先 ›</span></div>
        <div style="display:flex;justify-content:space-between;"><span style="color:#7F7F7F;">扣费说明</span><span>会员到期前 24 小时自动续期</span></div>
        <div style="padding-top:12px;border-top:0.5px solid #EFEFEF;display:flex;justify-content:space-between;">
          <span style="color:#7F7F7F;">历史扣费记录</span>
          <span style="color:#576B95;font-weight:500;">已扣 3 期（共 ¥75.00） ›</span>
        </div>
      </div>

      <div style="margin-top:16px;padding:0 16px;">
        <div data-target="rect" style="background:#FFFFFF;border-radius:12px;padding:16px;text-align:center;font-size:17px;font-weight:700;color:#FA5151;box-shadow:0 2px 8px rgba(0,0,0,0.04);">
          关闭扣费服务
        </div>
        <p style="margin-top:12px;text-align:center;font-size:12.5px;color:#7F7F7F;line-height:1.6;">
          关闭后将立即解除自动续费协议，下月起不再扣款，本月已付费权益仍可继续观看。
        </p>
      </div>

      <div style="margin-top:auto;padding-bottom:32px;text-align:center;font-size:12.5px;color:#576B95;">
        对扣费有疑问？申请客服核查
      </div>
      <div class="home-ind"></div>
    </div>`,
  },

  /* ---------- FLOW 2: 给家人发送当前位置 (5 Steps) ---------- */
  {
    id: 'location-01',
    html: chatListHtml({ targetDaughter: true }),
  },
  {
    id: 'location-02',
    html: `
    <div class="phone" style="background:#EDEDED;">
      ${statusBar(false, '#EDEDED')}
      <div class="wx-nav">
        <span style="font-size:24px;">‹</span>
        <span class="wx-nav-title">宝贝闺女</span>
        <span style="font-size:18px;font-weight:800;">···</span>
      </div>

      <div style="flex:1;padding:14px 13px;display:flex;flex-direction:column;gap:14px;overflow:hidden;">
        ${richChatHistory(false)}
      </div>

      <!-- Bottom Native Input Bar -->
      <div style="background:#F7F7F7;border-top:0.5px solid rgba(0,0,0,0.09);padding:10px 12px 32px;display:flex;align-items:center;gap:10px;">
        <div style="width:32px;height:32px;border-radius:50%;border:1.6px solid #191919;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#191919" stroke-width="2"><path d="M5 10a5 5 0 0 1 0 4"/><path d="M9 7a9 9 0 0 1 0 10"/></svg>
        </div>
        <div style="flex:1;height:40px;background:#FFFFFF;border-radius:6px;display:flex;align-items:center;padding:0 12px;font-size:15px;color:#999;">按住 说话</div>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#191919" stroke-width="1.8"><circle cx="12" cy="12" r="9.5"/><path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8"/><circle cx="9" cy="10" r="1" fill="#191919"/><circle cx="15" cy="10" r="1" fill="#191919"/></svg>
        <div data-target="circle" style="width:32px;height:32px;border-radius:50%;border:1.8px solid #191919;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#191919" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'location-03',
    html: `
    <div class="phone" style="background:#EDEDED;">
      ${statusBar(false, '#EDEDED')}
      <div class="wx-nav">
        <span style="font-size:24px;">‹</span>
        <span class="wx-nav-title">宝贝闺女</span>
        <span style="font-size:18px;font-weight:800;">···</span>
      </div>

      <div style="flex:1;padding:12px 13px;display:flex;flex-direction:column;gap:12px;overflow:hidden;">
        ${richChatHistory(true)}
      </div>

      <!-- Raised Input Bar -->
      <div style="background:#F7F7F7;border-top:0.5px solid rgba(0,0,0,0.09);padding:9px 12px;display:flex;align-items:center;gap:10px;">
        <div style="width:30px;height:30px;border-radius:50%;border:1.6px solid #191919;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#191919" stroke-width="2"><path d="M5 10a5 5 0 0 1 0 4"/><path d="M9 7a9 9 0 0 1 0 10"/></svg>
        </div>
        <div style="flex:1;height:38px;background:#FFFFFF;border-radius:6px;"></div>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#191919" stroke-width="1.8"><circle cx="12" cy="12" r="9.5"/><path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8"/><circle cx="9" cy="10" r="1" fill="#191919"/><circle cx="15" cy="10" r="1" fill="#191919"/></svg>
        <div style="width:30px;height:30px;border-radius:50%;border:1.8px solid #191919;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#191919" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </div>
      </div>

      <!-- 8-Tile Function Drawer -->
      <div style="background:#F6F6F6;border-top:0.5px solid rgba(0,0,0,0.06);padding:22px 20px 34px;">
        <div style="display:grid;grid-template-columns:repeat(4,1fr);row-gap:20px;column-gap:12px;">
          ${[
            ['相册', '#191919', false, '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>'],
            ['拍摄', '#191919', false, '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>'],
            ['视频通话', '#191919', false, '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>'],
            ['位置', '#07C160', true, '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>'],
            ['红包', '#FA5151', false, '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16"/><circle cx="12" cy="9" r="2.2"/>'],
            ['转账', '#F59E0B', false, '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>'],
            ['语音输入', '#191919', false, '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/>'],
            ['收藏', '#191919', false, '<polygon points="12 2 15 9 22 9.5 17 14 18.5 21 12 17.5 5.5 21 7 14 2 9.5 9 9 12 2"/>'],
          ]
            .map(
              ([label, col, isTarget, p]) => `
            <div style="display:flex;flex-direction:column;align-items:center;gap:6px;" ${isTarget ? 'data-target="circle"' : ''}>
              <div style="width:60px;height:60px;border-radius:15px;background:#FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,0.05);">
                <svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${p}</svg>
              </div>
              <span style="font-size:12px;color:${isTarget ? '#111' : '#666'};font-weight:${isTarget ? '600' : '400'};">${label}</span>
            </div>`,
            )
            .join('')}
        </div>
        <div style="margin-top:16px;display:flex;justify-content:center;gap:7px;">
          <span style="width:6px;height:6px;border-radius:50%;background:#666;"></span>
          <span style="width:6px;height:6px;border-radius:50%;background:#D1D5DB;"></span>
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'location-04',
    html: `
    <div class="phone" style="background:#EDEDED;">
      ${statusBar(false, '#EDEDED')}
      <div class="wx-nav"><span style="font-size:24px;">‹</span><span class="wx-nav-title">宝贝闺女</span><span style="font-size:18px;font-weight:800;">···</span></div>
      <div style="flex:1;padding:14px 13px;display:flex;flex-direction:column;gap:14px;">
        ${richChatHistory(false)}
      </div>

      <!-- Authentic Dimmed Backdrop + Bottom Action Sheet -->
      <div style="position:absolute;inset:0;background:rgba(0,0,0,0.48);display:flex;flex-direction:column;justify-content:flex-end;">
        <div style="background:#F3F3F3;border-radius:16px 16px 0 0;overflow:hidden;">
          <div data-target="rect" style="background:#FFFFFF;padding:19px 20px;text-align:center;border-bottom:0.5px solid #EAEAEA;">
            <div style="font-size:18px;font-weight:700;color:#111;">发送位置</div>
            <div style="font-size:12.5px;color:#07C160;margin-top:3px;">把我当前所在地址发给家人</div>
          </div>
          <div style="background:#FFFFFF;padding:18px 20px;text-align:center;font-size:17px;color:#191919;">
            共享实时位置
          </div>
          <div style="margin-top:8px;background:#FFFFFF;padding:17px 20px 36px;text-align:center;font-size:17px;color:#555;">
            取消
          </div>
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'location-05',
    html: `
    <div class="phone" style="background:#FFFFFF;">
      <!-- Full Photorealistic Top-Down Street & Park Map -->
      <div style="position:relative;height:492px;flex-shrink:0;overflow:hidden;">
        <img src="${PHOTOS.mapCity}" style="width:100%;height:100%;object-fit:cover;" />

        <!-- Subtle Authentic Map Road & Park Labels -->
        <div style="position:absolute;left:22px;top:174px;background:rgba(255,255,255,0.86);padding:2px 7px;border-radius:4px;font-size:10.5px;font-weight:700;color:#475569;box-shadow:0 1px 4px rgba(0,0,0,0.08);">建设大道</div>
        <div style="position:absolute;right:24px;top:292px;background:rgba(255,255,255,0.88);padding:2px 7px;border-radius:4px;font-size:10.5px;font-weight:700;color:#047857;box-shadow:0 1px 4px rgba(0,0,0,0.08);">阳光滨河公园</div>
        <div style="position:absolute;left:20px;bottom:52px;background:rgba(255,255,255,0.86);padding:2px 7px;border-radius:4px;font-size:10.5px;font-weight:600;color:#475569;">便民农贸市场</div>

        <!-- Top Status + Action Controls -->
        <div style="position:absolute;top:0;left:0;right:0;background:linear-gradient(180deg,rgba(255,255,255,0.88) 0%,rgba(255,255,255,0) 100%);padding-bottom:14px;">
          ${statusBar(false, 'transparent')}
          <div style="padding:4px 16px 0;display:flex;align-items:center;justify-content:space-between;">
            <div style="background:rgba(255,255,255,0.94);backdrop-filter:blur(8px);padding:7px 14px;border-radius:8px;font-size:15px;font-weight:600;color:#111;box-shadow:0 2px 8px rgba(0,0,0,0.1);">取消</div>
            <div data-target="rect" style="background:#07C160;padding:8px 20px;border-radius:8px;font-size:16px;font-weight:700;color:#FFFFFF;box-shadow:0 4px 14px rgba(7,193,96,0.38);">发送</div>
          </div>
        </div>

        <!-- Live Blue GPS Pulse + Red Location Pin -->
        <div style="position:absolute;left:50%;top:54%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;">
          <div style="background:#FFFFFF;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;color:#111;box-shadow:0 4px 12px rgba(0,0,0,0.16);margin-bottom:4px;white-space:nowrap;">阳光花园南门</div>
          <svg width="36" height="44" viewBox="0 0 36 44" style="filter:drop-shadow(0 6px 8px rgba(0,0,0,0.28));"><path d="M18 42C18 42 3 27 3 16A15 15 0 1 1 33 16C33 27 18 42 18 42Z" fill="#E5252A" stroke="#fff" stroke-width="2.5"/><circle cx="18" cy="16" r="5.5" fill="#fff"/></svg>
          <div style="width:48px;height:48px;margin-top:-23px;border-radius:50%;background:rgba(37,99,235,0.22);display:flex;align-items:center;justify-content:center;"><div style="width:13px;height:13px;border-radius:50%;background:#2563EB;border:2.5px solid #fff;"></div></div>
        </div>

        <!-- Floating GPS Recenter Button -->
        <div style="position:absolute;right:14px;bottom:28px;width:40px;height:40px;border-radius:50%;background:#FFFFFF;box-shadow:0 3px 12px rgba(0,0,0,0.16);display:flex;align-items:center;justify-content:center;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
        </div>
      </div>

      <!-- Bottom Real POI Sheet -->
      <div style="flex:1;background:#FFFFFF;border-radius:16px 16px 0 0;margin-top:-14px;position:relative;z-index:10;padding:12px 16px 0;box-shadow:0 -4px 16px rgba(0,0,0,0.08);">
        <div style="background:#F3F4F6;height:36px;border-radius:8px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;color:#888;margin-bottom:8px;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#888" stroke-width="2"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.5" y2="16.5"/></svg>
          搜索附近地点
        </div>
        <div style="padding:11px 0;border-bottom:0.5px solid #EFEFEF;display:flex;align-items:center;justify-content:space-between;">
          <div>
            <div style="font-size:16px;font-weight:700;color:#111;">阳光花园小区南门</div>
            <div style="font-size:12.5px;color:#07C160;margin-top:2px;">当前位置 · 建设大道 108 号</div>
          </div>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#07C160" stroke-width="2.8"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <div style="padding:11px 0;border-bottom:0.5px solid #EFEFEF;">
          <div style="font-size:15.5px;color:#191919;">便民农贸市场东口</div>
          <div style="font-size:12px;color:#888;margin-top:2px;">120m ｜ 建设大道与迎春路交叉口</div>
        </div>
        <div style="padding:11px 0;border-bottom:0.5px solid #EFEFEF;">
          <div style="font-size:15.5px;color:#191919;">阳光社区卫生服务站</div>
          <div style="font-size:12px;color:#888;margin-top:2px;">210m ｜ 阳光花园北侧底商</div>
        </div>
        <div style="padding:11px 0;">
          <div style="font-size:15.5px;color:#191919;">阳光滨河公园西门公交站</div>
          <div style="font-size:12px;color:#888;margin-top:2px;">340m ｜ 12路 / 38路 / 66路</div>
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },

  /* ---------- FLOW 3: 手机提前预约医院挂号 (5 Steps) ---------- */
  {
    id: 'hospital-01',
    html: `
    <div class="phone" style="background:#F4F6F9;">
      <!-- Full-bleed Hospital Real Photo Header -->
      <div style="position:relative;height:224px;flex-shrink:0;overflow:hidden;">
        <img src="${PHOTOS.hospitalBanner}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,48,46,0.58) 0%,rgba(12,48,46,0.18) 45%,rgba(10,36,34,0.84) 100%);"></div>
        <div style="position:relative;z-index:2;">
          ${statusBar(true, 'transparent')}
          <div style="padding:4px 16px;display:flex;align-items:center;justify-content:space-between;">
            <span style="color:#fff;font-size:16px;font-weight:700;">市第一人民医院</span>
            <span class="mini-capsule dark">··· ｜ ⊙</span>
          </div>
        </div>
        <div style="position:absolute;bottom:24px;left:18px;right:18px;z-index:2;color:#fff;">
          <div style="display:inline-block;background:#0D9488;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:700;">三级甲等综合医院</div>
          <div style="margin-top:5px;font-size:20px;font-weight:800;">便民就医挂号服务</div>
          <div style="margin-top:2px;font-size:12px;color:rgba(255,255,255,0.88);">手机提前预约，到院免排长队</div>
        </div>
      </div>

      <!-- Patient Card Overlapping Banner -->
      <div style="margin:-14px 14px 0;position:relative;z-index:5;background:#FFFFFF;border-radius:14px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 4px 16px rgba(15,23,42,0.06);">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="${PHOTOS.dad}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;border:1.5px solid #CCFBF1;" />
          <div>
            <div style="font-size:15px;font-weight:700;color:#111;">王建国 <span style="font-size:11px;background:#ECFDF5;color:#059669;padding:2px 6px;border-radius:4px;margin-left:4px;">医保已绑</span></div>
            <div style="font-size:12px;color:#64748B;margin-top:2px;">就诊卡号：3201****4821</div>
          </div>
        </div>
        <span style="font-size:12.5px;color:#0F766E;font-weight:600;">切换就诊人 ›</span>
      </div>

      <!-- 2x2 Primary Hospital Action Grid -->
      <div style="padding:12px 14px 10px;display:grid;grid-template-columns:1fr 1fr;gap:11px;">
        <div data-target="rect" style="background:linear-gradient(145deg,#0F766E,#0D9488);border-radius:15px;padding:16px 15px;color:#fff;box-shadow:0 8px 20px rgba(15,118,110,0.24);">
          <div style="width:40px;height:40px;border-radius:11px;background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/></svg>
          </div>
          <div style="margin-top:11px;font-size:18px;font-weight:800;">预约挂号</div>
          <div style="margin-top:3px;font-size:12px;color:#CCFBF1;">提前 7 天选科室医生</div>
        </div>

        <div style="background:#FFFFFF;border-radius:15px;padding:16px 15px;box-shadow:0 2px 10px rgba(15,23,42,0.04);">
          <div style="width:40px;height:40px;border-radius:11px;background:#EFF6FF;display:flex;align-items:center;justify-content:center;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2.1"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          </div>
          <div style="margin-top:11px;font-size:17px;font-weight:700;color:#111;">查化验报告</div>
          <div style="margin-top:3px;font-size:12px;color:#64748B;">抽血 / B超手机看</div>
        </div>

        <div style="background:#FFFFFF;border-radius:15px;padding:16px 15px;box-shadow:0 2px 10px rgba(15,23,42,0.04);">
          <div style="width:40px;height:40px;border-radius:11px;background:#FFF7ED;display:flex;align-items:center;justify-content:center;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#EA580C" stroke-width="2.1"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
          </div>
          <div style="margin-top:11px;font-size:17px;font-weight:700;color:#111;">门诊缴费</div>
          <div style="margin-top:3px;font-size:12px;color:#64748B;">医保一键结算</div>
        </div>

        <div style="background:#FFFFFF;border-radius:15px;padding:16px 15px;box-shadow:0 2px 10px rgba(15,23,42,0.04);">
          <div style="width:40px;height:40px;border-radius:11px;background:#FEF2F2;display:flex;align-items:center;justify-content:center;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#DC2626" stroke-width="2.1"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
          </div>
          <div style="margin-top:11px;font-size:17px;font-weight:700;color:#111;">候诊叫号</div>
          <div style="margin-top:3px;font-size:12px;color:#64748B;">实时看前面几人</div>
        </div>
      </div>

      <!-- Featured Doctors Strip with Real Portraits -->
      <div style="margin:0 14px;background:#FFFFFF;border-radius:14px;padding:12px 14px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <span style="font-size:14px;font-weight:700;color:#111;">今日推荐出诊名医</span>
          <span style="font-size:12px;color:#64748B;">全部医生 ›</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div style="display:flex;align-items:center;gap:9px;background:#F8FAFC;padding:8px;border-radius:10px;">
            <img src="${PHOTOS.doctor}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;flex-shrink:0;" />
            <div><div style="font-size:13.5px;font-weight:700;color:#111;">张明</div><div style="font-size:11px;color:#0F766E;">内科 · 余 6 号</div></div>
          </div>
          <div style="display:flex;align-items:center;gap:9px;background:#F8FAFC;padding:8px;border-radius:10px;">
            <img src="${PHOTOS.doctorFemale}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;flex-shrink:0;" />
            <div><div style="font-size:13.5px;font-weight:700;color:#111;">李芳</div><div style="font-size:11px;color:#64748B;">心脑血管专家</div></div>
          </div>
        </div>
      </div>

      <div style="flex:1"></div>

      <!-- MiniProgram Bottom Navigation Bar -->
      <div style="height:74px;padding-bottom:16px;background:#FFFFFF;border-top:0.5px solid #EAEAEA;display:grid;grid-template-columns:repeat(3,1fr);align-items:center;text-align:center;font-size:11px;">
        <div style="color:#0F766E;font-weight:700;">就医首页</div>
        <div style="color:#64748B;">我的挂号</div>
        <div style="color:#64748B;">电子医保卡</div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'hospital-02',
    html: `
    <div class="phone" style="background:#FFFFFF;">
      ${statusBar(false, '#FFFFFF')}
      <div class="wx-nav white">
        <span style="font-size:24px;">‹</span>
        <span class="wx-nav-title">选择挂号科室</span>
        <span class="mini-capsule">··· ｜ ⊙</span>
      </div>

      <div style="padding:10px 14px 8px;border-bottom:0.5px solid #EAEAEA;">
        <div style="height:36px;border-radius:999px;background:#F3F4F6;display:flex;align-items:center;padding:0 14px;gap:8px;font-size:13.5px;color:#94A3B8;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" stroke-width="2"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.5" y2="16.5"/></svg>
          搜索科室、症状或医生姓名
        </div>
        <div style="margin-top:8px;display:flex;gap:6px;font-size:11.5px;color:#475569;">
          <span style="background:#F0FDFA;color:#0F766E;padding:3px 9px;border-radius:999px;font-weight:600;">慢病开药</span>
          <span style="background:#F8FAFC;padding:3px 9px;border-radius:999px;">高血压</span>
          <span style="background:#F8FAFC;padding:3px 9px;border-radius:999px;">骨关节痛</span>
          <span style="background:#F8FAFC;padding:3px 9px;border-radius:999px;">体检复查</span>
        </div>
      </div>

      <!-- Authentic Two-Column Department Picker -->
      <div style="flex:1;display:flex;overflow:hidden;">
        <div style="width:110px;background:#F4F6F9;font-size:14.5px;color:#475569;">
          <div style="background:#FFFFFF;color:#0F766E;font-weight:800;padding:15px 14px;border-left:3.5px solid #0F766E;">内科</div>
          ${['外科', '骨科', '眼科', '口腔科', '耳鼻喉科', '皮肤科', '中医科', '康复理疗', '老年病科', '全科门诊']
            .map((d) => `<div style="padding:14px;">${d}</div>`)
            .join('')}
        </div>
        <div style="flex:1;padding:10px 14px;overflow:hidden;">
          <div data-target="rect" style="background:#F0FDFA;border:1.5px solid #99F6E4;border-radius:12px;padding:14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:17px;font-weight:800;color:#0F766E;">普通内科门诊</span>
              <span style="font-size:11.5px;background:#0F766E;color:#fff;padding:2px 8px;border-radius:999px;font-weight:700;">有号</span>
            </div>
            <div style="margin-top:4px;font-size:12.5px;color:#475569;">高血压 · 感冒发烧 · 慢病复诊开药</div>
          </div>

          ${[
            ['心血管内科', '冠心病、胸闷心悸、血压调控', true],
            ['呼吸与危重症', '慢性咳嗽、哮喘、支气管炎', true],
            ['消化内科', '胃痛反酸、胃肠镜预约', true],
            ['内分泌科', '糖尿病、甲状腺结节复查', true],
            ['神经内科', '头晕头痛、失眠健忘', false],
            ['风湿免疫科', '关节肿痛、痛风调理', true],
            ['肾脏内科', '肾功能复查、尿酸管理', true],
          ]
            .map(
              ([title, sub, avail]) => `
            <div style="padding:13px 6px;border-bottom:0.5px solid #F1F5F9;display:flex;align-items:center;justify-content:space-between;">
              <div>
                <div style="font-size:15.5px;font-weight:600;color:#1E293B;">${title}</div>
                <div style="font-size:12px;color:#94A3B8;margin-top:2px;">${sub}</div>
              </div>
              <span style="font-size:12px;color:${avail ? '#0F766E' : '#94A3B8'};">${avail ? '有号 ›' : '约满'}</span>
            </div>`,
            )
            .join('')}
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'hospital-03',
    html: `
    <div class="phone" style="background:#F4F6F9;">
      ${statusBar(false, '#FFFFFF')}
      <div class="wx-nav white">
        <span style="font-size:24px;">‹</span>
        <span class="wx-nav-title">普通内科门诊</span>
        <span class="mini-capsule">··· ｜ ⊙</span>
      </div>
      ${doctorScheduleCards()}
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'hospital-04',
    html: `
    <div class="phone" style="background:#F4F6F9;">
      ${statusBar(false, '#FFFFFF')}
      <div class="wx-nav white"><span style="font-size:24px;">‹</span><span class="wx-nav-title">普通内科门诊</span><span class="mini-capsule">··· ｜ ⊙</span></div>
      ${doctorScheduleCards().replace('data-target="rect"', '')}
      <div style="position:absolute;inset:0;background:rgba(15,23,42,0.52);display:flex;flex-direction:column;justify-content:flex-end;">
        <div style="background:#FFFFFF;border-radius:20px 20px 0 0;padding:20px 18px 42px;">
          <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;border-bottom:0.5px solid #EAEAEA;">
            <div style="display:flex;align-items:center;gap:10px;">
              <img src="${PHOTOS.doctor}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;" />
              <div>
                <div style="font-size:16.5px;font-weight:800;color:#111;">选择就诊时段</div>
                <div style="font-size:12.5px;color:#64748B;">张明 副主任医师 · 明天上午</div>
              </div>
            </div>
            <span style="font-size:22px;color:#94A3B8;">×</span>
          </div>

          <div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div style="border-radius:12px;background:#F1F5F9;padding:14px 12px;text-align:center;color:#94A3B8;">
              <div style="font-size:15.5px;font-weight:700;">08:30 - 09:00</div>
              <div style="font-size:12px;margin-top:4px;">已约满</div>
            </div>
            <div data-target="rect" style="border-radius:12px;background:#F0FDFA;border:1.8px solid #0F766E;padding:14px 12px;text-align:center;color:#0F766E;">
              <div style="font-size:16px;font-weight:800;">09:00 - 09:30</div>
              <div style="font-size:12.5px;font-weight:700;margin-top:4px;">余 2 号 · 推荐</div>
            </div>
            <div style="border-radius:12px;background:#FFFFFF;border:1px solid #E2E8F0;padding:14px 12px;text-align:center;color:#1E293B;">
              <div style="font-size:15.5px;font-weight:700;">09:30 - 10:00</div>
              <div style="font-size:12px;color:#0F766E;margin-top:4px;">余 3 号</div>
            </div>
            <div style="border-radius:12px;background:#FFFFFF;border:1px solid #E2E8F0;padding:14px 12px;text-align:center;color:#1E293B;">
              <div style="font-size:15.5px;font-weight:700;">10:00 - 10:30</div>
              <div style="font-size:12px;color:#0F766E;margin-top:4px;">余 1 号</div>
            </div>
          </div>

          <p style="margin-top:16px;font-size:12.5px;color:#64748B;line-height:1.55;">
            按选定时段提前 15 分钟到门诊楼 2 层自助机报到即可，无需一大早去大厅排队。
          </p>
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'hospital-05',
    html: `
    <div class="phone" style="background:#F4F6F9;">
      ${statusBar(false, '#FFFFFF')}
      <div class="wx-nav white">
        <span style="font-size:24px;">‹</span>
        <span class="wx-nav-title">确认挂号单</span>
        <span class="mini-capsule">··· ｜ ⊙</span>
      </div>

      <div style="padding:14px;flex:1;display:flex;flex-direction:column;gap:12px;">
        <div style="background:#FFFFFF;border-radius:16px;padding:18px;box-shadow:0 2px 10px rgba(15,23,42,0.04);">
          <div style="display:flex;align-items:center;gap:12px;padding-bottom:14px;border-bottom:0.5px solid #F1F5F9;">
            <img src="${PHOTOS.doctor}" style="width:50px;height:50px;border-radius:50%;object-fit:cover;border:2px solid #CCFBF1;" />
            <div>
              <div style="font-size:17px;font-weight:800;color:#111;">张明 副主任医师</div>
              <div style="font-size:13px;color:#64748B;margin-top:2px;">市第一人民医院 · 普通内科门诊</div>
            </div>
          </div>

          <div style="margin-top:14px;display:flex;flex-direction:column;gap:12px;font-size:14.5px;">
            <div style="display:flex;justify-content:space-between;"><span style="color:#64748B;">就诊日期</span><span style="font-weight:700;color:#0F766E;">明天 11月29日 09:00-09:30</span></div>
            <div style="display:flex;justify-content:space-between;"><span style="color:#64748B;">诊室位置</span><span style="font-weight:600;">门诊楼 2 层 3 诊室</span></div>
            <div style="display:flex;justify-content:space-between;"><span style="color:#64748B;">就诊人</span><span style="font-weight:700;">王建国（男 · 60岁）</span></div>
            <div style="display:flex;justify-content:space-between;"><span style="color:#64748B;">医保卡号</span><span>3201****4821</span></div>
            <div style="padding-top:12px;border-top:0.5px solid #F1F5F9;display:flex;justify-content:space-between;align-items:baseline;">
              <span style="font-weight:700;color:#111;">挂号费（医保自动抵扣）</span>
              <span style="font-size:22px;font-weight:800;color:#DC2626;">¥15.00</span>
            </div>
          </div>
        </div>

        <!-- Medical Insurance Verification Card -->
        <div style="background:#FFFFFF;border-radius:14px;padding:13px 15px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 2px 8px rgba(15,23,42,0.03);">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:34px;height:34px;border-radius:9px;background:#ECFDF5;display:flex;align-items:center;justify-content:center;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
            <div>
              <div style="font-size:14px;font-weight:700;color:#111;">电子医保码已绑定</div>
              <div style="font-size:11.5px;color:#64748B;">明日到院刷身份证或手机即可签到</div>
            </div>
          </div>
          <span style="font-size:12px;color:#059669;font-weight:700;">已验证 ✓</span>
        </div>

        <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:12px;padding:12px 14px;font-size:12.5px;color:#92400E;line-height:1.55;">
          <strong>退号说明：</strong>如需改期或退号，最晚请在就诊前一天 22:00 前在「我的挂号」中一键免费退约，费用原路退回。
        </div>
      </div>

      <div style="background:#FFFFFF;border-top:0.5px solid #EAEAEA;padding:12px 16px 34px;">
        <div data-target="rect" style="background:#07C160;border-radius:14px;padding:15px;text-align:center;font-size:18px;font-weight:800;color:#FFFFFF;box-shadow:0 6px 16px rgba(7,193,96,0.32);">
          确认提交预约
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },

  /* ---------- FLOW 4: 把手机字体调大不费眼 (5 Steps) ---------- */
  {
    id: 'font-01',
    html: `
    <div class="phone" style="background:#000;">
      <img src="${PHOTOS.wallpaper}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;" />
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(15,23,42,0.18) 0%,rgba(15,23,42,0.03) 45%,rgba(15,23,42,0.3) 100%);"></div>

      <div style="position:relative;z-index:2;display:flex;flex-direction:column;height:100%;">
        ${statusBar(true, 'transparent')}

        <!-- Authentic iOS 18 Dual 2x2 Home Screen Widgets (Weather + Real Family Photo!) -->
        <div style="padding:18px 20px 18px;display:grid;grid-template-columns:1fr 1fr;gap:14px;">
          <!-- Weather Glass Widget -->
          <div style="height:160px;border-radius:24px;background:linear-gradient(160deg,rgba(37,99,235,0.82),rgba(56,189,248,0.78));backdrop-filter:blur(14px);padding:15px;color:#fff;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 10px 24px rgba(15,23,42,0.22);">
            <div>
              <div style="font-size:13px;font-weight:700;display:flex;align-items:center;gap:3px;">北京 <svg width="11" height="11" viewBox="0 0 24 24" fill="#fff"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg></div>
              <div style="font-size:46px;font-weight:300;line-height:1.05;letter-spacing:-2px;margin-top:2px;">18°</div>
            </div>
            <div>
              <div style="display:flex;align-items:center;gap:5px;font-size:12.5px;font-weight:600;">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="#FDE047"><circle cx="12" cy="12" r="5"/></svg>
                晴朗 · 空气优
              </div>
              <div style="font-size:11.5px;opacity:0.9;margin-top:2px;">最高21° 最低9°</div>
            </div>
          </div>

          <!-- Real Family Cherry-Blossom Photo Widget! -->
          <div style="height:160px;border-radius:24px;overflow:hidden;position:relative;box-shadow:0 10px 24px rgba(15,23,42,0.25);border:0.5px solid rgba(255,255,255,0.25);">
            <img src="${PHOTOS.familyWidget}" style="width:100%;height:100%;object-fit:cover;" />
            <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,rgba(0,0,0,0.58) 100%);"></div>
            <div style="position:absolute;bottom:10px;left:12px;right:12px;color:#fff;">
              <div style="font-size:12.5px;font-weight:700;text-shadow:0 1px 4px rgba(0,0,0,0.5);">和闺女逛公园</div>
              <div style="font-size:10.5px;opacity:0.86;">精选回忆</div>
            </div>
          </div>
        </div>

        <!-- Crisp 4x3 Native App Icon Grid -->
        <div style="padding:4px 20px 0;display:grid;grid-template-columns:repeat(4,1fr);row-gap:18px;column-gap:16px;text-align:center;">
          <!-- Row 1 -->
          <div style="display:flex;flex-direction:column;align-items:center;gap:5px;">
            <div style="width:60px;height:60px;border-radius:15px;background:#FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 8px 18px rgba(0,0,0,0.22);">
              <span style="font-size:10px;font-weight:800;color:#EF4444;line-height:1;">周六</span>
              <span style="font-size:28px;font-weight:300;color:#111;line-height:1.1;">28</span>
            </div>
            <span style="font-size:12px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.6);">日历</span>
          </div>

          <div style="display:flex;flex-direction:column;align-items:center;gap:5px;">
            <div style="width:60px;height:60px;border-radius:15px;background:#FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 18px rgba(0,0,0,0.22);">
              <svg width="42" height="42" viewBox="0 0 40 40">
                <ellipse cx="20" cy="11" rx="4.5" ry="8" fill="#F97316" fill-opacity="0.85"/>
                <ellipse cx="20" cy="29" rx="4.5" ry="8" fill="#3B82F6" fill-opacity="0.85"/>
                <ellipse cx="11" cy="20" rx="8" ry="4.5" fill="#10B981" fill-opacity="0.85"/>
                <ellipse cx="29" cy="20" rx="8" ry="4.5" fill="#EC4899" fill-opacity="0.85"/>
                <ellipse cx="13.5" cy="13.5" rx="4.5" ry="8" transform="rotate(-45 13.5 13.5)" fill="#FACC15" fill-opacity="0.8"/>
                <ellipse cx="26.5" cy="26.5" rx="4.5" ry="8" transform="rotate(-45 26.5 26.5)" fill="#8B5CF6" fill-opacity="0.8"/>
              </svg>
            </div>
            <span style="font-size:12px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.6);">相册</span>
          </div>

          <div style="display:flex;flex-direction:column;align-items:center;gap:5px;">
            <div style="width:60px;height:60px;border-radius:15px;background:linear-gradient(180deg,#E5E7EB,#9CA3AF);display:flex;align-items:center;justify-content:center;box-shadow:0 8px 18px rgba(0,0,0,0.22);">
              <svg width="38" height="32" viewBox="0 0 38 32">
                <rect x="2" y="7" width="34" height="22" rx="5" fill="#1F2937"/>
                <path d="M12 7l2.5-4h9L26 7z" fill="#1F2937"/>
                <circle cx="19" cy="18" r="7.5" fill="#374151" stroke="#D1D5DB" stroke-width="1.6"/>
                <circle cx="19" cy="18" r="4" fill="#111827"/>
                <circle cx="17.5" cy="16.5" r="1.3" fill="#60A5FA" fill-opacity="0.7"/>
                <circle cx="30" cy="11.5" r="1.6" fill="#FACC15"/>
              </svg>
            </div>
            <span style="font-size:12px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.6);">相机</span>
          </div>

          <div style="display:flex;flex-direction:column;align-items:center;gap:5px;">
            <div style="width:60px;height:60px;border-radius:15px;background:#111827;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 18px rgba(0,0,0,0.22);">
              <svg width="46" height="46" viewBox="0 0 46 46">
                <circle cx="23" cy="23" r="20" fill="#FFFFFF"/>
                <line x1="23" y1="23" x2="15" y2="17" stroke="#111" stroke-width="2.4" stroke-linecap="round"/>
                <line x1="23" y1="23" x2="32" y2="14" stroke="#111" stroke-width="1.8" stroke-linecap="round"/>
                <line x1="23" y1="23" x2="23" y2="37" stroke="#F97316" stroke-width="1.2" stroke-linecap="round"/>
                <circle cx="23" cy="23" r="2" fill="#F97316"/>
              </svg>
            </div>
            <span style="font-size:12px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.6);">时钟</span>
          </div>

          <!-- Row 2 -->
          <div style="display:flex;flex-direction:column;align-items:center;gap:5px;position:relative;">
            <div style="width:60px;height:60px;border-radius:15px;background:linear-gradient(160deg,#22C55E,#07C160);display:flex;align-items:center;justify-content:center;box-shadow:0 8px 18px rgba(0,0,0,0.22);position:relative;">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="#fff"><path d="M9.5 4C5.4 4 2 6.8 2 10.2c0 1.9 1 3.6 2.7 4.7L4 17.5l2.8-1.3c.8.2 1.8.4 2.7.4 4.1 0 7.5-2.8 7.5-6.4S13.6 4 9.5 4z"/><path d="M16.5 9.8c-3.2 0-5.8 2.1-5.8 4.8s2.6 4.8 5.8 4.8c.7 0 1.4-.1 2.1-.3l2.1 1-.5-2c1.2-.8 2.1-2.1 2.1-3.5 0-2.7-2.6-4.8-5.8-4.8z" fill="#DCFCE7"/></svg>
              <span class="badge-dot" style="top:-6px;right:-6px;">3</span>
            </div>
            <span style="font-size:12px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.6);">微聊</span>
          </div>

          <div style="display:flex;flex-direction:column;align-items:center;gap:5px;">
            <div style="width:60px;height:60px;border-radius:15px;background:linear-gradient(180deg,#FACC15 0%,#FACC15 26%,#FFFFFF 26%,#FFFFFF 100%);display:flex;flex-direction:column;justify-content:center;padding:18px 10px 8px;gap:6px;box-shadow:0 8px 18px rgba(0,0,0,0.22);">
              <div style="height:2px;background:#D1D5DB;border-radius:1px;"></div>
              <div style="height:2px;background:#D1D5DB;border-radius:1px;"></div>
              <div style="height:2px;background:#D1D5DB;width:70%;border-radius:1px;"></div>
            </div>
            <span style="font-size:12px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.6);">备忘录</span>
          </div>

          <div style="display:flex;flex-direction:column;align-items:center;gap:5px;">
            <div style="width:60px;height:60px;border-radius:15px;background:#FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 18px rgba(0,0,0,0.22);">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="#F43F5E"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            </div>
            <span style="font-size:12px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.6);">健康</span>
          </div>

          <!-- TARGET: 3D Metallic Gear Settings Icon -->
          <div data-target="circle" style="display:flex;flex-direction:column;align-items:center;gap:5px;">
            <div style="width:60px;height:60px;border-radius:15px;background:linear-gradient(180deg,#D1D5DB,#6B7280);display:flex;align-items:center;justify-content:center;box-shadow:0 8px 18px rgba(0,0,0,0.28);border:0.5px solid rgba(255,255,255,0.4);">
              <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#1F2937" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.4" fill="#E5E7EB"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" fill="#F3F4F6"/></svg>
            </div>
            <span style="font-size:12px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.6);">设置</span>
          </div>

          <!-- Row 3: Authentic Chinese parent everyday apps -->
          ${[
            ['买菜', 'linear-gradient(150deg,#22C55E,#15803D)', '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>'],
            ['地图', 'linear-gradient(150deg,#38BDF8,#2563EB)', '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>'],
            ['新闻', 'linear-gradient(150deg,#F97316,#DC2626)', '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="14" y2="13"/>'],
            ['医保', 'linear-gradient(150deg,#14B8A6,#0F766E)', '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>'],
          ]
            .map(
              ([name, bg, svg]) => `
            <div style="display:flex;flex-direction:column;align-items:center;gap:5px;">
              <div style="width:60px;height:60px;border-radius:15px;background:${bg};display:flex;align-items:center;justify-content:center;box-shadow:0 8px 18px rgba(0,0,0,0.22);">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>
              </div>
              <span style="font-size:12px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.6);">${name}</span>
            </div>`,
            )
            .join('')}
        </div>

        <div style="flex:1"></div>

        <!-- Subtle Search Pill above Dock (iOS 18 style) -->
        <div style="margin:0 auto 14px;background:rgba(255,255,255,0.26);backdrop-filter:blur(12px);border-radius:999px;padding:4px 14px;font-size:11.5px;font-weight:600;color:#fff;display:inline-flex;align-items:center;gap:4px;">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.5" y2="16.5"/></svg>
          搜索
        </div>

        <!-- Frosted Glass iOS Dock -->
        <div style="margin:0 16px 24px;padding:14px 18px;border-radius:28px;background:rgba(255,255,255,0.28);backdrop-filter:blur(18px);display:flex;justify-content:space-between;align-items:center;border:0.5px solid rgba(255,255,255,0.22);">
          ${[
            ['linear-gradient(160deg,#4ADE80,#16A34A)', '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/>'],
            ['linear-gradient(160deg,#38BDF8,#2563EB)', '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>'],
            ['linear-gradient(160deg,#FB923C,#EA580C)', '<circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/>'],
            ['linear-gradient(160deg,#F472B6,#DB2777)', '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'],
          ]
            .map(
              ([bg, svg]) => `
            <div style="width:58px;height:58px;border-radius:15px;background:${bg};display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.18);">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>
            </div>`,
            )
            .join('')}
        </div>
      </div>
      <div class="home-ind light"></div>
    </div>`,
  },
  {
    id: 'font-02',
    html: `
    <div class="phone" style="background:#F2F2F7;">
      ${statusBar(false, '#F2F2F7')}
      <div style="padding:8px 18px 8px;">
        <div style="font-size:31px;font-weight:800;color:#111;">设置</div>
        <div style="margin-top:8px;height:36px;border-radius:10px;background:#E5E5EA;display:flex;align-items:center;padding:0 12px;gap:6px;font-size:15px;color:#8E8E93;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#8E8E93" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.5" y2="16.5"/></svg>
          搜索设置项
        </div>
      </div>

      <div style="padding:6px 16px;display:flex;flex-direction:column;gap:14px;flex:1;overflow:hidden;">
        <!-- User Account Card -->
        <div style="background:#FFFFFF;border-radius:14px;padding:12px 14px;display:flex;align-items:center;gap:12px;">
          <img src="${PHOTOS.mom}" style="width:52px;height:52px;border-radius:50%;object-fit:cover;" />
          <div style="flex:1;">
            <div style="font-size:17px;font-weight:700;color:#111;">王秀兰</div>
            <div style="font-size:12.5px;color:#8E8E93;margin-top:2px;">云账号、相册备份与查找手机</div>
          </div>
          <span style="color:#C7C7CC;font-size:19px;">›</span>
        </div>

        <!-- Group 1 -->
        <div style="background:#FFFFFF;border-radius:14px;overflow:hidden;">
          <div style="display:flex;align-items:center;padding:11px 14px;gap:12px;">
            <div style="width:28px;height:28px;border-radius:7px;background:#FF9500;display:flex;align-items:center;justify-content:center;flex-shrink:0;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg></div>
            <span style="font-size:16px;color:#111;">飞行模式</span>
            <div class="ios-switch off" style="margin-left:auto;"><span></span></div>
          </div>
          ${[
            ['无线局域网 (WLAN)', '#007AFF', '客厅_5G', '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>'],
            ['蓝牙', '#007AFF', '已开启', '<polyline points="6.5 6.5 17.5 17.5 12 23 12 1 17.5 6.5 6.5 17.5"/>'],
            ['移动网络', '#34C759', '5G', '<line x1="6" y1="20" x2="6" y2="14"/><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/>'],
          ]
            .map(
              ([name, col, val, svg]) => `
            <div style="display:flex;align-items:center;padding:12px 14px;gap:12px;border-top:0.5px solid #E5E5EA;">
              <div style="width:28px;height:28px;border-radius:7px;background:${col};display:flex;align-items:center;justify-content:center;flex-shrink:0;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2">${svg}</svg></div>
              <span style="font-size:16px;color:#111;">${name}</span>
              <span style="margin-left:auto;font-size:14px;color:#8E8E93;margin-right:4px;">${val}</span>
              <span style="color:#C7C7CC;font-size:18px;">›</span>
            </div>`,
            )
            .join('')}
        </div>

        <!-- Group 2 (TARGET: 显示与亮度) -->
        <div style="background:#FFFFFF;border-radius:14px;overflow:hidden;">
          <div style="display:flex;align-items:center;padding:12px 14px;gap:12px;">
            <div style="width:28px;height:28px;border-radius:7px;background:#FF3B30;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg></div>
            <span style="font-size:16px;">通知与状态栏</span><span class="wx-chevron">›</span>
          </div>
          <div style="display:flex;align-items:center;padding:12px 14px;gap:12px;border-top:0.5px solid #E5E5EA;">
            <div style="width:28px;height:28px;border-radius:7px;background:#FF2D55;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg></div>
            <span style="font-size:16px;">声音与触感</span><span class="wx-chevron">›</span>
          </div>
          <div data-target="rect" style="display:flex;align-items:center;padding:13px 14px;gap:12px;border-top:0.5px solid #E5E5EA;">
            <div style="width:28px;height:28px;border-radius:7px;background:#007AFF;display:flex;align-items:center;justify-content:center;"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><circle cx="12" cy="12" r="4.5"/><line x1="12" y1="2" x2="12" y2="4.5"/><line x1="12" y1="19.5" x2="12" y2="22"/><line x1="4.2" y1="4.2" x2="6" y2="6"/><line x1="18" y1="18" x2="19.8" y2="19.8"/><line x1="2" y1="12" x2="4.5" y2="12"/><line x1="19.5" y1="12" x2="22" y2="12"/></svg></div>
            <div style="flex:1;">
              <div style="font-size:16.5px;font-weight:600;color:#111;">显示与亮度</div>
              <div style="font-size:12px;color:#8E8E93;">字体大小、护眼模式、亮度</div>
            </div>
            <span class="wx-chevron">›</span>
          </div>
          <div style="display:flex;align-items:center;padding:12px 14px;gap:12px;border-top:0.5px solid #E5E5EA;">
            <div style="width:28px;height:28px;border-radius:7px;background:#34C759;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="2" y="7" width="18" height="10" rx="2"/><line x1="22" y1="11" x2="22" y2="13"/></svg></div>
            <span style="font-size:16px;">电池与省电</span>
            <span style="margin-left:auto;font-size:14px;color:#8E8E93;margin-right:4px;">86%</span>
            <span style="color:#C7C7CC;font-size:18px;">›</span>
          </div>
        </div>

        <!-- Group 3 -->
        <div style="background:#FFFFFF;border-radius:14px;overflow:hidden;">
          <div style="display:flex;align-items:center;padding:12px 14px;gap:12px;">
            <div style="width:28px;height:28px;border-radius:7px;background:#5856D6;display:flex;align-items:center;justify-content:center;"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div>
            <span style="font-size:16px;">隐私与安全</span><span class="wx-chevron">›</span>
          </div>
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'font-03',
    html: `
    <div class="phone" style="background:#F2F2F7;">
      ${statusBar(false, '#F2F2F7')}
      <div class="wx-nav" style="background:#F2F2F7;border-bottom:none;">
        <span style="font-size:16px;color:#007AFF;font-weight:600;">‹ 设置</span>
        <span class="wx-nav-title">显示与亮度</span>
        <span style="width:44px;"></span>
      </div>

      <div style="padding:10px 16px;display:flex;flex-direction:column;gap:15px;">
        <!-- Authentic iOS Appearance Preview Card with Real Wallpaper Thumbnails! -->
        <div style="background:#FFFFFF;border-radius:14px;padding:15px 16px;">
          <div style="font-size:12.5px;color:#8E8E93;margin-bottom:12px;">外观模式</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;text-align:center;">
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
              <div style="width:68px;height:116px;border-radius:13px;overflow:hidden;border:2.2px solid #007AFF;position:relative;box-shadow:0 4px 12px rgba(0,122,255,0.2);">
                <img src="${PHOTOS.wallpaper}" style="width:100%;height:100%;object-fit:cover;" />
                <div style="position:absolute;top:14px;left:0;right:0;text-align:center;color:#fff;font-size:14px;font-weight:700;text-shadow:0 1px 3px rgba(0,0,0,0.4);">09:41</div>
                <div style="position:absolute;bottom:8px;left:6px;right:6px;height:20px;border-radius:5px;background:rgba(255,255,255,0.88);"></div>
              </div>
              <span style="font-size:13.5px;font-weight:700;color:#007AFF;">浅色 ✓</span>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
              <div style="width:68px;height:116px;border-radius:13px;overflow:hidden;border:1px solid #3A3A3C;position:relative;">
                <img src="${PHOTOS.wallpaper}" style="width:100%;height:100%;object-fit:cover;filter:brightness(0.45) contrast(1.1);" />
                <div style="position:absolute;top:14px;left:0;right:0;text-align:center;color:#fff;font-size:14px;font-weight:700;">09:41</div>
                <div style="position:absolute;bottom:8px;left:6px;right:6px;height:20px;border-radius:5px;background:rgba(28,28,30,0.88);"></div>
              </div>
              <span style="font-size:13.5px;color:#666;">深色</span>
            </div>
          </div>
        </div>

        <!-- Brightness Slider -->
        <div style="background:#FFFFFF;border-radius:14px;padding:15px 16px;">
          <div style="font-size:12.5px;color:#8E8E93;margin-bottom:12px;">屏幕亮度</div>
          <div style="display:flex;align-items:center;gap:12px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8E8E93" stroke-width="2"><circle cx="12" cy="12" r="4"/></svg>
            <div style="flex:1;height:6px;border-radius:999px;background:#E5E5EA;position:relative;">
              <div style="width:72%;height:100%;border-radius:999px;background:#007AFF;"></div>
              <div style="position:absolute;left:72%;top:50%;transform:translate(-50%,-50%);width:22px;height:22px;border-radius:50%;background:#FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.22);"></div>
            </div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8E8E93" stroke-width="2"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
          </div>
        </div>

        <!-- Font & Comfort Options (TARGET: 字体大小与粗细) -->
        <div style="background:#FFFFFF;border-radius:14px;overflow:hidden;">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:13px 16px;">
            <span style="font-size:16px;">护眼模式（减少蓝光）</span>
            <div class="ios-switch on"><span></span></div>
          </div>
          <div data-target="rect" style="display:flex;align-items:center;justify-content:space-between;padding:15px 16px;border-top:0.5px solid #E5E5EA;">
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="width:30px;height:30px;border-radius:8px;background:#FF9500;color:#fff;font-size:14px;font-weight:800;display:flex;align-items:center;justify-content:center;">Aa</span>
              <span style="font-size:16.5px;font-weight:600;color:#111;">字体大小与粗细</span>
            </div>
            <span style="font-size:14px;color:#8E8E93;">标准 ›</span>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:13px 16px;border-top:0.5px solid #E5E5EA;">
            <span style="font-size:16px;">粗体文本（更清晰）</span>
            <div class="ios-switch on"><span></span></div>
          </div>
        </div>

        <div style="background:#FFFFFF;border-radius:14px;overflow:hidden;">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:13px 16px;">
            <span style="font-size:16px;">自动锁定熄屏</span>
            <span style="font-size:14px;color:#8E8E93;">2 分钟 ›</span>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:13px 16px;border-top:0.5px solid #E5E5EA;">
            <span style="font-size:16px;">抬起唤醒屏幕</span>
            <div class="ios-switch on"><span></span></div>
          </div>
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'font-04',
    html: `
    <div class="phone" style="background:#F2F2F7;">
      ${statusBar(false, '#FFFFFF')}
      <div class="wx-nav white">
        <span style="font-size:16px;color:#007AFF;font-weight:600;">‹ 返回</span>
        <span class="wx-nav-title">字体大小与粗细</span>
        <span style="font-size:15px;color:#C7C7CC;font-weight:600;">应用</span>
      </div>

      <!-- Small Standard Preview with Real Family Chat & Photo -->
      <div style="flex:1;padding:16px 15px;display:flex;flex-direction:column;gap:12px;overflow:hidden;">
        <div style="text-align:center;font-size:12px;color:#8E8E93;">拖动或点下方大号「A」，实时预览字号变化</div>
        <div style="display:flex;align-items:flex-start;gap:10px;">
          <img src="${PHOTOS.daughter}" style="width:40px;height:40px;border-radius:8px;object-fit:cover;flex-shrink:0;" />
          <div style="background:#FFFFFF;padding:10px 13px;border-radius:12px;font-size:13.5px;color:#111;max-width:248px;line-height:1.5;box-shadow:0 1px 3px rgba(0,0,0,0.04);">
            妈，现在的字还是有点小，点最右边那个大写的 A 就能变大！
          </div>
        </div>
        <div style="display:flex;align-items:flex-start;justify-content:flex-end;gap:10px;">
          <div style="background:#95EC69;padding:10px 13px;border-radius:12px;font-size:13.5px;color:#111;max-width:236px;line-height:1.5;">
            好，我这就点最右边的大 A，顺便把咱俩春天拍的合照发你看看
          </div>
          <img src="${PHOTOS.mom}" style="width:40px;height:40px;border-radius:8px;object-fit:cover;flex-shrink:0;" />
        </div>
        <div style="display:flex;align-items:flex-start;justify-content:flex-end;gap:10px;">
          <img src="${PHOTOS.familyWidget}" style="width:160px;height:112px;border-radius:10px;object-fit:cover;box-shadow:0 2px 6px rgba(0,0,0,0.08);" />
          <img src="${PHOTOS.mom}" style="width:40px;height:40px;border-radius:8px;object-fit:cover;flex-shrink:0;" />
        </div>
      </div>

      <!-- Bottom Font Size Slider Card (TARGET: rightmost big A) -->
      <div style="background:#FFFFFF;border-radius:20px 20px 0 0;padding:20px 20px 42px;box-shadow:0 -4px 16px rgba(0,0,0,0.06);">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:18px;">
          <span style="font-size:14px;color:#8E8E93;">小</span>
          <span style="font-size:15px;font-weight:700;color:#007AFF;">当前：标准</span>
          <span style="font-size:16px;font-weight:700;color:#111;">特大号</span>
        </div>

        <div style="display:flex;align-items:center;gap:14px;">
          <span style="font-size:16px;font-weight:700;color:#666;">A</span>
          <div style="flex:1;height:4px;background:#E5E5EA;border-radius:999px;position:relative;display:flex;justify-content:space-between;align-items:center;">
            ${[0, 1, 2, 3, 4].map((i) => `<span style="width:2px;height:10px;background:#CBD5E1;position:relative;">${i === 1 ? '<span style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:24px;height:24px;border-radius:50%;background:#FFFFFF;border:2px solid #007AFF;box-shadow:0 2px 8px rgba(0,0,0,0.18);"></span>' : ''}</span>`).join('')}
          </div>
          <div data-target="circle" style="width:48px;height:48px;border-radius:14px;background:#EFF6FF;border:1.5px solid #007AFF;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:900;color:#007AFF;">
            A
          </div>
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
  {
    id: 'font-05',
    html: `
    <div class="phone" style="background:#F2F2F7;">
      ${statusBar(false, '#FFFFFF')}
      <div class="wx-nav white">
        <span style="font-size:16px;color:#007AFF;font-weight:600;">‹ 返回</span>
        <span class="wx-nav-title">字体大小与粗细</span>
        <div data-target="rect" style="background:#007AFF;color:#FFFFFF;padding:6px 14px;border-radius:8px;font-size:15px;font-weight:700;box-shadow:0 2px 8px rgba(0,122,255,0.3);">
          应用
        </div>
      </div>

      <!-- Giant Extra-Large Preview Active! -->
      <div style="flex:1;padding:16px 15px;display:flex;flex-direction:column;gap:14px;overflow:hidden;">
        <div style="text-align:center;font-size:13px;font-weight:700;color:#07C160;">已切换至「特大号粗体」预览 · 点右上角应用保存</div>
        <div style="display:flex;align-items:flex-start;gap:10px;">
          <img src="${PHOTOS.daughter}" style="width:42px;height:42px;border-radius:8px;object-fit:cover;flex-shrink:0;" />
          <div style="background:#FFFFFF;padding:13px 16px;border-radius:14px;font-size:22px;font-weight:700;color:#111;line-height:1.42;box-shadow:0 1px 3px rgba(0,0,0,0.04);">
            妈，这样看字清楚多了吧？
          </div>
        </div>
        <div style="display:flex;align-items:flex-start;justify-content:flex-end;gap:10px;">
          <div style="background:#95EC69;padding:13px 16px;border-radius:14px;font-size:22px;font-weight:700;color:#111;line-height:1.42;">
            太清楚啦，不戴老花镜也能看！
          </div>
          <img src="${PHOTOS.mom}" style="width:42px;height:42px;border-radius:8px;object-fit:cover;flex-shrink:0;" />
        </div>
        <div style="display:flex;align-items:flex-start;justify-content:flex-end;gap:10px;">
          <img src="${PHOTOS.familyWidget}" style="width:154px;height:106px;border-radius:10px;object-fit:cover;box-shadow:0 2px 6px rgba(0,0,0,0.08);" />
          <img src="${PHOTOS.mom}" style="width:42px;height:42px;border-radius:8px;object-fit:cover;flex-shrink:0;" />
        </div>
      </div>

      <div style="background:#FFFFFF;border-radius:20px 20px 0 0;padding:20px 20px 42px;box-shadow:0 -4px 16px rgba(0,0,0,0.06);">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:18px;">
          <span style="font-size:14px;color:#8E8E93;">小</span>
          <span style="font-size:14px;color:#8E8E93;">标准</span>
          <span style="font-size:18px;font-weight:800;color:#007AFF;">当前：特大号</span>
        </div>

        <div style="display:flex;align-items:center;gap:14px;">
          <span style="font-size:16px;font-weight:700;color:#666;">A</span>
          <div style="flex:1;height:5px;background:#007AFF;border-radius:999px;position:relative;display:flex;justify-content:flex-end;align-items:center;">
            <span style="width:26px;height:26px;border-radius:50%;background:#FFFFFF;border:2.5px solid #007AFF;box-shadow:0 2px 8px rgba(0,0,0,0.22);"></span>
          </div>
          <span style="font-size:30px;font-weight:900;color:#007AFF;">A</span>
        </div>
      </div>
      <div class="home-ind"></div>
    </div>`,
  },
];

async function run() {
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  const meta = {};

  for (const screen of SCREENS) {
    const doc = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body>${screen.html}</body></html>`;
    await page.setContent(doc, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts?.ready ?? Promise.resolve());

    const targetRect = await page.evaluate(() => {
      const el = document.querySelector('[data-target]');
      if (!el) return null;
      const box = el.getBoundingClientRect();
      const shape = el.getAttribute('data-target') === 'circle' ? 'circle' : 'rect';
      return {
        shape,
        cx: (box.left + box.width / 2) / 390,
        cy: (box.top + box.height / 2) / 844,
        w: box.width / 390,
        h: box.height / 844,
        r: Math.max(box.width, box.height) / 2 / 390,
      };
    });

    if (!targetRect) {
      throw new Error(`Missing [data-target] element in screen ${screen.id}`);
    }

    const outPath = path.join(OUT_DIR, `${screen.id}.jpg`);
    await page.screenshot({ path: outPath, type: 'jpeg', quality: 88 });

    const round = (n) => Math.round(n * 1000) / 1000;
    meta[screen.id] = {
      src: `./screens/${screen.id}.jpg`,
      width: 780,
      height: 1688,
      target:
        targetRect.shape === 'circle'
          ? {
              x: round(targetRect.cx),
              y: round(targetRect.cy),
              r: Math.max(0.085, Math.min(0.16, round(targetRect.r * 1.15))),
              shape: 'circle',
            }
          : {
              x: round(targetRect.cx),
              y: round(targetRect.cy),
              r: Math.max(0.09, Math.min(0.16, round(targetRect.h * 0.8))),
              shape: 'rect',
              w: Math.max(0.16, Math.min(0.94, round(targetRect.w + 0.02))),
              h: Math.max(0.055, Math.min(0.32, round(targetRect.h + 0.012))),
            },
    };
    console.log(`Rendered ${screen.id}.jpg -> target:`, JSON.stringify(meta[screen.id].target));
  }

  // Also export a crisp lightweight 128x128 Hero avatar thumbnail of Mom (~6 KB)
  const thumbCtx = await browser.newContext({
    viewport: { width: 128, height: 128 },
    deviceScaleFactor: 1,
  });
  const thumbPage = await thumbCtx.newPage();
  await thumbPage.setContent(
    `<!doctype html><html><body style="margin:0;width:128px;height:128px;overflow:hidden;"><img src="${PHOTOS.mom}" style="width:128px;height:128px;object-fit:cover;display:block;" /></body></html>`,
    { waitUntil: 'load' },
  );
  await thumbPage.screenshot({
    path: path.join(OUT_DIR, 'avatar-mom-thumb.jpg'),
    type: 'jpeg',
    quality: 86,
  });
  await thumbCtx.close();

  await browser.close();

  const tsContent = `// AUTO-GENERATED by scripts/render-real-screens.mjs — exact DOM-measured target rects
import type { TargetCircle } from '../core/types';

export interface GeneratedScreenAsset {
  src: string;
  width: number;
  height: number;
  target: TargetCircle;
}

export const GENERATED_SCREENS: Record<string, GeneratedScreenAsset> = ${JSON.stringify(meta, null, 2)};
`;
  fs.writeFileSync(META_OUT, tsContent, 'utf8');
  console.log(`\nWrote ${Object.keys(meta).length} hyper-realistic Retina screenshots + avatar-mom-thumb.jpg`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
