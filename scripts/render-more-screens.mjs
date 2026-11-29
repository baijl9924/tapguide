/**
 * Renders the 6 additional built-in tutorial flows (21 new screens) with the same
 * 390x844 @2x phone-UI kit as render-real-screens.mjs, measures every `[data-target]`
 * element and writes `src/data/generatedScreensMetaMore.ts`.
 *
 *   node scripts/render-more-screens.mjs
 *
 * Flows: 视频通话 / 发照片 / 出示付款码 / 拒接并拉黑诈骗电话 / 举报诈骗短信 / 连家里 Wi-Fi
 * All names, numbers and apps are fictional; the status bar carries a "模拟练习" tag.
 */
import { PHOTOS, BASE_CSS, statusBar, wxTabBar, MUTE_ICON, ROOT, OUT_DIR, chromium, fs, path } from './screen-kit.mjs';

const META_OUT = path.join(ROOT, 'src', 'data', 'generatedScreensMetaMore.ts');

/* ---------------------------------------------------------------- helpers */
const svg = (d, { stroke = '#fff', size = 16, sw = 2.2, fill = 'none' } = {}) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const tile = (bg, inner, size = 28, radius = 7) =>
  `<div style="width:${size}px;height:${size}px;border-radius:${radius}px;background:${bg};display:flex;align-items:center;justify-content:center;flex-shrink:0;">${inner}</div>`;
const T = (on) => (on ? 'data-target="rect"' : '');
const C = (on) => (on ? 'data-target="circle"' : '');

const I = {
  video: '<path d="m22 8-6 4 6 4V8z"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
  gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8S10 3 7.5 4.5 9 8 12 8zm0 0s2-5 4.5-3.5S15 8 12 8z"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/>',
  star: '<polygon points="12 2 15 9 22 9.5 17 14 18.5 21 12 17.5 5.5 21 7 14 2 9.5 9 9 12 2"/>',
  user: '<path d="M19 20v-1.8a4.2 4.2 0 0 0-4.2-4.2H9.2A4.2 4.2 0 0 0 5 18.2V20"/><circle cx="12" cy="7.5" r="3.6"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3z"/><path d="M20 14v3m-6 3h6"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  bt: '<polyline points="6.5 6.5 17.5 17.5 12 23 12 1 17.5 6.5 6.5 17.5"/>',
  cell: '<path d="M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 4v16"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  sound: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  hourglass: '<path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="11"/><line x1="12" y1="7.5" x2="12.01" y2="7.5"/>',
  msg: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  shieldX: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="9.5" y1="9.5" x2="14.5" y2="14.5"/><line x1="14.5" y1="9.5" x2="9.5" y2="14.5"/>',
};

const back = (label = '') =>
  `<span style="display:inline-flex;align-items:center;gap:2px;color:#007AFF;font-size:17px;"><span style="font-size:30px;line-height:20px;margin-top:-4px;">‹</span>${label}</span>`;

function wxNavBar(title, { right = '···', bg = '#EDEDED' } = {}) {
  return `<div class="wx-nav" style="background:${bg};">
    <span style="font-size:26px;color:#191919;line-height:1;">‹</span>
    <span class="wx-nav-title">${title}</span>
    <span style="font-size:18px;font-weight:800;letter-spacing:1px;min-width:24px;text-align:right;">${right}</span>
  </div>`;
}

/* --------------------------------------------------- WeChat-like chat list */
function chatList({ daughterMsg, daughterBadge = 1, target = null }) {
  const row = (avatar, name, msg, time, { badge = 0, mute = false, red = false, tgt = false, pinned = false } = {}) => `
    <div class="wx-row chat-row" ${T(tgt)} style="${pinned ? 'background:#F7F7F7;' : ''}">
      <div style="position:relative;">${avatar}${badge ? `<span class="badge-dot">${badge}</span>` : ''}</div>
      <div style="flex:1;min-width:0;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:16px;font-weight:${pinned ? 600 : 500};color:#111;">${name}</span>
          <span style="font-size:11.5px;color:#B2B2B2;">${time}</span>
        </div>
        <div style="margin-top:3px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span style="font-size:13.5px;color:${red ? '#E5252A' : '#7F7F7F'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${msg}</span>
          ${mute ? MUTE_ICON : ''}
        </div>
      </div>
    </div>`;
  const img = (src) => `<img class="avatar" src="${src}" />`;
  const glyph = (bg, d) => tile(bg, svg(d, { size: 24 }), 48, 7);
  return `
  <div class="phone" style="background:#EDEDED;">
    ${statusBar(false, '#EDEDED')}
    <div class="wx-nav" style="border-bottom:none;">
      <div style="width:44px"></div>
      <div class="wx-nav-title">微聊(4)</div>
      <div style="display:flex;gap:15px;align-items:center;">
        ${svg('<circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/>', { stroke: '#191919', size: 20, sw: 2 })}
        <span ${C(target === 'plus')} style="display:inline-flex;padding:4px;margin:-4px;border-radius:50%;">${svg('<circle cx="12" cy="12" r="9.5"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>', { stroke: '#191919', size: 21, sw: 2 })}</span>
      </div>
    </div>
    <div style="padding:2px 10px 8px;background:#EDEDED;">
      <div style="height:34px;border-radius:6px;background:#FFFFFF;display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;color:#A6A6A6;">
        ${svg('<circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.5" y2="16.5"/>', { stroke: '#A6A6A6', size: 14, sw: 2.1 })} 搜索
      </div>
    </div>
    <div style="flex:1;background:#FFFFFF;overflow:hidden;">
      ${row(img(PHOTOS.daughter), '宝贝闺女', daughterMsg, '09:38', { badge: daughterBadge, pinned: true, tgt: target === 'daughter' })}
      ${row(`<div style="width:48px;height:48px;border-radius:7px;background:#E5E7EB;padding:2.5px;display:grid;grid-template-columns:1fr 1fr;gap:2px;">
          <img src="${PHOTOS.mom}" style="width:100%;height:100%;object-fit:cover;border-radius:2.5px;" /><img src="${PHOTOS.dad}" style="width:100%;height:100%;object-fit:cover;border-radius:2.5px;" />
          <img src="${PHOTOS.daughter}" style="width:100%;height:100%;object-fit:cover;border-radius:2.5px;" /><img src="${PHOTOS.lotus}" style="width:100%;height:100%;object-fit:cover;border-radius:2.5px;" /></div>`,
        '相亲相爱一家人 (6)', '大伯：[图片] 老家院子里的柿子红了', '09:12', { mute: true, pinned: true })}
      ${row(img(PHOTOS.dad), '老伴儿', '我去楼下取个快递，钥匙在鞋柜上', '08:56')}
      ${row(img(PHOTOS.veggies), '阳光小区买菜团购群', '团长：今天的青菜 3 块一斤，要的接龙', '昨天', { mute: true })}
      ${row(glyph('linear-gradient(145deg,#2AAE67,#07C160)', '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>'), '支付通知', '微聊支付凭证：买菜 ¥18.50', '昨天')}
      ${row(img(PHOTOS.hospitalBanner), '市第一人民医院服务号', '秋季老年人免费体检预约已开放', '周四')}
      ${row(img(PHOTOS.lotus), '夕阳红健身姐妹群 (18)', '王姐：今晚七点南门广场集合', '周三', { mute: true })}
      ${row(img(PHOTOS.doctor), '家庭医生张主任', '阿姨，天冷了降压药记得按时吃', '11月20日')}
      ${row(glyph('linear-gradient(145deg,#FB923C,#EA580C)', I.card), '阳光小区快递驿站', '您的包裹已入库，取件码 3-2-108', '11月19日')}
    </div>
    ${wxTabBar(0)}
    <div class="home-ind"></div>
  </div>`;
}

/* ----------------------------------------------------------- chat window */
function bubble(side, html, avatar) {
  const isMe = side === 'me';
  return `<div style="display:flex;align-items:flex-start;gap:9px;${isMe ? 'justify-content:flex-end;' : ''}">
    ${isMe ? '' : `<img src="${avatar}" style="width:40px;height:40px;border-radius:6px;object-fit:cover;flex-shrink:0;" />`}
    <div style="background:${isMe ? '#95EC69' : '#FFFFFF'};padding:10px 13px;border-radius:6px;max-width:246px;font-size:15px;line-height:1.48;color:#111;">${html}</div>
    ${isMe ? `<img src="${avatar}" style="width:40px;height:40px;border-radius:6px;object-fit:cover;flex-shrink:0;" />` : ''}
  </div>`;
}

function chatWindow({ messages, targetPlus = false, panel = null, sheet = null }) {
  return `
  <div class="phone" style="background:#EDEDED;">
    ${statusBar(false, '#EDEDED')}
    ${wxNavBar('宝贝闺女')}
    <div style="flex:1;padding:14px 12px;display:flex;flex-direction:column;gap:15px;overflow:hidden;justify-content:flex-start;">
      ${messages}
    </div>
    <div style="background:#F7F7F7;border-top:0.5px solid rgba(0,0,0,0.1);padding:8px 10px ${panel ? '8px' : '30px'};display:flex;align-items:center;gap:9px;">
      ${svg('<circle cx="12" cy="12" r="9.5"/><path d="M9 9.5a4 4 0 0 1 0 5M12 7.5a7 7 0 0 1 0 9"/>', { stroke: '#191919', size: 28, sw: 1.6 })}
      <div style="flex:1;height:38px;border-radius:6px;background:#FFFFFF;"></div>
      ${svg('<circle cx="12" cy="12" r="9.5"/><path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8"/><line x1="9" y1="9.5" x2="9.01" y2="9.5"/><line x1="15" y1="9.5" x2="15.01" y2="9.5"/>', { stroke: '#191919', size: 28, sw: 1.6 })}
      <span ${C(targetPlus)} style="display:inline-flex;border-radius:50%;">${svg('<circle cx="12" cy="12" r="9.5"/><line x1="12" y1="7.5" x2="12" y2="16.5"/><line x1="7.5" y1="12" x2="16.5" y2="12"/>', { stroke: '#191919', size: 30, sw: 1.6 })}</span>
    </div>
    ${panel ?? ''}
    ${sheet ?? ''}
    <div class="home-ind"></div>
  </div>`;
}

function plusPanel(target) {
  const items = [
    ['album', '相册', I.image],
    ['shoot', '拍摄', I.camera],
    ['video', '视频通话', I.video],
    ['loc', '位置', I.pin],
    ['red', '红包', I.gift],
    ['transfer', '转账', I.card],
    ['voice', '语音输入', I.mic],
    ['fav', '收藏', I.star],
  ];
  return `<div style="background:#F7F7F7;border-top:0.5px solid rgba(0,0,0,0.08);padding:22px 18px 40px;display:grid;grid-template-columns:repeat(4,1fr);row-gap:20px;">
    ${items
      .map(
        ([k, label, d]) => `<div ${T(k === target)} style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:4px 0;border-radius:12px;">
        ${tile('#FFFFFF', svg(d, { stroke: '#2B2B2B', size: 28, sw: 1.7 }), 60, 14)}
        <span style="font-size:12.5px;color:#4B4B4B;">${label}</span></div>`,
      )
      .join('')}
  </div>`;
}

function dim(inner) {
  return `<div style="position:absolute;inset:0;background:rgba(0,0,0,0.42);z-index:30;display:flex;flex-direction:column;justify-content:flex-end;">${inner}</div>`;
}

/* ------------------------------------------------------ iOS-like settings */
function iosRow({ icon, label, value = '', chevron = true, toggle = null, tgt = false, color = '#111', sub = '' }) {
  return `<div ${T(tgt)} style="display:flex;align-items:center;gap:13px;padding:${sub ? '9px' : '12px'} 16px;background:#FFFFFF;position:relative;">
    ${icon ?? ''}
    <div style="flex:1;min-width:0;">
      <div style="font-size:16.5px;color:${color};">${label}</div>
      ${sub ? `<div style="font-size:12.5px;color:#8E8E93;margin-top:2px;">${sub}</div>` : ''}
    </div>
    ${value ? `<span style="font-size:16px;color:#8E8E93;">${value}</span>` : ''}
    ${toggle === null ? '' : `<span class="ios-switch ${toggle ? 'on' : 'off'}"><span></span></span>`}
    ${chevron && toggle === null ? '<span style="color:#C4C4C7;font-size:20px;margin-left:2px;">›</span>' : ''}
  </div>`;
}
const iosGroup = (rows) =>
  `<div style="margin:0 16px 22px;border-radius:12px;overflow:hidden;background:#FFFFFF;flex-shrink:0;">${rows
    .map((r, i) => (i ? `<div style="height:0.5px;background:#E3E3E8;margin-left:${r.includes('ios-ico') ? '57px' : '16px'};"></div>` : '') + r)
    .join('')}</div>`;
const iosIco = (bg, d) => `<span class="ios-ico">${tile(bg, svg(d, { size: 17, sw: 2.2 }), 29, 7)}</span>`;

/* ------------------------------------------------------- iOS phone (calls) */
function iosPhoneTabs(active) {
  const tabs = [
    ['个人收藏', I.star],
    ['最近通话', '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>'],
    ['通讯录', I.user],
    ['拨号键盘', '<circle cx="6" cy="6" r="1.5"/><circle cx="12" cy="6" r="1.5"/><circle cx="18" cy="6" r="1.5"/><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/><circle cx="12" cy="18" r="1.5"/>'],
    ['语音留言', '<circle cx="6.5" cy="12" r="4"/><circle cx="17.5" cy="12" r="4"/><line x1="6.5" y1="16" x2="17.5" y2="16"/>'],
  ];
  return `<div style="height:82px;padding-bottom:22px;background:#F9F9F9;border-top:0.5px solid rgba(0,0,0,0.12);display:grid;grid-template-columns:repeat(5,1fr);align-items:center;">
    ${tabs
      .map(([l, d], i) => {
        const col = i === active ? '#007AFF' : '#8E8E93';
        return `<div style="display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10px;color:${col};">${svg(d, { stroke: col, size: 24, sw: 1.9 })}<span>${l}</span></div>`;
      })
      .join('')}
  </div>`;
}

const SCAM_NUMBER = '+86 170 1234 8823';

function recentsList({ target }) {
  const r = (name, sub, time, { red = false, tgtInfo = false, tag = '' } = {}) => `
    <div style="display:flex;align-items:center;gap:12px;padding:10px 16px 10px 26px;background:#FFFFFF;position:relative;">
      <div style="flex:1;min-width:0;border-bottom:0.5px solid #E5E5EA;padding-bottom:10px;margin-bottom:-10px;display:flex;align-items:center;gap:10px;">
        <div style="flex:1;min-width:0;">
          <div style="font-size:17px;font-weight:600;color:${red ? '#FF3B30' : '#111'};display:flex;align-items:center;gap:6px;">${name}${tag}</div>
          <div style="font-size:13.5px;color:#8E8E93;margin-top:2px;">${sub}</div>
        </div>
        <span style="font-size:15px;color:#8E8E93;">${time}</span>
        <span ${C(tgtInfo)} style="display:inline-flex;border-radius:50%;">${svg(I.info, { stroke: '#007AFF', size: 24, sw: 1.8 })}</span>
      </div>
    </div>`;
  return `
  <div class="phone" style="background:#FFFFFF;">
    ${statusBar(false, '#FFFFFF')}
    <div style="padding:6px 16px 0;display:flex;justify-content:space-between;align-items:center;">
      <div style="display:flex;background:#EEEEEF;border-radius:9px;padding:2px;font-size:13.5px;font-weight:600;">
        <span style="background:#fff;border-radius:7px;padding:5px 18px;box-shadow:0 1px 3px rgba(0,0,0,0.12);">所有通话</span>
        <span style="padding:5px 18px;color:#333;">未接来电</span>
      </div>
      <span style="color:#007AFF;font-size:17px;">编辑</span>
    </div>
    <div style="padding:14px 16px 8px;font-size:32px;font-weight:800;">最近通话</div>
    <div style="flex:1;overflow:hidden;">
      ${r(SCAM_NUMBER, '中国 · 未接来电', '09:41', { red: true, tgtInfo: target === 'info', tag: '<span style="font-size:11px;font-weight:700;color:#fff;background:#FF3B30;border-radius:4px;padding:1px 5px;">疑似诈骗</span>' })}
      ${r('宝贝闺女', '手机 · 视频通话 12 分钟', '昨天')}
      ${r('老伴儿', '手机', '昨天')}
      ${r('社区医院 张主任', '工作电话', '星期四')}
      ${r('+86 400 820 1234', '上海 · 快递服务', '星期三')}
      ${r('宝贝闺女', '手机 · 未接来电', '星期二', { red: true })}
      ${r('物业 刘师傅', '手机', '11月20日')}
      ${r('儿子', '手机 · 18 分钟', '11月18日')}
    </div>
    ${iosPhoneTabs(1)}
    <div class="home-ind"></div>
  </div>`;
}

/* ------------------------------------------------------ iOS messages (SMS) */
const SCAM_SMS =
  '【快递理赔中心】您好，您的包裹在运输途中丢失，按规定可获 3 倍赔偿 ¥268。请点击 <span style="color:#007AFF;text-decoration:underline;">http://kd-lipei.cn/r8x</span> 填写银行卡信息办理退款，24 小时内有效。';

function smsList(targetRow) {
  const row = (avatar, name, msg, time, { tgt = false, unread = false } = {}) => `
    <div ${T(tgt)} style="display:flex;align-items:flex-start;gap:11px;padding:11px 16px 11px 10px;background:#FFFFFF;">
      <span style="width:9px;height:9px;border-radius:50%;background:${unread ? '#007AFF' : 'transparent'};margin-top:21px;flex-shrink:0;"></span>
      ${avatar}
      <div style="flex:1;min-width:0;border-bottom:0.5px solid #E5E5EA;padding-bottom:11px;margin-bottom:-11px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:16.5px;font-weight:600;color:#111;">${name}</span>
          <span style="font-size:14px;color:#8E8E93;">${time} ›</span>
        </div>
        <div style="font-size:14.5px;color:#8E8E93;line-height:1.4;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${msg}</div>
      </div>
    </div>`;
  const grey = (letter) => `<div style="width:46px;height:46px;border-radius:50%;background:linear-gradient(180deg,#A5A9B3,#868B96);color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:600;flex-shrink:0;">${letter}</div>`;
  const photo = (src) => `<img src="${src}" style="width:46px;height:46px;border-radius:50%;object-fit:cover;flex-shrink:0;" />`;
  return `
  <div class="phone" style="background:#FFFFFF;">
    ${statusBar(false, '#FFFFFF')}
    <div style="padding:6px 16px 0;display:flex;justify-content:space-between;color:#007AFF;font-size:17px;"><span>编辑</span>${svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>', { stroke: '#007AFF', size: 22, sw: 2 })}</div>
    <div style="padding:8px 16px 8px;font-size:32px;font-weight:800;">信息</div>
    <div style="margin:0 16px 8px;height:36px;border-radius:10px;background:#EEEEEF;display:flex;align-items:center;gap:6px;padding:0 10px;color:#8E8E93;font-size:16px;">${svg('<circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/>', { stroke: '#8E8E93', size: 16, sw: 2.2 })}搜索</div>
    <div style="flex:1;overflow:hidden;">
      ${row(grey('#'), '1069 5521 8823', SCAM_SMS.replace(/<[^>]+>/g, ''), '09:40', { tgt: targetRow, unread: true })}
      ${row(photo(PHOTOS.daughter), '宝贝闺女', '妈，你的验证码千万别告诉别人哈，银行和快递都不会要的', '昨天')}
      ${row(grey('居'), '阳光社区居委会', '【阳光社区】周六上午在活动室开展防诈骗讲座，欢迎叔叔阿姨参加。', '星期四')}
      ${row(grey('1'), '10086', '尊敬的客户，您本月套餐剩余通用流量 12.6GB，通话 352 分钟。', '星期三')}
      ${row(grey('医'), '市第一人民医院', '王秀兰您好，您预约的 11月29日 上午内科门诊请携带医保卡。', '星期二')}
      ${row(grey('9'), '95588 银行', '您尾号 4821 的卡于 11月18日 收到养老金 ¥3,260.00。', '11月18日')}
    </div>
    <div class="home-ind"></div>
  </div>`;
}

function smsThread({ sheet = null }) {
  return `
  <div class="phone" style="background:#FFFFFF;">
    ${statusBar(false, '#F7F7F7')}
    <div style="background:#F7F7F7;padding:4px 14px 10px;display:flex;align-items:flex-start;justify-content:space-between;border-bottom:0.5px solid #DADADA;">
      ${back('')}
      <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
        <div style="width:52px;height:52px;border-radius:50%;background:linear-gradient(180deg,#A5A9B3,#868B96);color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:600;">#</div>
        <span style="font-size:12px;color:#111;">1069 5521 8823 ›</span>
      </div>
      <span style="width:24px;"></span>
    </div>
    <div style="flex:1;padding:16px 14px;display:flex;flex-direction:column;gap:10px;overflow:hidden;">
      <div style="text-align:center;font-size:12px;color:#8E8E93;">短信 · 今天 09:40</div>
      <div style="align-self:flex-start;background:#E9E9EB;border-radius:18px;padding:10px 14px;max-width:290px;font-size:16px;line-height:1.5;color:#111;">${SCAM_SMS}</div>
      <div style="margin-top:18px;text-align:center;font-size:13px;color:#8E8E93;line-height:1.6;">
        此发件人不在您的通讯录中。<br/>
        <span ${T(!sheet)} style="display:inline-block;color:#007AFF;font-size:15px;font-weight:600;padding:6px 14px;border-radius:8px;">报告垃圾信息</span>
      </div>
    </div>
    <div style="padding:8px 12px 30px;display:flex;align-items:center;gap:10px;border-top:0.5px solid #E5E5EA;">
      ${tile('#E9E9EB', svg('<line x1="12" y1="6" x2="12" y2="18"/><line x1="6" y1="12" x2="18" y2="12"/>', { stroke: '#8E8E93', size: 18, sw: 2.4 }), 32, 16)}
      <div style="flex:1;height:36px;border-radius:18px;border:1px solid #D1D1D6;padding:0 14px;display:flex;align-items:center;color:#C7C7CC;font-size:16px;">短信</div>
    </div>
    ${sheet ?? ''}
    <div class="home-ind"></div>
  </div>`;
}

function iosActionSheet({ title, actions }) {
  return dim(`<div style="padding:0 8px 34px;display:flex;flex-direction:column;gap:8px;">
    <div style="background:rgba(250,250,250,0.97);border-radius:14px;overflow:hidden;">
      ${title ? `<div style="padding:14px 18px;text-align:center;font-size:13px;color:#8E8E93;line-height:1.45;border-bottom:0.5px solid #D9D9DE;">${title}</div>` : ''}
      ${actions
        .map(
          (a, i) =>
            `<div ${T(a.tgt)} style="height:58px;display:flex;align-items:center;justify-content:center;font-size:19px;color:${a.color ?? '#007AFF'};${i ? 'border-top:0.5px solid #D9D9DE;' : ''}">${a.label}</div>`,
        )
        .join('')}
    </div>
    <div style="background:#FFFFFF;border-radius:14px;height:58px;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:600;color:#007AFF;">取消</div>
  </div>`);
}

/* ================================================================ SCREENS */
const SCREENS = [];
const add = (id, html) => SCREENS.push({ id, html });

/* ---------- FLOW: 给孩子打视频电话 (4) ---------- */
const videoMsgs = `
  <div style="text-align:center;font-size:11.5px;color:#999;">昨天 21:10</div>
  ${bubble('them', '妈，明天降温了，出门记得多穿件外套', PHOTOS.daughter)}
  ${bubble('me', '知道啦，你在学校也别冻着', PHOTOS.mom)}
  <div style="text-align:center;font-size:11.5px;color:#999;">晚上 19:02</div>
  ${bubble('them', '妈，吃完饭了没？我刚下课，咱视频一下呗，想看看你和爸 😊', PHOTOS.daughter)}
  ${bubble('them', '你点下面的加号，再点「视频通话」就行', PHOTOS.daughter)}`;
add('video-01', chatList({ daughterMsg: '妈，咱视频一下呗，想看看你和爸', daughterBadge: 2, target: 'daughter' }));
add('video-02', chatWindow({ messages: videoMsgs, targetPlus: true }));
add('video-03', chatWindow({ messages: videoMsgs, panel: plusPanel('video') }));
add(
  'video-04',
  chatWindow({
    messages: videoMsgs,
    panel: plusPanel(null),
    sheet: dim(`<div style="background:#FFFFFF;border-radius:12px 12px 0 0;overflow:hidden;padding-bottom:30px;">
      <div ${T(true)} style="height:60px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:18px;color:#111;">${svg(I.video, { stroke: '#111', size: 22, sw: 1.9 })}视频通话</div>
      <div style="height:0.5px;background:#E5E5E5;"></div>
      <div style="height:60px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:18px;color:#111;">${svg(I.phone, { stroke: '#111', size: 20, sw: 1.9 })}语音通话</div>
      <div style="height:8px;background:#F2F2F2;"></div>
      <div style="height:58px;display:flex;align-items:center;justify-content:center;font-size:18px;color:#111;">取消</div>
    </div>`),
  }),
);

/* ---------- FLOW: 把照片发给孩子 (4) ---------- */
const photoMsgs = `
  <div style="text-align:center;font-size:11.5px;color:#999;">昨天 20:30</div>
  ${bubble('me', '闺女，明天我和你王阿姨去人民公园转转', PHOTOS.mom)}
  ${bubble('them', '好呀，带上水杯，走累了就歇会儿', PHOTOS.daughter)}
  <div style="text-align:center;font-size:11.5px;color:#999;">上午 10:15</div>
  ${bubble('them', '妈，听说公园荷花开了？拍几张照片发我看看呗！', PHOTOS.daughter)}
  ${bubble('me', '拍了好多，我找找怎么发', PHOTOS.mom)}`;
add('photo-01', chatWindow({ messages: photoMsgs, targetPlus: true }));
add('photo-02', chatWindow({ messages: photoMsgs, panel: plusPanel('album') }));

function photoPicker(selected) {
  const pics = [
    [PHOTOS.lotus, 'center'],
    [PHOTOS.familyWidget, 'center'],
    [PHOTOS.marketGate, 'center'],
    [PHOTOS.veggies, 'center'],
    [PHOTOS.wallpaper, 'center'],
    [PHOTOS.lotus, '20% 30%'],
    [PHOTOS.hospitalBanner, 'center'],
    [PHOTOS.familyWidget, '70% 40%'],
    [PHOTOS.wallpaper, '80% 70%'],
    [PHOTOS.veggies, '30% 70%'],
    [PHOTOS.marketGate, '70% 30%'],
    [PHOTOS.lotus, '80% 80%'],
    [PHOTOS.mapCity, 'center'],
    [PHOTOS.familyWidget, '20% 80%'],
    [PHOTOS.wallpaper, '20% 20%'],
    [PHOTOS.veggies, '80% 20%'],
    [PHOTOS.lotus, '50% 10%'],
    [PHOTOS.marketGate, '20% 80%'],
    [PHOTOS.hospitalBanner, '80% 50%'],
    [PHOTOS.familyWidget, '50% 10%'],
  ];
  return `
  <div class="phone" style="background:#111111;color:#fff;">
    ${statusBar(true, '#111111')}
    <div style="height:46px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;">
      <span style="font-size:16px;">取消</span>
      <span style="display:inline-flex;align-items:center;gap:6px;background:#2C2C2C;border-radius:999px;padding:5px 12px;font-size:15px;font-weight:600;">最近项目 <span style="font-size:11px;">▼</span></span>
      <span style="width:32px;"></span>
    </div>
    <div style="flex:1;display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:96px;gap:2px;overflow:hidden;align-content:start;">
      ${pics
        .map(([src, pos], i) => {
          const isFirst = i === 0;
          const sel = isFirst && selected;
          return `<div style="position:relative;overflow:hidden;">
            <img src="${src}" style="width:100%;height:100%;object-fit:cover;object-position:${pos};display:block;${sel ? 'opacity:0.75;' : ''}" />
            <span ${C(isFirst && !selected)} style="position:absolute;top:5px;right:5px;width:26px;height:26px;border-radius:50%;${
              sel ? 'background:#07C160;border:2px solid #07C160;' : 'background:rgba(0,0,0,0.18);border:2px solid #fff;'
            }display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;color:#fff;">${sel ? '1' : ''}</span>
          </div>`;
        })
        .join('')}
    </div>
    <div style="height:86px;padding:12px 16px 30px;background:#1E1E1E;display:flex;align-items:center;justify-content:space-between;">
      <span style="font-size:16px;color:${selected ? '#fff' : '#666'};">预览</span>
      <span style="display:inline-flex;align-items:center;gap:6px;font-size:15px;color:#ddd;"><span style="width:18px;height:18px;border-radius:50%;border:1.5px solid #bbb;"></span>原图</span>
      <span ${T(selected)} style="background:${selected ? '#07C160' : '#2E4D3A'};color:${selected ? '#fff' : '#8AA595'};border-radius:6px;padding:8px 18px;font-size:16px;font-weight:600;">发送${selected ? '(1)' : ''}</span>
    </div>
    <div class="home-ind light"></div>
  </div>`;
}
add('photo-03', photoPicker(false));
add('photo-04', photoPicker(true));

/* ---------- FLOW: 买菜出示付款码 (3) ---------- */
add('pay-01', chatList({ daughterMsg: '妈，买菜扫码付钱不会的话按我教的练练', target: 'plus' }));
add(
  'pay-02',
  (() => {
    const base = chatList({ daughterMsg: '妈，买菜扫码付钱不会的话按我教的练练' });
    const menu = `<div style="position:absolute;top:92px;right:10px;z-index:30;">
      <div style="position:absolute;top:-7px;right:16px;width:14px;height:14px;background:#4C4C4C;transform:rotate(45deg);border-radius:2px;"></div>
      <div style="position:relative;width:172px;background:#4C4C4C;border-radius:8px;padding:4px 0;box-shadow:0 8px 24px rgba(0,0,0,0.3);">
        ${[
          ['群聊', I.msg, false],
          ['添加朋友', I.userPlus, false],
          ['扫一扫', I.scan, false],
          ['收付款', I.qr, true],
        ]
          .map(
            ([l, d, t], i) => `<div ${T(t)} style="height:54px;display:flex;align-items:center;gap:14px;padding:0 18px;color:#fff;font-size:16.5px;${i ? 'border-top:0.5px solid rgba(255,255,255,0.12);' : ''}">${svg(d, { stroke: '#fff', size: 22, sw: 1.8 })}${l}</div>`,
          )
          .join('')}
      </div>
    </div>`;
    return base.replace('<div class="home-ind"></div>', `${menu}<div class="home-ind"></div>`);
  })(),
);
add(
  'pay-03',
  `
  <div class="phone" style="background:#2AAE67;">
    ${statusBar(true, '#2AAE67')}
    <div class="wx-nav" style="background:#2AAE67;border:none;color:#fff;">
      <span style="font-size:26px;line-height:1;">‹</span><span class="wx-nav-title" style="color:#fff;">收付款</span><span style="font-size:18px;font-weight:800;">···</span>
    </div>
    <div style="margin:10px 12px 0;background:#FFFFFF;border-radius:10px;overflow:hidden;">
      <div style="display:flex;align-items:center;gap:8px;padding:16px 18px;border-bottom:0.5px solid #EEE;color:#2AAE67;font-size:16px;font-weight:600;">
        ${svg(I.card, { stroke: '#2AAE67', size: 20, sw: 2 })} 向商家付款
      </div>
      <div style="padding:20px 22px 10px;display:flex;flex-direction:column;align-items:center;gap:16px;">
        <div style="width:100%;height:72px;border-radius:6px;background:repeating-linear-gradient(90deg,#D9D9D9 0 3px,transparent 3px 6px,#D9D9D9 6px 7px,transparent 7px 11px);filter:blur(3px);opacity:0.75;"></div>
        <div style="position:relative;width:190px;height:190px;">
          <div style="position:absolute;inset:0;background:conic-gradient(from 45deg,#E5E5E5 0 25%,#F1F1F1 0 50%,#E5E5E5 0 75%,#F1F1F1 0) 0 0/24px 24px;filter:blur(4px);border-radius:8px;"></div>
          <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">
            <div ${T(true)} style="background:#FFFFFF;border:1.5px solid #2AAE67;color:#2AAE67;border-radius:999px;padding:10px 20px;font-size:16px;font-weight:700;box-shadow:0 4px 14px rgba(42,174,103,0.22);">点击显示付款码</div>
          </div>
        </div>
        <div style="font-size:12.5px;color:#999;">为保护资金安全，付款码不要发给别人</div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;padding:15px 18px;border-top:0.5px solid #EEE;font-size:15px;">
        <span style="display:flex;align-items:center;gap:10px;">${tile('#F5A623', svg(I.card, { size: 14 }), 22, 5)}零钱</span><span style="color:#999;">优先使用此付款方式 ›</span>
      </div>
    </div>
    <div style="margin:10px 12px 0;background:#FFFFFF;border-radius:10px;overflow:hidden;">
      ${[
        ['二维码收款', '#2AAE67', I.qr],
        ['群收款', '#F5A623', I.users],
        ['面对面红包', '#FA5151', I.gift],
      ]
        .map(
          ([l, c, d], i) => `<div style="display:flex;align-items:center;gap:12px;padding:16px 18px;${i ? 'border-top:0.5px solid #EEE;' : ''}font-size:16px;">${tile(c, svg(d, { size: 16 }), 26, 6)}${l}<span style="margin-left:auto;color:#C2C2C2;font-size:18px;">›</span></div>`,
        )
        .join('')}
    </div>
    <div class="home-ind light"></div>
  </div>`,
);

/* ---------- FLOW: 拒接并拉黑诈骗电话 (4) ---------- */
add(
  'call-01',
  `
  <div class="phone" style="background:linear-gradient(180deg,#3B4252 0%,#1F2430 55%,#11141B 100%);color:#fff;">
    ${statusBar(true, 'transparent')}
    <div style="padding:40px 24px 0;text-align:center;">
      <div style="display:inline-flex;align-items:center;gap:6px;background:#FF3B30;color:#fff;font-size:14px;font-weight:700;border-radius:999px;padding:5px 14px;">${svg(I.shieldX, { size: 16 })}疑似诈骗</div>
      <div style="margin-top:18px;font-size:34px;font-weight:500;letter-spacing:0.5px;">${SCAM_NUMBER}</div>
      <div style="margin-top:8px;font-size:16px;color:rgba(255,255,255,0.72);">自称「银行客服」· 已被 1,203 人标记</div>
      <div style="margin-top:4px;font-size:14px;color:rgba(255,255,255,0.5);">中国 · 来电</div>
    </div>
    <div style="margin:44px 22px 0;background:rgba(255,59,48,0.16);border:1px solid rgba(255,59,48,0.45);border-radius:14px;padding:14px 16px;font-size:14.5px;line-height:1.6;color:#FFD9D6;">
      陌生人说「账户异常、要转到安全账户」「退款要填银行卡」都是骗子。真有事，孩子和银行不会这样打电话。
    </div>
    <div style="flex:1;"></div>
    <div style="display:flex;justify-content:space-around;padding:0 30px;font-size:14px;color:rgba(255,255,255,0.8);margin-bottom:30px;">
      <span style="display:flex;flex-direction:column;align-items:center;gap:6px;">${svg('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>', { size: 26, sw: 1.8 })}提醒我</span>
      <span style="display:flex;flex-direction:column;align-items:center;gap:6px;">${svg(I.msg, { size: 26, sw: 1.8 })}信息</span>
    </div>
    <div style="display:flex;justify-content:space-around;padding:0 30px 70px;">
      <div style="display:flex;flex-direction:column;align-items:center;gap:10px;font-size:15px;">
        <div ${C(true)} style="width:76px;height:76px;border-radius:50%;background:#FF3B30;display:flex;align-items:center;justify-content:center;">
          <div style="transform:rotate(135deg);display:flex;">${svg(I.phone, { size: 34, sw: 0, fill: '#fff' })}</div>
        </div>拒绝
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:10px;font-size:15px;">
        <div style="width:76px;height:76px;border-radius:50%;background:#34C759;display:flex;align-items:center;justify-content:center;">${svg(I.phone, { size: 34, sw: 0, fill: '#fff' })}</div>接听
      </div>
    </div>
    <div class="home-ind light"></div>
  </div>`,
);
add('call-02', recentsList({ target: 'info' }));
add(
  'call-03',
  `
  <div class="phone" style="background:#F2F2F7;">
    ${statusBar(false, '#F2F2F7')}
    <div style="padding:4px 16px;display:flex;justify-content:space-between;">${back('最近通话')}<span style="color:#007AFF;font-size:17px;">编辑</span></div>
    <div style="display:flex;flex-direction:column;align-items:center;padding:6px 16px 18px;">
      <div style="width:84px;height:84px;border-radius:50%;background:linear-gradient(180deg,#A5A9B3,#868B96);display:flex;align-items:center;justify-content:center;">${svg(I.user, { size: 46, sw: 1.6 })}</div>
      <div style="margin-top:10px;font-size:26px;font-weight:600;">${SCAM_NUMBER}</div>
      <div style="margin-top:4px;font-size:14px;color:#FF3B30;font-weight:600;">疑似诈骗 · 1,203 人标记</div>
      <div style="margin-top:16px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:100%;">
        ${[['信息', I.msg], ['通话', I.phone], ['视频', I.video], ['邮件', '<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22 6 12 13 2 6"/>']]
          .map(([l, d]) => `<div style="background:#FFFFFF;border-radius:12px;padding:10px 0;display:flex;flex-direction:column;align-items:center;gap:4px;color:#007AFF;font-size:12px;">${svg(d, { stroke: '#007AFF', size: 22, sw: 1.9 })}${l}</div>`)
          .join('')}
      </div>
    </div>
    ${iosGroup([
      `<div style="padding:12px 16px;"><div style="font-size:14px;color:#111;">今天</div><div style="margin-top:4px;font-size:14px;color:#8E8E93;">09:41　未接来电</div><div style="font-size:14px;color:#8E8E93;">09:13　未接来电</div></div>`,
    ])}
    ${iosGroup([iosRow({ label: '发送信息', color: '#007AFF', chevron: false }), iosRow({ label: '共享我的位置', color: '#007AFF', chevron: false }), iosRow({ label: '新建联系人', color: '#007AFF', chevron: false })])}
    ${iosGroup([iosRow({ label: '阻止此来电号码', color: '#FF3B30', chevron: false, tgt: true })])}
    <div style="flex:1;"></div>
    <div class="home-ind"></div>
  </div>`,
);
add(
  'call-04',
  (() => {
    const html = SCREENS.find((s) => s.id === 'call-03').html.replace('data-target="rect"', '');
    return html.replace(
      '<div class="home-ind"></div>',
      `${iosActionSheet({
        title: '您将不会收到来自被阻止号码的电话、信息或 FaceTime 通话。',
        actions: [{ label: '阻止此号码', color: '#FF3B30', tgt: true }],
      })}<div class="home-ind"></div>`,
    );
  })(),
);

/* ---------- FLOW: 举报诈骗短信 (3) ---------- */
add('sms-01', smsList(true));
add('sms-02', smsThread({}));
add(
  'sms-03',
  smsThread({
    sheet: iosActionSheet({
      title: '此发件人的信息将被删除，并报告给运营商。',
      actions: [{ label: '删除并报告垃圾信息', color: '#FF3B30', tgt: true }],
    }),
  }),
);

/* ---------- FLOW: 连接家里 Wi-Fi (step 1 reuses font-01 desktop) ---------- */
add(
  'wifi-02',
  `
  <div class="phone" style="background:#F2F2F7;">
    ${statusBar(false, '#F2F2F7')}
    <div style="padding:10px 16px 12px;font-size:32px;font-weight:800;">设置</div>
    <div style="margin:0 16px 12px;height:36px;border-radius:10px;background:#E3E3E8;display:flex;align-items:center;gap:6px;padding:0 10px;color:#8E8E93;font-size:16px;">${svg('<circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/>', { stroke: '#8E8E93', size: 16, sw: 2.2 })}搜索</div>
    ${iosGroup([
      `<div style="display:flex;align-items:center;gap:13px;padding:12px 16px;"><img src="${PHOTOS.mom}" style="width:58px;height:58px;border-radius:50%;object-fit:cover;" /><div style="flex:1;"><div style="font-size:20px;font-weight:600;">王秀兰</div><div style="font-size:13px;color:#8E8E93;margin-top:2px;">账户、云盘、媒体与购买项目</div></div><span style="color:#C4C4C7;font-size:20px;">›</span></div>`,
    ])}
    ${iosGroup([
      iosRow({ icon: iosIco('#FF9500', I.plane), label: '飞行模式', toggle: false }),
      iosRow({ icon: iosIco('#007AFF', I.wifi), label: '无线局域网', value: '未连接', tgt: true }),
      iosRow({ icon: iosIco('#007AFF', I.bt), label: '蓝牙', value: '打开' }),
      iosRow({ icon: iosIco('#34C759', I.cell), label: '蜂窝网络' }),
    ])}
    ${iosGroup([
      iosRow({ icon: iosIco('#FF3B30', I.bell), label: '通知' }),
      iosRow({ icon: iosIco('#FF2D55', I.sound), label: '声音与触感' }),
      iosRow({ icon: iosIco('#5856D6', I.moon), label: '专注模式' }),
      iosRow({ icon: iosIco('#5856D6', I.hourglass), label: '屏幕使用时间' }),
    ])}
    ${iosGroup([
      iosRow({ icon: iosIco('#8E8E93', I.gear), label: '通用' }),
      iosRow({ icon: iosIco('#8E8E93', I.sliders), label: '控制中心' }),
      iosRow({ icon: iosIco('#007AFF', I.sun), label: '显示与亮度' }),
    ])}
    <div class="home-ind"></div>
  </div>`,
);
const wifiNet = (name, { lock = true, strong = 3, tgt = false } = {}) =>
  `<div ${T(tgt)} style="display:flex;align-items:center;gap:10px;padding:12px 16px;background:#FFFFFF;">
    <span style="width:18px;"></span>
    <span style="flex:1;font-size:16.5px;">${name}</span>
    ${lock ? svg(I.lock, { stroke: '#111', size: 15, sw: 2.2 }) : ''}
    ${svg(strong >= 3 ? I.wifi : '<path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><path d="M5 12.55a11 11 0 0 1 14.08 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>', { stroke: '#111', size: 18, sw: 2.2 })}
    ${svg(I.info, { stroke: '#007AFF', size: 22, sw: 1.8 })}
  </div>`;
add(
  'wifi-03',
  `
  <div class="phone" style="background:#F2F2F7;">
    ${statusBar(false, '#F2F2F7')}
    <div style="padding:4px 16px;display:flex;justify-content:space-between;">${back('设置')}<span style="color:#007AFF;font-size:17px;">编辑</span></div>
    <div style="padding:6px 16px 14px;font-size:30px;font-weight:800;">无线局域网</div>
    ${iosGroup([iosRow({ icon: iosIco('#007AFF', I.wifi), label: '无线局域网', toggle: true })])}
    <div style="margin:-8px 32px 8px;font-size:13px;color:#6D6D72;">网络</div>
    ${iosGroup([
      wifiNet('Wang-Home-5G', { tgt: true }),
      wifiNet('ChinaNet-8F2A'),
      wifiNet('TP-LINK_3A71', { strong: 2 }),
      wifiNet('CMCC-ZhangJia'),
      wifiNet('楼下超市-免费', { lock: false, strong: 2 }),
      `<div style="padding:12px 16px 12px 44px;font-size:16.5px;">其他…</div>`,
    ])}
    <div style="margin:-8px 32px 0;font-size:13px;color:#6D6D72;line-height:1.5;">家里的网络名称和密码，一般贴在路由器背面。陌生的「免费」网络尽量不要连。</div>
    <div style="flex:1;"></div>
    <div class="home-ind"></div>
  </div>`,
);
add(
  'wifi-04',
  `
  <div class="phone" style="background:#F2F2F7;">
    ${statusBar(false, '#F2F2F7')}
    <div style="padding:8px 16px 4px;text-align:center;font-size:13.5px;color:#111;font-weight:600;">输入"Wang-Home-5G"的密码</div>
    <div style="padding:6px 16px 14px;display:flex;justify-content:space-between;align-items:center;">
      <span style="color:#007AFF;font-size:17px;">取消</span>
      <span style="font-size:17px;font-weight:600;">输入密码</span>
      <span ${T(true)} style="color:#007AFF;font-size:17px;font-weight:700;padding:6px 10px;margin-right:-10px;border-radius:8px;">加入</span>
    </div>
    ${iosGroup([
      `<div style="display:flex;align-items:center;gap:16px;padding:14px 16px;"><span style="font-size:16.5px;width:42px;">密码</span><span style="font-size:20px;letter-spacing:3px;">••••••••••</span><span style="width:2px;height:22px;background:#007AFF;"></span></div>`,
    ])}
    <div style="margin:-8px 32px 0;font-size:13px;color:#6D6D72;line-height:1.5;">密码已经按路由器背面的贴纸输好了。也可以靠近已连接这个网络的手机，让它共享密码。</div>
    <div style="flex:1;"></div>
    <div style="background:#D1D3D9;padding:8px 3px 34px;display:flex;flex-direction:column;gap:11px;">
      ${['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']
        .map(
          (rowKeys, ri) => `<div style="display:flex;justify-content:center;gap:6px;">
          ${ri === 2 ? '<span style="width:42px;height:42px;border-radius:5px;background:#ABB0BA;"></span>' : ''}
          ${rowKeys
            .split('')
            .map((k) => `<span style="width:32px;height:42px;border-radius:5px;background:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 1px 0 rgba(0,0,0,0.3);">${k.toLowerCase()}</span>`)
            .join('')}
          ${ri === 2 ? '<span style="width:42px;height:42px;border-radius:5px;background:#ABB0BA;"></span>' : ''}
        </div>`,
        )
        .join('')}
      <div style="display:flex;gap:6px;padding:0 3px;">
        <span style="width:88px;height:42px;border-radius:5px;background:#ABB0BA;display:flex;align-items:center;justify-content:center;font-size:15px;">123</span>
        <span style="flex:1;height:42px;border-radius:5px;background:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:15px;">空格</span>
        <span style="width:88px;height:42px;border-radius:5px;background:#007AFF;color:#fff;display:flex;align-items:center;justify-content:center;font-size:15px;">加入</span>
      </div>
    </div>
  </div>`,
);

/* ================================================================== RUN */
async function run() {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' }).catch(() => chromium.launch({ headless: true }));
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const meta = {};
  const only = process.argv[2];

  for (const screen of SCREENS) {
    if (only && !screen.id.startsWith(only)) continue;
    const doc = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body>${screen.html}</body></html>`;
    await page.setContent(doc, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts?.ready ?? Promise.resolve());
    const targets = await page.evaluate(() =>
      [...document.querySelectorAll('[data-target]')].map((el) => {
        const box = el.getBoundingClientRect();
        return {
          shape: el.getAttribute('data-target') === 'circle' ? 'circle' : 'rect',
          cx: (box.left + box.width / 2) / 390,
          cy: (box.top + box.height / 2) / 844,
          w: box.width / 390,
          h: box.height / 844,
          r: Math.max(box.width, box.height) / 2 / 390,
        };
      }),
    );
    if (targets.length !== 1) throw new Error(`Screen ${screen.id} must have exactly 1 [data-target], found ${targets.length}`);
    const t = targets[0];
    await page.screenshot({ path: path.join(OUT_DIR, `${screen.id}.jpg`), type: 'jpeg', quality: 86 });
    const round = (n) => Math.round(n * 1000) / 1000;
    meta[screen.id] = {
      src: `./screens/${screen.id}.jpg`,
      width: 780,
      height: 1688,
      target:
        t.shape === 'circle'
          ? { x: round(t.cx), y: round(t.cy), r: Math.max(0.085, Math.min(0.16, round(t.r * 1.15))), shape: 'circle' }
          : {
              x: round(t.cx),
              y: round(t.cy),
              r: Math.max(0.09, Math.min(0.16, round(t.h * 0.8))),
              shape: 'rect',
              w: Math.max(0.16, Math.min(0.94, round(t.w + 0.02))),
              h: Math.max(0.055, Math.min(0.32, round(t.h + 0.012))),
            },
    };
    console.log(`Rendered ${screen.id}.jpg ->`, JSON.stringify(meta[screen.id].target));
  }
  await browser.close();

  if (only) return; // partial preview run: don't rewrite metadata
  const ts = `// AUTO-GENERATED by scripts/render-more-screens.mjs — exact DOM-measured target rects
import type { GeneratedScreenAsset } from './generatedScreensMeta';

export const GENERATED_SCREENS_MORE: Record<string, GeneratedScreenAsset> = ${JSON.stringify(meta, null, 2)};
`;
  fs.writeFileSync(META_OUT, ts, 'utf8');
  console.log(`\nWrote ${Object.keys(meta).length} screens + ${path.relative(ROOT, META_OUT)}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
