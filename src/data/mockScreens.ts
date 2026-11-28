/**
 * Hand-crafted 540x960 pure-vector phone UI illustrations for the 4 built-in templates.
 * - ZERO system emojis: every icon is drawn with crisp geometric SVG paths so it looks
 *   authentic and consistent on Windows, macOS, iOS, Android, and A4 printouts.
 * - Clearly labeled "演练示意图" in the status bar; zero third-party trademarks.
 */

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

/* Crisp reusable 24x24-based vector icon helper positioned at (x, y) with scale */
function icon(
  pathMarkup: string,
  cx: number,
  cy: number,
  scale = 1.4,
  color = '#FFFFFF',
  strokeWidth = 2.1,
): string {
  const tx = cx - 12 * scale;
  const ty = cy - 12 * scale;
  return `<g transform="translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${scale})" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${pathMarkup}</g>`;
}

const ICONS = {
  chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  contacts: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  shieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  wallet: '<path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2Z"/><path d="M16 14h.01"/><path d="M2 10h20"/><path d="M6 7V5a2 2 0 0 1 2-2h9"/>',
  qrPay: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3z"/><path d="M20 14v3"/><path d="M14 20h6"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  medicalCross: '<rect x="3" y="3" width="18" height="18" rx="4"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>',
  bus: '<rect x="4" y="4" width="16" height="14" rx="3"/><line x1="4" y1="11" x2="20" y2="11"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/><line x1="7" y1="18" x2="7" y2="21"/><line x1="17" y1="18" x2="17" y2="21"/>',
  car: '<path d="M5 17h14v-5l-2-5H7l-2 5v5z"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/>',
  film: '<rect x="2" y="4" width="20" height="16" rx="2"/><polygon points="10 9 15 12 10 15 10 9"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  mic: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>',
  smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><line x1="12" y1="8" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 8H7.5a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8z"/><path d="M12 8h4.5a2.5 2.5 0 0 0 0-5C13 3 12 8 12 8z"/>',
  transfer: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  stethoscope: '<path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/>',
  fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><line x1="8.5" y1="8.5" x2="15.5" y2="15.5"/>',
  idCard: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2.2"/><line x1="13" y1="10" x2="19" y2="10"/><line x1="13" y1="14" x2="17" y2="14"/>',
  heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
  volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  battery: '<rect x="2" y="7" width="18" height="10" rx="2"/><line x1="22" y1="11" x2="22" y2="13"/><rect x="5" y="10" width="10" height="4" rx="1"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  doctor: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/><line x1="12" y1="15" x2="12" y2="19"/><line x1="10" y1="17" x2="14" y2="17"/>',
  chevronLeft: '<polyline points="15 18 9 12 15 6"/>',
  chevronRight: '<polyline points="9 18 15 12 9 6"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
};

function phoneShell(
  body: string,
  options?: { bg?: string; statusBg?: string; statusInk?: string },
): string {
  const bg = options?.bg ?? '#F5F6F8';
  const statusBg = options?.statusBg ?? bg;
  const statusInk = options?.statusInk ?? '#18181B';
  return svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960" viewBox="0 0 540 960">
  <defs>
    <style>
      text { font-family: "PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", system-ui, sans-serif; }
    </style>
    <linearGradient id="greenCard" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#16A34A"/>
      <stop offset="100%" stop-color="#15803D"/>
    </linearGradient>
    <linearGradient id="tealHeader" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0F766E"/>
      <stop offset="100%" stop-color="#115E59"/>
    </linearGradient>
    <linearGradient id="warmWallpaper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFF5EB"/>
      <stop offset="100%" stop-color="#FDE8D7"/>
    </linearGradient>
  </defs>
  <rect width="540" height="960" fill="${bg}" />
  <!-- Status bar -->
  <rect width="540" height="60" fill="${statusBg}" />
  <text x="30" y="39" font-size="22" font-weight="700" fill="${statusInk}">09:41</text>
  <rect x="206" y="15" width="128" height="30" rx="15" fill="${statusInk}" fill-opacity="0.1" />
  <text x="270" y="35" text-anchor="middle" font-size="15" font-weight="700" fill="${statusInk}">演练示意图</text>
  <!-- Signal bars & battery -->
  <rect x="440" y="31" width="5" height="9" rx="1.5" fill="${statusInk}" />
  <rect x="449" y="27" width="5" height="13" rx="1.5" fill="${statusInk}" />
  <rect x="458" y="21" width="5" height="19" rx="1.5" fill="${statusInk}" />
  <rect x="476" y="21" width="34" height="18" rx="4.5" fill="none" stroke="${statusInk}" stroke-width="2.2" />
  <rect x="480" y="25" width="24" height="10" rx="2" fill="${statusInk}" />
  <rect x="512" y="26" width="3" height="8" rx="1" fill="${statusInk}" />
  ${body}
</svg>`);
}

function avatarBadge(
  x: number,
  y: number,
  size: number,
  bg: string,
  label: string,
  ink = '#FFFFFF',
): string {
  const r = size * 0.24;
  return `
    <rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${r}" fill="${bg}" />
    <text x="${x + size / 2}" y="${y + size * 0.64}" text-anchor="middle" font-size="${Math.round(size * 0.42)}" font-weight="800" fill="${ink}">${label}</text>
  `;
}

function bottomNavBar(activeTab: 1 | 2 | 3 | 4): string {
  const col = (idx: number) => (idx === activeTab ? '#16A34A' : '#64748B');
  return `
    <rect y="846" width="540" height="114" fill="#FAFAFA" />
    <line x1="0" y1="846" x2="540" y2="846" stroke="#E5E7EB" stroke-width="1.5" />
    ${icon(ICONS.chat, 68, 884, 1.35, col(1), 2.1)}
    <text x="68" y="936" text-anchor="middle" font-size="21" font-weight="${activeTab === 1 ? '800' : '600'}" fill="${col(1)}">消息</text>
    ${icon(ICONS.contacts, 202, 884, 1.35, col(2), 2.1)}
    <text x="202" y="936" text-anchor="middle" font-size="21" font-weight="${activeTab === 2 ? '800' : '600'}" fill="${col(2)}">通讯录</text>
    ${icon(ICONS.compass, 338, 884, 1.35, col(3), 2.1)}
    <text x="338" y="936" text-anchor="middle" font-size="21" font-weight="${activeTab === 3 ? '800' : '600'}" fill="${col(3)}">发现</text>
    ${icon(ICONS.user, 472, 884, 1.4, activeTab === 4 ? '#16A34A' : '#18181B', 2.3)}
    <text x="472" y="936" text-anchor="middle" font-size="22" font-weight="800" fill="${activeTab === 4 ? '#16A34A' : '#18181B'}">我</text>
  `;
}

/* ============================================================================
 * Template 1: 关闭自动续费 (4 Steps)
 * ========================================================================== */

export const SCREEN_AUTOPAY_1 = phoneShell(`
  <rect y="60" width="540" height="72" fill="#F5F6F8" />
  <text x="270" y="108" text-anchor="middle" font-size="29" font-weight="800" fill="#18181B">消息 (3)</text>
  <line x1="0" y1="132" x2="540" y2="132" stroke="#E5E7EB" stroke-width="1.5" />

  <!-- Row 1 -->
  <rect y="133" width="540" height="118" fill="#FFFFFF" />
  ${avatarBadge(26, 157, 70, '#F59E0B', '闺女')}
  <circle cx="94" cy="160" r="10" fill="#EF4444" />
  <text x="94" y="165" text-anchor="middle" font-size="13" font-weight="800" fill="#FFFFFF">1</text>
  <text x="116" y="185" font-size="26" font-weight="800" fill="#18181B">宝贝闺女</text>
  <text x="116" y="220" font-size="21" fill="#64748B">妈，跟着这个把自动续费关掉~</text>
  <text x="514" y="181" text-anchor="end" font-size="18" fill="#94A3B8">刚刚</text>
  <line x1="116" y1="251" x2="540" y2="251" stroke="#F1F5F9" stroke-width="1.5" />

  <!-- Row 2 -->
  <rect y="252" width="540" height="118" fill="#FFFFFF" />
  ${avatarBadge(26, 276, 70, '#3B82F6', '家人')}
  <text x="116" y="304" font-size="26" font-weight="700" fill="#18181B">相亲相爱一家人</text>
  <text x="116" y="339" font-size="21" fill="#64748B">大伯：[语音] 周末一起吃饺子</text>
  <text x="514" y="300" text-anchor="end" font-size="18" fill="#94A3B8">09:12</text>
  <line x1="116" y1="370" x2="540" y2="370" stroke="#F1F5F9" stroke-width="1.5" />

  <!-- Row 3: Billing Alert -->
  <rect y="371" width="540" height="118" fill="#FFFFFF" />
  <rect x="26" y="395" width="70" height="70" rx="17" fill="#FEE2E2" />
  ${icon(ICONS.card, 61, 430, 1.5, '#DC2626', 2.2)}
  <text x="116" y="423" font-size="26" font-weight="700" fill="#18181B">支付扣费通知</text>
  <text x="116" y="458" font-size="21" font-weight="600" fill="#DC2626">本月视频会员自动续费已扣 ¥25.00</text>
  <text x="514" y="419" text-anchor="end" font-size="18" fill="#94A3B8">昨天</text>
  <line x1="116" y1="489" x2="540" y2="489" stroke="#F1F5F9" stroke-width="1.5" />

  <!-- Row 4 -->
  <rect y="490" width="540" height="118" fill="#FFFFFF" />
  <rect x="26" y="514" width="70" height="70" rx="17" fill="#DCFCE7" />
  ${icon(ICONS.bag, 61, 549, 1.45, '#16A34A', 2.2)}
  <text x="116" y="542" font-size="26" font-weight="700" fill="#18181B">小区买菜团购群</text>
  <text x="116" y="577" font-size="21" fill="#64748B">团长：今天新鲜土鸡蛋到了，速来领</text>
  <text x="514" y="538" text-anchor="end" font-size="18" fill="#94A3B8">昨天</text>

  ${bottomNavBar(1)}
`);

export const SCREEN_AUTOPAY_2 = phoneShell(`
  <!-- Profile Card -->
  <rect y="60" width="540" height="212" fill="#FFFFFF" />
  ${avatarBadge(32, 108, 104, '#EA580C', '王姨')}
  <text x="160" y="152" font-size="33" font-weight="800" fill="#18181B">花开富贵</text>
  <text x="160" y="196" font-size="22" fill="#64748B">账号：wang_demo_8821</text>

  <!-- TARGET Row: 服务 (y=292..406 -> center y=349 -> 0.364) -->
  <rect y="292" width="540" height="116" fill="#FFFFFF" />
  <rect x="28" y="320" width="60" height="60" rx="16" fill="#16A34A" />
  ${icon(ICONS.shieldCheck, 58, 350, 1.4, '#FFFFFF', 2.3)}
  <text x="112" y="360" font-size="30" font-weight="800" fill="#18181B">服务</text>
  ${icon(ICONS.chevronRight, 502, 350, 1.2, '#94A3B8', 2.2)}

  <!-- Secondary Menu Group -->
  <rect y="428" width="540" height="296" fill="#FFFFFF" />
  <rect x="34" y="454" width="48" height="48" rx="13" fill="#FEF3C7" />
  ${icon(ICONS.star, 58, 478, 1.15, '#D97706', 2.2)}
  <text x="112" y="488" font-size="27" font-weight="600" fill="#334155">收藏</text>
  ${icon(ICONS.chevronRight, 502, 478, 1.15, '#CBD5E1', 2.1)}
  <line x1="112" y1="526" x2="540" y2="526" stroke="#F1F5F9" stroke-width="1.5" />

  <rect x="34" y="552" width="48" height="48" rx="13" fill="#DBEAFE" />
  ${icon(ICONS.image, 58, 576, 1.15, '#2563EB', 2.2)}
  <text x="112" y="586" font-size="27" font-weight="600" fill="#334155">朋友圈相册</text>
  ${icon(ICONS.chevronRight, 502, 576, 1.15, '#CBD5E1', 2.1)}
  <line x1="112" y1="624" x2="540" y2="624" stroke="#F1F5F9" stroke-width="1.5" />

  <rect x="34" y="650" width="48" height="48" rx="13" fill="#E2E8F0" />
  ${icon(ICONS.gear, 58, 674, 1.15, '#475569', 2.2)}
  <text x="112" y="684" font-size="27" font-weight="600" fill="#334155">设置</text>
  ${icon(ICONS.chevronRight, 502, 674, 1.15, '#CBD5E1', 2.1)}

  ${bottomNavBar(4)}
`);

export const SCREEN_AUTOPAY_3 = phoneShell(`
  <!-- Header -->
  <rect y="60" width="540" height="70" fill="#F5F6F8" />
  ${icon(ICONS.chevronLeft, 36, 95, 1.35, '#18181B', 2.4)}
  <text x="270" y="106" text-anchor="middle" font-size="29" font-weight="800" fill="#18181B">服务</text>

  <!-- Green Hero Card -->
  <rect x="20" y="148" width="500" height="228" rx="26" fill="url(#greenCard)" />
  <!-- Left: 收付款 -->
  ${icon(ICONS.qrPay, 145, 224, 2.0, '#FFFFFF', 2.0)}
  <text x="145" y="294" text-anchor="middle" font-size="28" font-weight="700" fill="#FFFFFF">收付款</text>
  <line x1="270" y1="184" x2="270" y2="340" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="2" />

  <!-- Right TARGET: 钱包 (center x=395 -> 0.731, y=262 -> 0.273) -->
  <rect x="292" y="170" width="206" height="184" rx="20" fill="#FFFFFF" fill-opacity="0.14" />
  ${icon(ICONS.wallet, 395, 224, 2.0, '#FFFFFF', 2.1)}
  <text x="395" y="294" text-anchor="middle" font-size="30" font-weight="800" fill="#FFFFFF">钱包</text>
  <text x="395" y="332" text-anchor="middle" font-size="22" font-weight="600" fill="#DCFCE7">¥ 268.50</text>

  <!-- Life Services Grid -->
  <rect x="20" y="398" width="500" height="232" rx="24" fill="#FFFFFF" />
  <text x="46" y="446" font-size="23" font-weight="700" fill="#64748B">生活服务</text>
  <circle cx="104" cy="516" r="32" fill="#FEF3C7" />
  ${icon(ICONS.bolt, 104, 516, 1.3, '#D97706', 2.2)}
  <text x="104" y="582" text-anchor="middle" font-size="22" font-weight="600" fill="#334155">水电缴费</text>

  <circle cx="270" cy="516" r="32" fill="#DCFCE7" />
  ${icon(ICONS.phone, 270, 516, 1.3, '#16A34A', 2.2)}
  <text x="270" y="582" text-anchor="middle" font-size="22" font-weight="600" fill="#334155">手机充值</text>

  <circle cx="436" cy="516" r="32" fill="#DBEAFE" />
  ${icon(ICONS.medicalCross, 436, 516, 1.3, '#2563EB', 2.2)}
  <text x="436" y="582" text-anchor="middle" font-size="22" font-weight="600" fill="#334155">医疗健康</text>

  <!-- Transit Grid -->
  <rect x="20" y="652" width="500" height="206" rx="24" fill="#FFFFFF" />
  <text x="46" y="700" font-size="23" font-weight="700" fill="#64748B">交通出行</text>
  <circle cx="104" cy="766" r="30" fill="#E0F2FE" />
  ${icon(ICONS.bus, 104, 766, 1.25, '#0284C7', 2.1)}
  <text x="104" y="828" text-anchor="middle" font-size="22" font-weight="600" fill="#334155">乘车码</text>

  <circle cx="270" cy="766" r="30" fill="#FFEDD5" />
  ${icon(ICONS.car, 270, 766, 1.25, '#EA580C', 2.1)}
  <text x="270" y="828" text-anchor="middle" font-size="22" font-weight="600" fill="#334155">打车出行</text>
`);

export const SCREEN_AUTOPAY_4 = phoneShell(`
  <rect y="60" width="540" height="70" fill="#FFFFFF" />
  ${icon(ICONS.chevronLeft, 36, 95, 1.35, '#18181B', 2.4)}
  <text x="270" y="106" text-anchor="middle" font-size="29" font-weight="800" fill="#18181B">扣费服务管理</text>
  <line x1="0" y1="130" x2="540" y2="130" stroke="#E5E7EB" stroke-width="1.5" />

  <!-- Tip Banner -->
  <rect x="20" y="150" width="500" height="74" rx="18" fill="#FFFBEB" stroke="#FDE68A" stroke-width="1.5" />
  ${icon(ICONS.info, 52, 187, 1.15, '#D97706', 2.3)}
  <text x="78" y="195" font-size="22" font-weight="700" fill="#92400E">关闭扣费后，下个月将不再自动扣款</text>

  <!-- Active Subscription Card (TARGET: 关闭扣费 button x=336..498, y=306..378 -> center 417, 342 -> 0.772, 0.356) -->
  <rect x="20" y="250" width="500" height="184" rx="24" fill="#FFFFFF" stroke="#FECACA" stroke-width="2" />
  <rect x="40" y="280" width="66" height="66" rx="18" fill="#FEE2E2" />
  ${icon(ICONS.film, 73, 313, 1.45, '#DC2626', 2.2)}
  <text x="122" y="310" font-size="26" font-weight="800" fill="#18181B">视频会员连续包月</text>
  <text x="122" y="346" font-size="22" font-weight="700" fill="#DC2626">每月自动扣 ¥25.00</text>
  <line x1="40" y1="378" x2="316" y2="378" stroke="#F1F5F9" stroke-width="1.5" />
  <text x="40" y="410" font-size="20" font-weight="600" fill="#64748B">当前状态：自动扣费中</text>

  <rect x="336" y="306" width="162" height="72" rx="18" fill="#DC2626" />
  <text x="417" y="352" text-anchor="middle" font-size="25" font-weight="800" fill="#FFFFFF">关闭扣费</text>

  <!-- Closed Subscription Card -->
  <rect x="20" y="458" width="500" height="148" rx="24" fill="#FFFFFF" />
  <rect x="40" y="492" width="64" height="64" rx="18" fill="#F1F5F9" />
  ${icon(ICONS.music, 72, 524, 1.35, '#64748B', 2.2)}
  <text x="122" y="518" font-size="26" font-weight="700" fill="#475569">听书会员月卡</text>
  <text x="122" y="554" font-size="21" fill="#94A3B8">已关闭 · 不会再扣费</text>
`);

/* ============================================================================
 * Template 2: 发当前位置给子女 (4 Steps)
 * ========================================================================== */

export const SCREEN_LOCATION_1 = phoneShell(`
  <rect y="60" width="540" height="70" fill="#F5F6F8" />
  ${icon(ICONS.chevronLeft, 36, 95, 1.35, '#18181B', 2.4)}
  <text x="270" y="106" text-anchor="middle" font-size="29" font-weight="800" fill="#18181B">宝贝闺女</text>
  <line x1="0" y1="130" x2="540" y2="130" stroke="#E5E7EB" stroke-width="1.5" />

  <text x="270" y="176" text-anchor="middle" font-size="19" fill="#94A3B8">上午 09:38</text>
  ${avatarBadge(22, 204, 66, '#F59E0B', '闺女')}
  <rect x="104" y="204" width="376" height="114" rx="20" fill="#FFFFFF" />
  <text x="128" y="248" font-size="25" font-weight="600" fill="#18181B">妈，你现在在哪条路呀？</text>
  <text x="128" y="292" font-size="25" font-weight="600" fill="#18181B">发个位置过来，我开车接你！</text>

  <rect x="148" y="352" width="286" height="72" rx="20" fill="#86EFAC" />
  <text x="174" y="398" font-size="25" font-weight="700" fill="#14532D">好嘞，我马上发给你</text>
  ${avatarBadge(452, 352, 66, '#EA580C', '王姨')}

  <!-- Input Bar (TARGET: + at 486, 906 -> 0.90, 0.944) -->
  <rect y="852" width="540" height="108" fill="#FAFAFA" />
  <line x1="0" y1="852" x2="540" y2="852" stroke="#E5E7EB" stroke-width="1.5" />
  <circle cx="48" cy="906" r="24" fill="none" stroke="#475569" stroke-width="2.5" />
  ${icon(ICONS.mic, 48, 906, 1.0, '#475569', 2.2)}
  <rect x="88" y="876" width="284" height="60" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8" />
  <text x="108" y="914" font-size="21" fill="#94A3B8">按住说话或打字</text>
  ${icon(ICONS.smile, 412, 906, 1.35, '#475569', 2.1)}

  <!-- TARGET + Circle -->
  <circle cx="486" cy="906" r="28" fill="#FFFFFF" stroke="#18181B" stroke-width="3" />
  <line x1="473" y1="906" x2="499" y2="906" stroke="#18181B" stroke-width="3.6" stroke-linecap="round" />
  <line x1="486" y1="893" x2="486" y2="919" stroke="#18181B" stroke-width="3.6" stroke-linecap="round" />
`);

export const SCREEN_LOCATION_2 = phoneShell(`
  <rect y="60" width="540" height="70" fill="#F5F6F8" />
  ${icon(ICONS.chevronLeft, 36, 95, 1.35, '#18181B', 2.4)}
  <text x="270" y="106" text-anchor="middle" font-size="29" font-weight="800" fill="#18181B">宝贝闺女</text>

  ${avatarBadge(22, 160, 64, '#F59E0B', '闺女')}
  <rect x="102" y="160" width="378" height="104" rx="20" fill="#FFFFFF" />
  <text x="124" y="202" font-size="24" font-weight="600" fill="#18181B">妈，点下面绿色的「位置」图标</text>
  <text x="124" y="242" font-size="24" font-weight="600" fill="#18181B">就能把你在哪发给我啦！</text>

  <!-- Raised Input Bar -->
  <rect y="486" width="540" height="82" fill="#FAFAFA" />
  <line x1="0" y1="486" x2="540" y2="486" stroke="#E5E7EB" stroke-width="1.5" />
  <rect x="84" y="502" width="360" height="50" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" />

  <!-- Drawer Panel (8 Vector Tiles) -->
  <rect y="568" width="540" height="392" fill="#F1F5F9" />

  <rect x="34" y="604" width="96" height="96" rx="24" fill="#FFFFFF" />
  ${icon(ICONS.image, 82, 652, 1.75, '#475569', 2.0)}
  <text x="82" y="732" text-anchor="middle" font-size="21" font-weight="600" fill="#475569">相册</text>

  <rect x="158" y="604" width="96" height="96" rx="24" fill="#FFFFFF" />
  ${icon(ICONS.camera, 206, 652, 1.75, '#475569', 2.0)}
  <text x="206" y="732" text-anchor="middle" font-size="21" font-weight="600" fill="#475569">拍摄</text>

  <rect x="282" y="604" width="96" height="96" rx="24" fill="#FFFFFF" />
  ${icon(ICONS.video, 330, 652, 1.75, '#475569', 2.0)}
  <text x="330" y="732" text-anchor="middle" font-size="21" font-weight="600" fill="#475569">视频通话</text>

  <!-- TARGET: 位置 at (454, 652) -> (0.841, 0.679) -->
  <rect x="406" y="604" width="96" height="96" rx="24" fill="#DCFCE7" stroke="#16A34A" stroke-width="2.5" />
  ${icon(ICONS.pin, 454, 652, 1.8, '#15803D', 2.2)}
  <text x="454" y="732" text-anchor="middle" font-size="23" font-weight="800" fill="#15803D">位置</text>

  <!-- Row 2 -->
  <rect x="34" y="772" width="96" height="96" rx="24" fill="#FFFFFF" />
  ${icon(ICONS.gift, 82, 820, 1.65, '#DC2626', 2.0)}
  <text x="82" y="900" text-anchor="middle" font-size="21" font-weight="600" fill="#475569">红包</text>

  <rect x="158" y="772" width="96" height="96" rx="24" fill="#FFFFFF" />
  ${icon(ICONS.transfer, 206, 820, 1.65, '#D97706', 2.0)}
  <text x="206" y="900" text-anchor="middle" font-size="21" font-weight="600" fill="#475569">转账</text>

  <rect x="282" y="772" width="96" height="96" rx="24" fill="#FFFFFF" />
  ${icon(ICONS.mic, 330, 820, 1.65, '#475569', 2.0)}
  <text x="330" y="900" text-anchor="middle" font-size="21" font-weight="600" fill="#475569">语音输入</text>

  <rect x="406" y="772" width="96" height="96" rx="24" fill="#FFFFFF" />
  ${icon(ICONS.star, 454, 820, 1.65, '#475569', 2.0)}
  <text x="454" y="900" text-anchor="middle" font-size="21" font-weight="600" fill="#475569">收藏</text>
`);

export const SCREEN_LOCATION_3 = phoneShell(`
  <!-- Dimmed Chat Context -->
  <rect y="60" width="540" height="900" fill="#1E293B" fill-opacity="0.58" />

  <!-- Clean iOS-style Action Sheet -->
  <path d="M0 624 Q0 596 28 596 L512 596 Q540 596 540 624 L540 960 L0 960 Z" fill="#F1F5F9" />

  <!-- TARGET: 发送位置 (y=620..730 -> center 270, 675 -> 0.50, 0.703) -->
  <rect x="18" y="620" width="504" height="110" rx="22" fill="#FFFFFF" />
  <text x="270" y="668" text-anchor="middle" font-size="31" font-weight="800" fill="#18181B">发送位置</text>
  <text x="270" y="706" text-anchor="middle" font-size="20" font-weight="600" fill="#16A34A">把我现在所在的地址发给家人</text>

  <rect x="18" y="744" width="504" height="86" rx="22" fill="#FFFFFF" />
  <text x="270" y="797" text-anchor="middle" font-size="27" font-weight="600" fill="#475569">共享实时位置</text>

  <rect x="18" y="848" width="504" height="86" rx="22" fill="#FFFFFF" />
  <text x="270" y="901" text-anchor="middle" font-size="27" font-weight="600" fill="#64748B">取消</text>
`);

export const SCREEN_LOCATION_4 = phoneShell(`
  <!-- Vector Map Canvas -->
  <rect y="60" width="540" height="580" fill="#EAF4EC" />
  <!-- Parks & Roads -->
  <rect x="200" y="250" width="150" height="130" rx="22" fill="#C7EBD1" />
  <text x="275" y="324" text-anchor="middle" font-size="21" font-weight="700" fill="#15803D">人民公园</text>
  <path d="M-20 236 L560 198" stroke="#FFFFFF" stroke-width="26" />
  <path d="M-20 434 L560 462" stroke="#FFFFFF" stroke-width="20" />
  <path d="M174 60 L144 640" stroke="#FFFFFF" stroke-width="22" />
  <path d="M382 60 L414 640" stroke="#FEF08A" stroke-width="28" />
  <text x="92" y="228" font-size="17" font-weight="600" fill="#64748B">建设大道</text>

  <!-- Crisp Vector Map Pin -->
  <circle cx="270" cy="402" r="42" fill="#2563EB" fill-opacity="0.18" />
  <circle cx="270" cy="402" r="11" fill="#2563EB" stroke="#FFFFFF" stroke-width="4" />
  <path d="M270 398 C270 398 242 368 242 346 A28 28 0 1 1 298 346 C298 368 270 398 270 398 Z" fill="#DC2626" stroke="#FFFFFF" stroke-width="4" />
  <circle cx="270" cy="346" r="10" fill="#FFFFFF" />

  <!-- Top Controls (TARGET: 发送 x=398..522, y=76..140 -> center 460, 108 -> 0.852, 0.112) -->
  <rect x="20" y="78" width="98" height="60" rx="16" fill="#FFFFFF" fill-opacity="0.94" />
  <text x="69" y="117" text-anchor="middle" font-size="24" font-weight="700" fill="#334155">取消</text>

  <rect x="398" y="76" width="124" height="64" rx="16" fill="#16A34A" />
  <text x="460" y="117" text-anchor="middle" font-size="28" font-weight="800" fill="#FFFFFF">发送</text>

  <!-- Address List Sheet -->
  <rect y="640" width="540" height="320" fill="#FFFFFF" />
  <rect x="24" y="664" width="492" height="94" rx="18" fill="#F0FDF4" stroke="#86EFAC" stroke-width="2" />
  <text x="46" y="706" font-size="28" font-weight="800" fill="#18181B">阳光花园小区南门</text>
  <text x="46" y="741" font-size="21" font-weight="600" fill="#15803D">当前已精准定位 · 10 米以内</text>
  ${icon(ICONS.check, 484, 710, 1.35, '#16A34A', 2.6)}

  <text x="46" y="810" font-size="25" font-weight="600" fill="#334155">阳光社区卫生服务站</text>
  <text x="46" y="844" font-size="20" fill="#94A3B8">步行约 120 米</text>
  <line x1="24" y1="868" x2="516" y2="868" stroke="#F1F5F9" stroke-width="1.5" />
  <text x="46" y="910" font-size="25" font-weight="600" fill="#334155">便民农贸市场东口</text>
`);

/* ============================================================================
 * Template 3: 手机医院预约挂号 (4 Steps)
 * ========================================================================== */

export const SCREEN_HOSPITAL_1 = phoneShell(`
  <rect y="60" width="540" height="174" fill="url(#tealHeader)" />
  <text x="32" y="126" font-size="33" font-weight="800" fill="#FFFFFF">市人民医院 · 便民服务</text>
  <text x="32" y="168" font-size="22" fill="#CCFBF1">手机提前挂号，到院免排长队</text>

  <!-- TARGET Card: 预约挂号 (x=24..264, y=258..452 -> center 144, 355 -> 0.267, 0.370) -->
  <rect x="24" y="258" width="240" height="194" rx="24" fill="#FFFFFF" stroke="#0D9488" stroke-width="2.5" />
  <circle cx="144" cy="322" r="38" fill="#CCFBF1" />
  ${icon(ICONS.stethoscope, 144, 322, 1.6, '#0F766E', 2.2)}
  <text x="144" y="400" text-anchor="middle" font-size="29" font-weight="800" fill="#0F766E">预约挂号</text>
  <text x="144" y="432" text-anchor="middle" font-size="19" fill="#64748B">提前选科室医生</text>

  <rect x="276" y="258" width="240" height="194" rx="24" fill="#FFFFFF" />
  <circle cx="396" cy="322" r="38" fill="#FEF3C7" />
  ${icon(ICONS.fileText, 396, 322, 1.55, '#D97706', 2.1)}
  <text x="396" y="400" text-anchor="middle" font-size="28" font-weight="700" fill="#334155">查化验报告</text>
  <text x="396" y="432" text-anchor="middle" font-size="19" fill="#94A3B8">化验单手机看</text>

  <rect x="24" y="472" width="240" height="176" rx="24" fill="#FFFFFF" />
  <circle cx="144" cy="534" r="34" fill="#FEE2E2" />
  ${icon(ICONS.pill, 144, 534, 1.45, '#DC2626', 2.1)}
  <text x="144" y="610" text-anchor="middle" font-size="28" font-weight="700" fill="#334155">门诊缴费</text>

  <rect x="276" y="472" width="240" height="176" rx="24" fill="#FFFFFF" />
  <circle cx="396" cy="534" r="34" fill="#DBEAFE" />
  ${icon(ICONS.idCard, 396, 534, 1.45, '#2563EB', 2.1)}
  <text x="396" y="610" text-anchor="middle" font-size="28" font-weight="700" fill="#334155">医保电子卡</text>

  <rect x="24" y="674" width="492" height="114" rx="22" fill="#FFFFFF" />
  ${icon(ICONS.info, 56, 714, 1.15, '#0F766E', 2.2)}
  <text x="80" y="722" font-size="24" font-weight="700" fill="#18181B">就诊温馨提示</text>
  <text x="48" y="762" font-size="21" fill="#64748B">挂号成功后请携带身份证或医保卡按时到院</text>
`, { statusBg: '#0F766E', statusInk: '#FFFFFF' });

export const SCREEN_HOSPITAL_2 = phoneShell(`
  <rect y="60" width="540" height="70" fill="#FFFFFF" />
  ${icon(ICONS.chevronLeft, 36, 95, 1.35, '#18181B', 2.4)}
  <text x="270" y="106" text-anchor="middle" font-size="29" font-weight="800" fill="#18181B">请选择挂号科室</text>
  <line x1="0" y1="130" x2="540" y2="130" stroke="#E5E7EB" stroke-width="1.5" />

  <rect x="24" y="152" width="492" height="62" rx="31" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8" />
  ${icon(ICONS.search, 58, 183, 1.15, '#94A3B8', 2.2)}
  <text x="86" y="191" font-size="22" fill="#94A3B8">搜索科室，如“内科”“眼科”</text>

  <!-- TARGET Row 1: 普通内科 (y=244..382 -> center 270, 313 -> 0.50, 0.326) -->
  <rect x="24" y="244" width="492" height="138" rx="22" fill="#FFFFFF" stroke="#0D9488" stroke-width="2.5" />
  <rect x="44" y="279" width="68" height="68" rx="18" fill="#CCFBF1" />
  ${icon(ICONS.heart, 78, 313, 1.45, '#0F766E', 2.2)}
  <text x="132" y="306" font-size="31" font-weight="800" fill="#0F766E">普通内科</text>
  <text x="132" y="348" font-size="21" fill="#475569">感冒发烧 · 高血压 · 慢性病开药</text>
  ${icon(ICONS.chevronRight, 488, 313, 1.3, '#0F766E', 2.4)}

  <!-- Row 2 -->
  <rect x="24" y="402" width="492" height="122" rx="22" fill="#FFFFFF" />
  <rect x="48" y="433" width="60" height="60" rx="16" fill="#F1F5F9" />
  ${icon(ICONS.activity, 78, 463, 1.3, '#475569', 2.1)}
  <text x="132" y="458" font-size="28" font-weight="700" fill="#334155">骨科</text>
  <text x="132" y="496" font-size="21" fill="#94A3B8">腰腿痛 · 关节酸痛</text>
  ${icon(ICONS.chevronRight, 488, 463, 1.2, '#CBD5E1', 2.1)}

  <!-- Row 3 -->
  <rect x="24" y="544" width="492" height="122" rx="22" fill="#FFFFFF" />
  <rect x="48" y="575" width="60" height="60" rx="16" fill="#F1F5F9" />
  ${icon(ICONS.eye, 78, 605, 1.3, '#475569', 2.1)}
  <text x="132" y="600" font-size="28" font-weight="700" fill="#334155">眼科</text>
  <text x="132" y="638" font-size="21" fill="#94A3B8">视力模糊 · 白内障复查</text>
  ${icon(ICONS.chevronRight, 488, 605, 1.2, '#CBD5E1', 2.1)}

  <!-- Row 4 -->
  <rect x="24" y="686" width="492" height="122" rx="22" fill="#FFFFFF" />
  <rect x="48" y="717" width="60" height="60" rx="16" fill="#F1F5F9" />
  ${icon(ICONS.medicalCross, 78, 747, 1.3, '#475569', 2.1)}
  <text x="132" y="742" font-size="28" font-weight="700" fill="#334155">口腔科</text>
  <text x="132" y="780" font-size="21" fill="#94A3B8">牙痛 · 镶牙洗牙</text>
  ${icon(ICONS.chevronRight, 488, 747, 1.2, '#CBD5E1', 2.1)}
`);

export const SCREEN_HOSPITAL_3 = phoneShell(`
  <rect y="60" width="540" height="70" fill="#FFFFFF" />
  ${icon(ICONS.chevronLeft, 36, 95, 1.35, '#18181B', 2.4)}
  <text x="270" y="106" text-anchor="middle" font-size="29" font-weight="800" fill="#18181B">普通内科 · 选医生</text>

  <!-- Date Bar -->
  <rect y="132" width="540" height="114" fill="#FFFFFF" />
  <rect x="24" y="150" width="112" height="76" rx="16" fill="#F1F5F9" />
  <text x="80" y="182" text-anchor="middle" font-size="20" fill="#64748B">今天</text>
  <text x="80" y="212" text-anchor="middle" font-size="19" fill="#94A3B8">已满</text>

  <rect x="150" y="150" width="122" height="76" rx="16" fill="#0F766E" />
  <text x="211" y="182" text-anchor="middle" font-size="22" font-weight="800" fill="#FFFFFF">明天 周日</text>
  <text x="211" y="212" text-anchor="middle" font-size="19" fill="#CCFBF1">有号</text>

  <rect x="286" y="150" width="112" height="76" rx="16" fill="#F1F5F9" />
  <text x="342" y="182" text-anchor="middle" font-size="20" fill="#334155">周一</text>
  <text x="342" y="212" text-anchor="middle" font-size="19" fill="#0F766E">有号</text>

  <rect x="412" y="150" width="104" height="76" rx="16" fill="#F1F5F9" />
  <text x="464" y="182" text-anchor="middle" font-size="20" fill="#334155">周二</text>
  <text x="464" y="212" text-anchor="middle" font-size="19" fill="#0F766E">有号</text>

  <!-- Doctor Card 1 (TARGET: 挂号 x=366..494, y=346..418 -> center 430, 382 -> 0.796, 0.398) -->
  <rect x="24" y="274" width="492" height="200" rx="24" fill="#FFFFFF" stroke="#99F6E4" stroke-width="2" />
  <circle cx="80" cy="348" r="36" fill="#DBEAFE" />
  ${icon(ICONS.doctor, 80, 348, 1.5, '#1D4ED8', 2.1)}
  <text x="134" y="336" font-size="30" font-weight="800" fill="#18181B">张明 医师</text>
  <text x="134" y="376" font-size="22" fill="#475569">明天上午 08:30-11:30</text>
  <text x="134" y="416" font-size="22" font-weight="700" fill="#0F766E">余号 6 个 · 挂号费 ¥15</text>

  <rect x="366" y="346" width="128" height="72" rx="18" fill="#0F766E" />
  <text x="430" y="392" text-anchor="middle" font-size="28" font-weight="800" fill="#FFFFFF">挂号</text>

  <!-- Doctor Card 2 -->
  <rect x="24" y="498" width="492" height="176" rx="24" fill="#FFFFFF" />
  <circle cx="80" cy="574" r="36" fill="#FCE7F3" />
  ${icon(ICONS.doctor, 80, 574, 1.5, '#BE185D', 2.1)}
  <text x="134" y="562" font-size="28" font-weight="700" fill="#334155">李芳 主任</text>
  <text x="134" y="602" font-size="22" fill="#94A3B8">明天下午 · 号已约满</text>
  <rect x="374" y="556" width="120" height="62" rx="16" fill="#E2E8F0" />
  <text x="434" y="596" text-anchor="middle" font-size="23" font-weight="700" fill="#94A3B8">已约满</text>
`);

export const SCREEN_HOSPITAL_4 = phoneShell(`
  <rect y="60" width="540" height="70" fill="#FFFFFF" />
  ${icon(ICONS.chevronLeft, 36, 95, 1.35, '#18181B', 2.4)}
  <text x="270" y="106" text-anchor="middle" font-size="29" font-weight="800" fill="#18181B">确认挂号信息</text>
  <line x1="0" y1="130" x2="540" y2="130" stroke="#E5E7EB" stroke-width="1.5" />

  <rect x="24" y="160" width="492" height="446" rx="24" fill="#FFFFFF" />
  <text x="52" y="218" font-size="24" fill="#64748B">就诊人</text>
  <text x="488" y="218" text-anchor="end" font-size="28" font-weight="800" fill="#18181B">王建国</text>
  <line x1="52" y1="246" x2="488" y2="246" stroke="#F1F5F9" stroke-width="1.5" />

  <text x="52" y="302" font-size="24" fill="#64748B">挂号科室</text>
  <text x="488" y="302" text-anchor="end" font-size="28" font-weight="700" fill="#18181B">普通内科</text>
  <line x1="52" y1="330" x2="488" y2="330" stroke="#F1F5F9" stroke-width="1.5" />

  <text x="52" y="386" font-size="24" fill="#64748B">看病时间</text>
  <text x="488" y="386" text-anchor="end" font-size="28" font-weight="700" fill="#0F766E">明天上午 09:00</text>
  <line x1="52" y1="414" x2="488" y2="414" stroke="#F1F5F9" stroke-width="1.5" />

  <text x="52" y="470" font-size="24" fill="#64748B">接诊医生</text>
  <text x="488" y="470" text-anchor="end" font-size="28" font-weight="700" fill="#18181B">张明 医师</text>
  <line x1="52" y1="498" x2="488" y2="498" stroke="#F1F5F9" stroke-width="1.5" />

  <text x="52" y="558" font-size="26" font-weight="700" fill="#18181B">挂号费</text>
  <text x="488" y="558" text-anchor="end" font-size="34" font-weight="800" fill="#DC2626">¥ 15.00</text>

  <!-- TARGET Button: 确认预约挂号 (y=774..878 -> center 270, 826 -> 0.50, 0.860) -->
  <rect x="32" y="774" width="476" height="104" rx="24" fill="#16A34A" />
  <text x="270" y="838" text-anchor="middle" font-size="33" font-weight="800" fill="#FFFFFF">确认预约挂号</text>
`);

/* ============================================================================
 * Template 4: 手机字体调大更清晰 (4 Steps)
 * ========================================================================== */

export const SCREEN_FONT_1 = phoneShell(`
  <rect y="60" width="540" height="900" fill="url(#warmWallpaper)" />
  <text x="270" y="168" text-anchor="middle" font-size="68" font-weight="800" fill="#7C2D12">09:41</text>
  <text x="270" y="212" text-anchor="middle" font-size="23" font-weight="600" fill="#9A3412">11月28日 星期六 · 晴 18°C</text>

  <!-- 6 Clean Vector App Icons -->
  <rect x="46" y="286" width="114" height="114" rx="28" fill="#16A34A" />
  ${icon(ICONS.phone, 103, 343, 2.0, '#FFFFFF', 2.1)}
  <text x="103" y="434" text-anchor="middle" font-size="24" font-weight="700" fill="#1C1917">电话</text>

  <rect x="213" y="286" width="114" height="114" rx="28" fill="#2563EB" />
  ${icon(ICONS.chat, 270, 343, 2.0, '#FFFFFF', 2.1)}
  <text x="270" y="434" text-anchor="middle" font-size="24" font-weight="700" fill="#1C1917">短信</text>

  <rect x="380" y="286" width="114" height="114" rx="28" fill="#D97706" />
  ${icon(ICONS.camera, 437, 343, 2.0, '#FFFFFF', 2.1)}
  <text x="437" y="434" text-anchor="middle" font-size="24" font-weight="700" fill="#1C1917">相机</text>

  <rect x="46" y="484" width="114" height="114" rx="28" fill="#E11D48" />
  ${icon(ICONS.image, 103, 541, 2.0, '#FFFFFF', 2.1)}
  <text x="103" y="632" text-anchor="middle" font-size="24" font-weight="700" fill="#1C1917">相册</text>

  <rect x="213" y="484" width="114" height="114" rx="28" fill="#0D9488" />
  ${icon(ICONS.calendar, 270, 541, 2.0, '#FFFFFF', 2.1)}
  <text x="270" y="632" text-anchor="middle" font-size="24" font-weight="700" fill="#1C1917">日历</text>

  <!-- TARGET: 设置 (center x=437 -> 0.809, y=541 -> 0.564) -->
  <rect x="380" y="484" width="114" height="114" rx="28" fill="#334155" />
  ${icon(ICONS.gear, 437, 541, 2.1, '#FFFFFF', 2.0)}
  <text x="437" y="632" text-anchor="middle" font-size="25" font-weight="800" fill="#1C1917">设置</text>
`, { statusBg: '#FFF5EB', statusInk: '#7C2D12' });

export const SCREEN_FONT_2 = phoneShell(`
  <rect y="60" width="540" height="82" fill="#F5F6F8" />
  <text x="34" y="116" font-size="38" font-weight="800" fill="#18181B">设置</text>

  <rect x="20" y="160" width="500" height="456" rx="24" fill="#FFFFFF" />

  <rect x="42" y="190" width="48" height="48" rx="13" fill="#DBEAFE" />
  ${icon(ICONS.wifi, 66, 214, 1.15, '#2563EB', 2.2)}
  <text x="114" y="224" font-size="27" font-weight="600" fill="#18181B">无线网络 (Wi-Fi)</text>
  ${icon(ICONS.chevronRight, 486, 214, 1.15, '#CBD5E1', 2.1)}
  <line x1="114" y1="264" x2="500" y2="264" stroke="#F1F5F9" stroke-width="1.5" />

  <rect x="42" y="294" width="48" height="48" rx="13" fill="#DCFCE7" />
  ${icon(ICONS.volume, 66, 318, 1.15, '#16A34A', 2.2)}
  <text x="114" y="328" font-size="27" font-weight="600" fill="#18181B">声音与振动</text>
  ${icon(ICONS.chevronRight, 486, 318, 1.15, '#CBD5E1', 2.1)}
  <line x1="114" y1="368" x2="500" y2="368" stroke="#F1F5F9" stroke-width="1.5" />

  <!-- TARGET: 显示与亮度 (y=378..486 -> center 270, 432 -> 0.50, 0.450) -->
  <rect x="28" y="378" width="484" height="108" rx="18" fill="#FFFBEB" />
  <rect x="42" y="408" width="48" height="48" rx="13" fill="#F59E0B" />
  ${icon(ICONS.sun, 66, 432, 1.2, '#FFFFFF', 2.2)}
  <text x="114" y="442" font-size="30" font-weight="800" fill="#92400E">显示与亮度</text>
  ${icon(ICONS.chevronRight, 486, 432, 1.25, '#D97706', 2.4)}

  <rect x="42" y="520" width="48" height="48" rx="13" fill="#ECFDF5" />
  ${icon(ICONS.battery, 66, 544, 1.15, '#059669', 2.2)}
  <text x="114" y="554" font-size="27" font-weight="600" fill="#18181B">电池与省电</text>
  ${icon(ICONS.chevronRight, 486, 544, 1.15, '#CBD5E1', 2.1)}
`);

export const SCREEN_FONT_3 = phoneShell(`
  <rect y="60" width="540" height="70" fill="#F5F6F8" />
  ${icon(ICONS.chevronLeft, 36, 95, 1.35, '#18181B', 2.4)}
  <text x="270" y="106" text-anchor="middle" font-size="29" font-weight="800" fill="#18181B">显示与亮度</text>

  <rect x="20" y="156" width="500" height="140" rx="24" fill="#FFFFFF" />
  <text x="46" y="202" font-size="23" font-weight="700" fill="#64748B">屏幕亮度</text>
  <rect x="46" y="238" width="448" height="14" rx="7" fill="#E2E8F0" />
  <rect x="46" y="238" width="310" height="14" rx="7" fill="#F59E0B" />
  <circle cx="356" cy="245" r="18" fill="#FFFFFF" stroke="#F59E0B" stroke-width="5" />

  <rect x="20" y="324" width="500" height="270" rx="24" fill="#FFFFFF" />
  <text x="48" y="390" font-size="27" font-weight="600" fill="#18181B">护眼模式（减少蓝光）</text>
  <rect x="424" y="362" width="70" height="38" rx="19" fill="#16A34A" />
  <circle cx="474" cy="381" r="15" fill="#FFFFFF" />
  <line x1="46" y1="436" x2="496" y2="436" stroke="#F1F5F9" stroke-width="1.5" />

  <!-- TARGET: 字体大小与粗细 (y=454..574 -> center 270, 514 -> 0.50, 0.535) -->
  <rect x="30" y="454" width="480" height="120" rx="18" fill="#FFF7ED" stroke="#F59E0B" stroke-width="2" />
  <rect x="46" y="484" width="60" height="60" rx="15" fill="#EA580C" />
  <text x="76" y="524" text-anchor="middle" font-size="28" font-weight="800" fill="#FFFFFF">Aa</text>
  <text x="124" y="512" font-size="30" font-weight="800" fill="#18181B">字体大小与粗细</text>
  <text x="124" y="548" font-size="21" fill="#9A3412">当前：标准字号</text>
  ${icon(ICONS.chevronRight, 484, 514, 1.3, '#EA580C', 2.4)}
`);

export const SCREEN_FONT_4 = phoneShell(`
  <!-- Header (TARGET: 应用 x=396..516, y=68..128 -> center 456, 98 -> 0.844, 0.102) -->
  <rect y="60" width="540" height="78" fill="#FFFFFF" />
  ${icon(ICONS.chevronLeft, 36, 98, 1.35, '#18181B', 2.4)}
  <text x="240" y="108" text-anchor="middle" font-size="28" font-weight="800" fill="#18181B">字体大小</text>
  <rect x="396" y="68" width="120" height="60" rx="16" fill="#D94832" />
  <text x="456" y="108" text-anchor="middle" font-size="26" font-weight="800" fill="#FFFFFF">应用</text>

  <rect x="24" y="176" width="492" height="360" rx="26" fill="#FFFFFF" />
  <rect x="48" y="204" width="244" height="38" rx="19" fill="#ECFDF5" />
  <text x="68" y="230" font-size="20" font-weight="800" fill="#15803D">已选：特大号字体预览</text>
  <text x="52" y="314" font-size="44" font-weight="800" fill="#18181B">这样看字超清楚！</text>
  <text x="52" y="388" font-size="36" font-weight="600" fill="#334155">不戴老花镜也能看清</text>
  <text x="52" y="454" font-size="36" font-weight="600" fill="#334155">微信消息和短信内容。</text>

  <rect x="24" y="586" width="492" height="220" rx="26" fill="#FFFFFF" />
  <text x="58" y="652" font-size="24" fill="#64748B">小</text>
  <text x="270" y="652" text-anchor="middle" font-size="30" fill="#475569">标准</text>
  <text x="478" y="652" text-anchor="end" font-size="40" font-weight="800" fill="#D94832">特大</text>

  <line x1="66" y1="726" x2="474" y2="726" stroke="#E2E8F0" stroke-width="10" stroke-linecap="round" />
  <line x1="66" y1="726" x2="474" y2="726" stroke="#D94832" stroke-width="10" stroke-linecap="round" />
  <circle cx="474" cy="726" r="24" fill="#D94832" stroke="#FFFFFF" stroke-width="6" />
`);
