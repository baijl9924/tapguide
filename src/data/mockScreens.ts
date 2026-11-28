/**
 * Original 540x960 vector SVG phone screen illustrations for the 4 built-in templates.
 * - Explicitly labeled "演练示意图" in the status bar.
 * - Zero copyrighted screenshots or third-party trademarks.
 * - Crisp at any DPI, zero network requests, embeds cleanly in offline HTML & A4 printouts.
 */

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

function phoneShell(
  body: string,
  options?: { bg?: string; statusBg?: string; statusInk?: string },
): string {
  const bg = options?.bg ?? '#F4F5F7';
  const statusBg = options?.statusBg ?? bg;
  const statusInk = options?.statusInk ?? '#1F2937';
  return svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960" viewBox="0 0 540 960">
  <defs>
    <style>
      text { font-family: "PingFang SC", "Microsoft YaHei", "HarmonyOS Sans SC", sans-serif; }
    </style>
  </defs>
  <rect width="540" height="960" fill="${bg}" />
  <!-- Status bar -->
  <rect width="540" height="58" fill="${statusBg}" />
  <text x="28" y="38" font-size="22" font-weight="700" fill="${statusInk}">09:41</text>
  <rect x="200" y="14" width="140" height="30" rx="15" fill="${statusInk}" fill-opacity="0.12" />
  <text x="270" y="35" text-anchor="middle" font-size="16" font-weight="700" fill="${statusInk}">演练示意图</text>
  <!-- Signal & battery -->
  <rect x="444" y="29" width="5" height="10" rx="1.5" fill="${statusInk}" />
  <rect x="453" y="25" width="5" height="14" rx="1.5" fill="${statusInk}" />
  <rect x="462" y="20" width="5" height="19" rx="1.5" fill="${statusInk}" />
  <rect x="480" y="20" width="32" height="18" rx="4" fill="none" stroke="${statusInk}" stroke-width="2.5" />
  <rect x="484" y="24" width="22" height="10" rx="2" fill="${statusInk}" />
  <rect x="513" y="25" width="3" height="8" rx="1" fill="${statusInk}" />
  ${body}
</svg>`);
}

/* ============================================================================
 * Template 1: 关闭自动续费 (4 Steps)
 * ========================================================================== */

export const SCREEN_AUTOPAY_1 = phoneShell(`
  <!-- Header -->
  <rect y="58" width="540" height="72" fill="#F4F5F7" />
  <text x="270" y="106" text-anchor="middle" font-size="30" font-weight="700" fill="#111827">聊天消息 (3)</text>
  <line x1="0" y1="130" x2="540" y2="130" stroke="#E5E7EB" stroke-width="2" />

  <!-- Chat List -->
  <rect y="132" width="540" height="114" fill="#FFFFFF" />
  <rect x="24" y="154" width="70" height="70" rx="16" fill="#FDE68A" />
  <text x="59" y="200" text-anchor="middle" font-size="34">👩</text>
  <text x="114" y="182" font-size="26" font-weight="700" fill="#111827">宝贝闺女</text>
  <text x="114" y="216" font-size="21" fill="#6B7280">妈，跟着这个把自动续费关掉~</text>
  <text x="512" y="178" text-anchor="end" font-size="18" fill="#9CA3AF">刚刚</text>
  <line x1="114" y1="246" x2="540" y2="246" stroke="#F3F4F6" stroke-width="2" />

  <rect y="248" width="540" height="114" fill="#FFFFFF" />
  <rect x="24" y="270" width="70" height="70" rx="16" fill="#BFDBFE" />
  <text x="59" y="316" text-anchor="middle" font-size="34">👨‍👩‍👧</text>
  <text x="114" y="298" font-size="26" font-weight="700" fill="#111827">相亲相爱一家人</text>
  <text x="114" y="332" font-size="21" fill="#6B7280">大伯：[语音] 周末一起吃饭</text>
  <text x="512" y="294" text-anchor="end" font-size="18" fill="#9CA3AF">09:12</text>
  <line x1="114" y1="362" x2="540" y2="362" stroke="#F3F4F6" stroke-width="2" />

  <rect y="364" width="540" height="114" fill="#FFFFFF" />
  <rect x="24" y="386" width="70" height="70" rx="16" fill="#FECACA" />
  <text x="59" y="432" text-anchor="middle" font-size="32">💳</text>
  <text x="114" y="414" font-size="26" font-weight="700" fill="#111827">扣费通知助手</text>
  <text x="114" y="448" font-size="21" fill="#DC2626">本月视频会员自动续费已扣 ¥25.00</text>
  <text x="512" y="410" text-anchor="end" font-size="18" fill="#9CA3AF">昨天</text>
  <line x1="114" y1="478" x2="540" y2="478" stroke="#F3F4F6" stroke-width="2" />

  <rect y="480" width="540" height="114" fill="#FFFFFF" />
  <rect x="24" y="502" width="70" height="70" rx="16" fill="#BBF7D0" />
  <text x="59" y="548" text-anchor="middle" font-size="32">🛒</text>
  <text x="114" y="530" font-size="26" font-weight="700" fill="#111827">小区买菜团购群</text>
  <text x="114" y="564" font-size="21" fill="#6B7280">团长：今天新鲜鸡蛋到了，大家来拿</text>
  <text x="512" y="526" text-anchor="end" font-size="18" fill="#9CA3AF">昨天</text>

  <!-- Bottom Tab Bar (Target: 我 at x=472, y=906 -> 0.874, 0.944) -->
  <rect y="848" width="540" height="112" fill="#F9FAFB" />
  <line x1="0" y1="848" x2="540" y2="848" stroke="#E5E7EB" stroke-width="2" />

  <!-- Tab 1: 消息 -->
  <circle cx="68" cy="888" r="20" fill="#16A34A" fill-opacity="0.16" />
  <text x="68" y="896" text-anchor="middle" font-size="24">💬</text>
  <text x="68" y="936" text-anchor="middle" font-size="22" font-weight="700" fill="#16A34A">消息</text>

  <!-- Tab 2: 通讯录 -->
  <text x="202" y="896" text-anchor="middle" font-size="24">📖</text>
  <text x="202" y="936" text-anchor="middle" font-size="22" font-weight="600" fill="#6B7280">通讯录</text>

  <!-- Tab 3: 发现 -->
  <text x="338" y="896" text-anchor="middle" font-size="24">🧭</text>
  <text x="338" y="936" text-anchor="middle" font-size="22" font-weight="600" fill="#6B7280">发现</text>

  <!-- Tab 4: 我 (TARGET) -->
  <rect x="424" y="858" width="96" height="90" rx="16" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="1.5" />
  <text x="472" y="896" text-anchor="middle" font-size="26">👤</text>
  <text x="472" y="936" text-anchor="middle" font-size="24" font-weight="800" fill="#111827">我</text>
`);

export const SCREEN_AUTOPAY_2 = phoneShell(`
  <!-- Profile Card -->
  <rect y="58" width="540" height="206" fill="#FFFFFF" />
  <rect x="32" y="102" width="104" height="104" rx="22" fill="#FDE68A" />
  <text x="84" y="170" text-anchor="middle" font-size="56">👵</text>
  <text x="160" y="146" font-size="32" font-weight="800" fill="#111827">花开富贵</text>
  <text x="160" y="188" font-size="22" fill="#6B7280">账号：wx_demo_8821</text>

  <!-- TARGET Row: 服务 (center y=346 -> 0.360, x=270 -> 0.50) -->
  <rect y="286" width="540" height="120" fill="#FFFFFF" />
  <rect x="28" y="314" width="64" height="64" rx="16" fill="#16A34A" />
  <text x="60" y="357" text-anchor="middle" font-size="32" fill="#FFFFFF">✓</text>
  <text x="116" y="356" font-size="30" font-weight="800" fill="#111827">服务</text>
  <text x="506" y="356" text-anchor="end" font-size="30" fill="#9CA3AF">›</text>

  <!-- Other rows -->
  <rect y="428" width="540" height="96" fill="#FFFFFF" />
  <text x="60" y="486" text-anchor="middle" font-size="30">⭐</text>
  <text x="116" y="486" font-size="27" font-weight="600" fill="#374151">收藏</text>
  <text x="506" y="486" text-anchor="end" font-size="28" fill="#9CA3AF">›</text>
  <line x1="116" y1="524" x2="540" y2="524" stroke="#F3F4F6" stroke-width="2" />

  <rect y="526" width="540" height="96" fill="#FFFFFF" />
  <text x="60" y="584" text-anchor="middle" font-size="30">🖼️</text>
  <text x="116" y="584" font-size="27" font-weight="600" fill="#374151">朋友圈相册</text>
  <text x="506" y="584" text-anchor="end" font-size="28" fill="#9CA3AF">›</text>
  <line x1="116" y1="622" x2="540" y2="622" stroke="#F3F4F6" stroke-width="2" />

  <rect y="624" width="540" height="96" fill="#FFFFFF" />
  <text x="60" y="682" text-anchor="middle" font-size="30">⚙️</text>
  <text x="116" y="682" font-size="27" font-weight="600" fill="#374151">设置</text>
  <text x="506" y="682" text-anchor="end" font-size="28" fill="#9CA3AF">›</text>

  <!-- Bottom Tab Bar -->
  <rect y="848" width="540" height="112" fill="#F9FAFB" />
  <line x1="0" y1="848" x2="540" y2="848" stroke="#E5E7EB" stroke-width="2" />
  <text x="68" y="924" text-anchor="middle" font-size="22" fill="#6B7280">消息</text>
  <text x="202" y="924" text-anchor="middle" font-size="22" fill="#6B7280">通讯录</text>
  <text x="338" y="924" text-anchor="middle" font-size="22" fill="#6B7280">发现</text>
  <text x="472" y="924" text-anchor="middle" font-size="22" font-weight="800" fill="#16A34A">我</text>
`);

export const SCREEN_AUTOPAY_3 = phoneShell(`
  <!-- Header -->
  <rect y="58" width="540" height="72" fill="#F4F5F7" />
  <text x="32" y="106" font-size="32" font-weight="700" fill="#111827">‹</text>
  <text x="270" y="106" text-anchor="middle" font-size="30" font-weight="700" fill="#111827">服务</text>

  <!-- Green Hero Card -->
  <rect x="20" y="148" width="500" height="224" rx="24" fill="#16A34A" />
  <!-- Left: 收付款 -->
  <text x="145" y="236" text-anchor="middle" font-size="48">📱</text>
  <text x="145" y="294" text-anchor="middle" font-size="28" font-weight="700" fill="#FFFFFF">收付款</text>
  <line x1="270" y1="184" x2="270" y2="336" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="2" />

  <!-- Right TARGET: 钱包 (center x=395 -> 0.731, y=260 -> 0.271) -->
  <rect x="292" y="170" width="206" height="180" rx="18" fill="#FFFFFF" fill-opacity="0.14" />
  <text x="395" y="236" text-anchor="middle" font-size="48">👛</text>
  <text x="395" y="294" text-anchor="middle" font-size="30" font-weight="800" fill="#FFFFFF">钱包</text>
  <text x="395" y="332" text-anchor="middle" font-size="22" fill="#DCFCE7">¥ 268.50</text>

  <!-- Secondary Cards -->
  <rect x="20" y="396" width="500" height="240" rx="22" fill="#FFFFFF" />
  <text x="44" y="444" font-size="24" font-weight="700" fill="#6B7280">生活服务</text>
  <text x="104" y="518" text-anchor="middle" font-size="40">⚡</text>
  <text x="104" y="564" text-anchor="middle" font-size="22" fill="#374151">水电缴费</text>
  <text x="270" y="518" text-anchor="middle" font-size="40">📞</text>
  <text x="270" y="564" text-anchor="middle" font-size="22" fill="#374151">手机充值</text>
  <text x="436" y="518" text-anchor="middle" font-size="40">🏥</text>
  <text x="436" y="564" text-anchor="middle" font-size="22" fill="#374151">医疗健康</text>

  <rect x="20" y="658" width="500" height="170" rx="22" fill="#FFFFFF" />
  <text x="44" y="706" font-size="24" font-weight="700" fill="#6B7280">交通出行</text>
  <text x="104" y="772" text-anchor="middle" font-size="38">🚌</text>
  <text x="104" y="810" text-anchor="middle" font-size="22" fill="#374151">乘车码</text>
  <text x="270" y="772" text-anchor="middle" font-size="38">🚕</text>
  <text x="270" y="810" text-anchor="middle" font-size="22" fill="#374151">打车出行</text>
`);

export const SCREEN_AUTOPAY_4 = phoneShell(`
  <!-- Header -->
  <rect y="58" width="540" height="72" fill="#FFFFFF" />
  <text x="32" y="106" font-size="32" font-weight="700" fill="#111827">‹</text>
  <text x="270" y="106" text-anchor="middle" font-size="30" font-weight="700" fill="#111827">扣费服务管理</text>
  <line x1="0" y1="130" x2="540" y2="130" stroke="#E5E7EB" stroke-width="2" />

  <!-- Tip Banner -->
  <rect x="20" y="150" width="500" height="78" rx="16" fill="#FEF3C7" />
  <text x="44" y="198" font-size="22" font-weight="700" fill="#92400E">💡 关闭后下月将不再自动扣款</text>

  <!-- Active Subscription Card (TARGET: 关闭扣费 button at x=416 -> 0.77, y=342 -> 0.356) -->
  <rect x="20" y="254" width="500" height="176" rx="22" fill="#FFFFFF" stroke="#FCA5A5" stroke-width="2" />
  <rect x="40" y="284" width="68" height="68" rx="16" fill="#FEE2E2" />
  <text x="74" y="330" text-anchor="middle" font-size="36">🎬</text>
  <text x="124" y="314" font-size="27" font-weight="800" fill="#111827">视频会员连续包月</text>
  <text x="124" y="352" font-size="22" fill="#DC2626" font-weight="700">每月自动扣 ¥25.00</text>
  <text x="40" y="404" font-size="20" fill="#6B7280">签约状态：自动扣费中</text>

  <rect x="336" y="308" width="160" height="68" rx="16" fill="#E0533C" />
  <text x="416" y="351" text-anchor="middle" font-size="25" font-weight="800" fill="#FFFFFF">关闭扣费</text>

  <!-- Inactive Subscription Card -->
  <rect x="20" y="456" width="500" height="148" rx="22" fill="#FFFFFF" />
  <rect x="40" y="486" width="64" height="64" rx="16" fill="#E5E7EB" />
  <text x="72" y="530" text-anchor="middle" font-size="32">🎵</text>
  <text x="122" y="514" font-size="26" font-weight="700" fill="#374151">听书会员月卡</text>
  <text x="122" y="550" font-size="21" fill="#9CA3AF">已关闭 · 不再扣费</text>
`);

/* ============================================================================
 * Template 2: 发当前位置给子女 (4 Steps)
 * ========================================================================== */

export const SCREEN_LOCATION_1 = phoneShell(`
  <!-- Header -->
  <rect y="58" width="540" height="72" fill="#F4F5F7" />
  <text x="32" y="106" font-size="32" font-weight="700" fill="#111827">‹</text>
  <text x="270" y="106" text-anchor="middle" font-size="30" font-weight="700" fill="#111827">宝贝闺女</text>
  <line x1="0" y1="130" x2="540" y2="130" stroke="#E5E7EB" stroke-width="2" />

  <!-- Chat Bubbles -->
  <text x="270" y="176" text-anchor="middle" font-size="19" fill="#9CA3AF">上午 09:38</text>
  <rect x="22" y="204" width="66" height="66" rx="14" fill="#FDE68A" />
  <text x="55" y="250" text-anchor="middle" font-size="34">👩</text>
  <rect x="104" y="204" width="372" height="114" rx="20" fill="#FFFFFF" />
  <text x="126" y="248" font-size="26" font-weight="600" fill="#111827">妈，你现在在哪条路呀？</text>
  <text x="126" y="292" font-size="26" font-weight="600" fill="#111827">发个位置过来，我开车接你！</text>

  <rect x="148" y="352" width="290" height="72" rx="20" fill="#86EFAC" />
  <text x="174" y="398" font-size="26" font-weight="600" fill="#14532D">好嘞，我马上发给你</text>
  <rect x="452" y="352" width="66" height="66" rx="14" fill="#FED7AA" />
  <text x="485" y="398" text-anchor="middle" font-size="34">👵</text>

  <!-- Input Bar (TARGET: + button at x=486 -> 0.90, y=906 -> 0.944) -->
  <rect y="852" width="540" height="108" fill="#F9FAFB" />
  <line x1="0" y1="852" x2="540" y2="852" stroke="#E5E7EB" stroke-width="2" />
  <circle cx="48" cy="906" r="24" fill="none" stroke="#4B5563" stroke-width="3" />
  <text x="48" y="915" text-anchor="middle" font-size="24">🎙️</text>
  <rect x="88" y="876" width="286" height="60" rx="14" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="2" />
  <text x="108" y="915" font-size="22" fill="#9CA3AF">按住说话或打字</text>
  <circle cx="412" cy="906" r="24" fill="none" stroke="#4B5563" stroke-width="3" />
  <text x="412" y="916" text-anchor="middle" font-size="24">😊</text>

  <!-- + TARGET -->
  <circle cx="486" cy="906" r="30" fill="#FFFFFF" stroke="#111827" stroke-width="3.5" />
  <line x1="471" y1="906" x2="501" y2="906" stroke="#111827" stroke-width="4" stroke-linecap="round" />
  <line x1="486" y1="891" x2="486" y2="921" stroke="#111827" stroke-width="4" stroke-linecap="round" />
`);

export const SCREEN_LOCATION_2 = phoneShell(`
  <!-- Header -->
  <rect y="58" width="540" height="72" fill="#F4F5F7" />
  <text x="32" y="106" font-size="32" font-weight="700" fill="#111827">‹</text>
  <text x="270" y="106" text-anchor="middle" font-size="30" font-weight="700" fill="#111827">宝贝闺女</text>

  <!-- Chat snippet -->
  <rect x="22" y="160" width="66" height="66" rx="14" fill="#FDE68A" />
  <text x="55" y="206" text-anchor="middle" font-size="34">👩</text>
  <rect x="104" y="160" width="372" height="106" rx="20" fill="#FFFFFF" />
  <text x="126" y="204" font-size="25" font-weight="600" fill="#111827">妈，点下面的「位置」图标</text>
  <text x="126" y="244" font-size="25" font-weight="600" fill="#111827">就能把你在哪发给我！</text>

  <!-- Input Bar raised -->
  <rect y="486" width="540" height="84" fill="#F9FAFB" />
  <line x1="0" y1="486" x2="540" y2="486" stroke="#E5E7EB" stroke-width="2" />
  <rect x="86" y="502" width="356" height="52" rx="12" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="2" />

  <!-- Drawer Panel (8 icons) -->
  <rect y="570" width="540" height="390" fill="#F3F4F6" />

  <!-- Row 1 -->
  <rect x="34" y="608" width="96" height="96" rx="24" fill="#FFFFFF" />
  <text x="82" y="672" text-anchor="middle" font-size="42">🖼️</text>
  <text x="82" y="736" text-anchor="middle" font-size="22" fill="#374151">相册</text>

  <rect x="158" y="608" width="96" height="96" rx="24" fill="#FFFFFF" />
  <text x="206" y="672" text-anchor="middle" font-size="42">📷</text>
  <text x="206" y="736" text-anchor="middle" font-size="22" fill="#374151">拍摄</text>

  <rect x="282" y="608" width="96" height="96" rx="24" fill="#FFFFFF" />
  <text x="330" y="672" text-anchor="middle" font-size="42">📹</text>
  <text x="330" y="736" text-anchor="middle" font-size="22" fill="#374151">视频通话</text>

  <!-- TARGET: 位置 at center (454, 656) -> (0.841, 0.683) -->
  <rect x="406" y="608" width="96" height="96" rx="24" fill="#DCFCE7" stroke="#16A34A" stroke-width="3" />
  <text x="454" y="672" text-anchor="middle" font-size="44">📍</text>
  <text x="454" y="736" text-anchor="middle" font-size="24" font-weight="800" fill="#15803D">位置</text>

  <!-- Row 2 -->
  <rect x="34" y="776" width="96" height="96" rx="24" fill="#FFFFFF" />
  <text x="82" y="840" text-anchor="middle" font-size="40">🧧</text>
  <text x="82" y="904" text-anchor="middle" font-size="22" fill="#374151">红包</text>

  <rect x="158" y="776" width="96" height="96" rx="24" fill="#FFFFFF" />
  <text x="206" y="840" text-anchor="middle" font-size="40">💸</text>
  <text x="206" y="904" text-anchor="middle" font-size="22" fill="#374151">转账</text>

  <rect x="282" y="776" width="96" height="96" rx="24" fill="#FFFFFF" />
  <text x="330" y="840" text-anchor="middle" font-size="40">🎤</text>
  <text x="330" y="904" text-anchor="middle" font-size="22" fill="#374151">语音输入</text>

  <rect x="406" y="776" width="96" height="96" rx="24" fill="#FFFFFF" />
  <text x="454" y="840" text-anchor="middle" font-size="40">⭐</text>
  <text x="454" y="904" text-anchor="middle" font-size="22" fill="#374151">收藏</text>
`);

export const SCREEN_LOCATION_3 = phoneShell(`
  <!-- Dimmed Chat Background -->
  <rect y="58" width="540" height="902" fill="#374151" fill-opacity="0.65" />

  <!-- Bottom Action Sheet -->
  <path d="M0 632 Q0 604 28 604 L512 604 Q540 604 540 632 L540 960 L0 960 Z" fill="#F3F4F6" />

  <!-- TARGET Option 1: 发送位置 (center x=270 -> 0.50, y=676 -> 0.704) -->
  <rect x="16" y="624" width="508" height="106" rx="20" fill="#FFFFFF" />
  <text x="270" y="672" text-anchor="middle" font-size="32" font-weight="800" fill="#111827">发送位置</text>
  <text x="270" y="708" text-anchor="middle" font-size="20" fill="#16A34A">把我现在所在的地址发给家人</text>

  <!-- Option 2 -->
  <rect x="16" y="742" width="508" height="86" rx="20" fill="#FFFFFF" />
  <text x="270" y="795" text-anchor="middle" font-size="28" font-weight="600" fill="#4B5563">共享实时位置</text>

  <!-- Cancel -->
  <rect x="16" y="848" width="508" height="86" rx="20" fill="#FFFFFF" />
  <text x="270" y="901" text-anchor="middle" font-size="28" font-weight="600" fill="#6B7280">取消</text>
`);

export const SCREEN_LOCATION_4 = phoneShell(`
  <!-- Map Canvas -->
  <rect y="58" width="540" height="580" fill="#E6F4EA" />
  <!-- Simplified Streets -->
  <path d="M0 240 L540 200" stroke="#FFFFFF" stroke-width="26" />
  <path d="M0 430 L540 460" stroke="#FFFFFF" stroke-width="20" />
  <path d="M180 58 L150 638" stroke="#FFFFFF" stroke-width="22" />
  <path d="M380 58 L410 638" stroke="#FDE68A" stroke-width="28" />
  <rect x="210" y="260" width="130" height="120" rx="16" fill="#BBF7D0" />
  <text x="275" y="328" text-anchor="middle" font-size="22" font-weight="700" fill="#166534">人民公园</text>

  <!-- Pin in center -->
  <circle cx="270" cy="390" r="36" fill="#3B82F6" fill-opacity="0.22" />
  <circle cx="270" cy="390" r="12" fill="#2563EB" stroke="#FFFFFF" stroke-width="4" />
  <text x="270" y="370" text-anchor="middle" font-size="46">📍</text>

  <!-- Top Map Controls (TARGET: 发送 button at x=462 -> 0.856, y=108 -> 0.112) -->
  <rect x="20" y="78" width="98" height="60" rx="14" fill="#FFFFFF" fill-opacity="0.92" />
  <text x="69" y="117" text-anchor="middle" font-size="24" font-weight="700" fill="#374151">取消</text>

  <rect x="400" y="76" width="124" height="64" rx="16" fill="#16A34A" />
  <text x="462" y="117" text-anchor="middle" font-size="28" font-weight="800" fill="#FFFFFF">发送</text>

  <!-- Address List Sheet -->
  <rect y="638" width="540" height="322" fill="#FFFFFF" />
  <rect x="24" y="662" width="492" height="92" rx="16" fill="#F0FDF4" stroke="#86EFAC" stroke-width="2" />
  <text x="46" y="704" font-size="28" font-weight="800" fill="#111827">阳光花园小区南门</text>
  <text x="46" y="738" font-size="21" fill="#15803D">✓ 当前已定位 · 距离 10 米以内</text>

  <text x="46" y="808" font-size="25" font-weight="600" fill="#374151">阳光社区卫生服务站</text>
  <text x="46" y="842" font-size="20" fill="#9CA3AF">步行约 120 米</text>
  <line x1="24" y1="864" x2="516" y2="864" stroke="#F3F4F6" stroke-width="2" />
  <text x="46" y="906" font-size="25" font-weight="600" fill="#374151">便民农贸市场东口</text>
`);

/* ============================================================================
 * Template 3: 手机医院预约挂号 (4 Steps)
 * ========================================================================== */

export const SCREEN_HOSPITAL_1 = phoneShell(`
  <!-- Medical Header -->
  <rect y="58" width="540" height="176" fill="#0F766E" />
  <text x="32" y="122" font-size="34" font-weight="800" fill="#FFFFFF">市人民医院 · 便民服务</text>
  <text x="32" y="164" font-size="22" fill="#CCFBF1">手机提前挂号，到院少排队</text>

  <!-- 2x2 Big Cards -->
  <!-- TARGET: 预约挂号 (center x=144 -> 0.267, y=354 -> 0.369) -->
  <rect x="24" y="258" width="240" height="192" rx="24" fill="#FFFFFF" stroke="#0D9488" stroke-width="3" />
  <circle cx="144" cy="322" r="38" fill="#CCFBF1" />
  <text x="144" y="336" text-anchor="middle" font-size="40">🩺</text>
  <text x="144" y="400" text-anchor="middle" font-size="30" font-weight="800" fill="#0F766E">预约挂号</text>
  <text x="144" y="432" text-anchor="middle" font-size="19" fill="#6B7280">提前选科室医生</text>

  <rect x="276" y="258" width="240" height="192" rx="24" fill="#FFFFFF" />
  <circle cx="396" cy="322" r="38" fill="#FEF3C7" />
  <text x="396" y="336" text-anchor="middle" font-size="40">📄</text>
  <text x="396" y="400" text-anchor="middle" font-size="28" font-weight="700" fill="#374151">查化验报告</text>
  <text x="396" y="432" text-anchor="middle" font-size="19" fill="#9CA3AF">化验单手机看</text>

  <rect x="24" y="472" width="240" height="174" rx="24" fill="#FFFFFF" />
  <text x="144" y="544" text-anchor="middle" font-size="40">💊</text>
  <text x="144" y="604" text-anchor="middle" font-size="28" font-weight="700" fill="#374151">门诊缴费</text>

  <rect x="276" y="472" width="240" height="174" rx="24" fill="#FFFFFF" />
  <text x="396" y="544" text-anchor="middle" font-size="40">🪪</text>
  <text x="396" y="604" text-anchor="middle" font-size="28" font-weight="700" fill="#374151">医保电子卡</text>

  <!-- Helpful Notice -->
  <rect x="24" y="676" width="492" height="114" rx="20" fill="#FFFFFF" />
  <text x="48" y="722" font-size="24" font-weight="700" fill="#111827">📌 就诊温馨提示</text>
  <text x="48" y="762" font-size="21" fill="#6B7280">挂号成功后请携带身份证或医保卡按时到院</text>
`, { statusBg: '#0F766E', statusInk: '#FFFFFF' });

export const SCREEN_HOSPITAL_2 = phoneShell(`
  <!-- Header -->
  <rect y="58" width="540" height="72" fill="#FFFFFF" />
  <text x="32" y="106" font-size="32" font-weight="700" fill="#111827">‹</text>
  <text x="270" y="106" text-anchor="middle" font-size="30" font-weight="700" fill="#111827">请选择挂号科室</text>
  <line x1="0" y1="130" x2="540" y2="130" stroke="#E5E7EB" stroke-width="2" />

  <!-- Search bar -->
  <rect x="24" y="152" width="492" height="62" rx="31" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="2" />
  <text x="54" y="191" font-size="23" fill="#9CA3AF">🔍 搜索科室，如“内科”“眼科”</text>

  <!-- TARGET Row 1: 普通内科 (center x=270 -> 0.50, y=314 -> 0.327) -->
  <rect x="24" y="244" width="492" height="140" rx="22" fill="#FFFFFF" stroke="#0D9488" stroke-width="3" />
  <rect x="44" y="280" width="68" height="68" rx="18" fill="#CCFBF1" />
  <text x="78" y="326" text-anchor="middle" font-size="36">❤️</text>
  <text x="132" y="308" font-size="32" font-weight="800" fill="#0F766E">普通内科</text>
  <text x="132" y="352" font-size="21" fill="#4B5563">感冒发烧 · 高血压 · 慢性病开药</text>
  <text x="492" y="324" text-anchor="end" font-size="32" fill="#0F766E">›</text>

  <!-- Row 2 -->
  <rect x="24" y="404" width="492" height="122" rx="22" fill="#FFFFFF" />
  <text x="78" y="476" text-anchor="middle" font-size="34">🦴</text>
  <text x="132" y="458" font-size="29" font-weight="700" fill="#374151">骨科</text>
  <text x="132" y="496" font-size="21" fill="#9CA3AF">腰腿痛 · 关节酸痛</text>
  <text x="492" y="474" text-anchor="end" font-size="30" fill="#9CA3AF">›</text>

  <!-- Row 3 -->
  <rect x="24" y="546" width="492" height="122" rx="22" fill="#FFFFFF" />
  <text x="78" y="618" text-anchor="middle" font-size="34">👁️</text>
  <text x="132" y="600" font-size="29" font-weight="700" fill="#374151">眼科</text>
  <text x="132" y="638" font-size="21" fill="#9CA3AF">视力模糊 · 白内障复查</text>
  <text x="492" y="616" text-anchor="end" font-size="30" fill="#9CA3AF">›</text>

  <!-- Row 4 -->
  <rect x="24" y="688" width="492" height="122" rx="22" fill="#FFFFFF" />
  <text x="78" y="760" text-anchor="middle" font-size="34">🦷</text>
  <text x="132" y="742" font-size="29" font-weight="700" fill="#374151">口腔科</text>
  <text x="132" y="780" font-size="21" fill="#9CA3AF">牙痛 · 镶牙洗牙</text>
  <text x="492" y="758" text-anchor="end" font-size="30" fill="#9CA3AF">›</text>
`);

export const SCREEN_HOSPITAL_3 = phoneShell(`
  <!-- Header -->
  <rect y="58" width="540" height="72" fill="#FFFFFF" />
  <text x="32" y="106" font-size="32" font-weight="700" fill="#111827">‹</text>
  <text x="270" y="106" text-anchor="middle" font-size="30" font-weight="700" fill="#111827">普通内科 · 选医生</text>

  <!-- Date Bar -->
  <rect y="132" width="540" height="112" fill="#FFFFFF" />
  <rect x="24" y="150" width="112" height="76" rx="16" fill="#F3F4F6" />
  <text x="80" y="182" text-anchor="middle" font-size="20" fill="#6B7280">今天</text>
  <text x="80" y="212" text-anchor="middle" font-size="19" fill="#9CA3AF">已满</text>

  <rect x="150" y="150" width="122" height="76" rx="16" fill="#0F766E" />
  <text x="211" y="182" text-anchor="middle" font-size="22" font-weight="800" fill="#FFFFFF">明天 周日</text>
  <text x="211" y="212" text-anchor="middle" font-size="19" fill="#CCFBF1">有号</text>

  <rect x="286" y="150" width="112" height="76" rx="16" fill="#F3F4F6" />
  <text x="342" y="182" text-anchor="middle" font-size="20" fill="#374151">周一</text>
  <text x="342" y="212" text-anchor="middle" font-size="19" fill="#0F766E">有号</text>

  <rect x="412" y="150" width="104" height="76" rx="16" fill="#F3F4F6" />
  <text x="464" y="182" text-anchor="middle" font-size="20" fill="#374151">周二</text>
  <text x="464" y="212" text-anchor="middle" font-size="19" fill="#0F766E">有号</text>

  <!-- Doctor Card 1 (TARGET: 挂号 at x=430 -> 0.796, y=382 -> 0.398) -->
  <rect x="24" y="274" width="492" height="200" rx="24" fill="#FFFFFF" stroke="#99F6E4" stroke-width="2" />
  <circle cx="80" cy="348" r="36" fill="#DBEAFE" />
  <text x="80" y="362" text-anchor="middle" font-size="38">👨‍⚕️</text>
  <text x="134" y="336" font-size="30" font-weight="800" fill="#111827">张明 医师</text>
  <text x="134" y="376" font-size="22" fill="#4B5563">明天上午 08:30-11:30</text>
  <text x="134" y="416" font-size="22" font-weight="700" fill="#0F766E">余号 6 个 · 挂号费 ¥15</text>

  <rect x="366" y="346" width="128" height="72" rx="18" fill="#0F766E" />
  <text x="430" y="392" text-anchor="middle" font-size="28" font-weight="800" fill="#FFFFFF">挂号</text>

  <!-- Doctor Card 2 -->
  <rect x="24" y="498" width="492" height="176" rx="24" fill="#FFFFFF" />
  <circle cx="80" cy="574" r="36" fill="#FCE7F3" />
  <text x="80" y="588" text-anchor="middle" font-size="38">👩‍⚕️</text>
  <text x="134" y="562" font-size="28" font-weight="700" fill="#374151">李芳 主任</text>
  <text x="134" y="602" font-size="22" fill="#9CA3AF">明天下午 · 号已约满</text>
  <rect x="374" y="556" width="120" height="62" rx="16" fill="#E5E7EB" />
  <text x="434" y="596" text-anchor="middle" font-size="24" font-weight="700" fill="#9CA3AF">已约满</text>
`);

export const SCREEN_HOSPITAL_4 = phoneShell(`
  <!-- Header -->
  <rect y="58" width="540" height="72" fill="#FFFFFF" />
  <text x="32" y="106" font-size="32" font-weight="700" fill="#111827">‹</text>
  <text x="270" y="106" text-anchor="middle" font-size="30" font-weight="700" fill="#111827">确认挂号信息</text>
  <line x1="0" y1="130" x2="540" y2="130" stroke="#E5E7EB" stroke-width="2" />

  <!-- Info Summary Card -->
  <rect x="24" y="160" width="492" height="446" rx="24" fill="#FFFFFF" />
  <text x="52" y="218" font-size="24" fill="#6B7280">就诊人</text>
  <text x="488" y="218" text-anchor="end" font-size="28" font-weight="800" fill="#111827">王建国</text>
  <line x1="52" y1="246" x2="488" y2="246" stroke="#F3F4F6" stroke-width="2" />

  <text x="52" y="302" font-size="24" fill="#6B7280">挂号科室</text>
  <text x="488" y="302" text-anchor="end" font-size="28" font-weight="700" fill="#111827">普通内科</text>
  <line x1="52" y1="330" x2="488" y2="330" stroke="#F3F4F6" stroke-width="2" />

  <text x="52" y="386" font-size="24" fill="#6B7280">看病时间</text>
  <text x="488" y="386" text-anchor="end" font-size="28" font-weight="700" fill="#0F766E">明天上午 09:00</text>
  <line x1="52" y1="414" x2="488" y2="414" stroke="#F3F4F6" stroke-width="2" />

  <text x="52" y="470" font-size="24" fill="#6B7280">接诊医生</text>
  <text x="488" y="470" text-anchor="end" font-size="28" font-weight="700" fill="#111827">张明 医师</text>
  <line x1="52" y1="498" x2="488" y2="498" stroke="#F3F4F6" stroke-width="2" />

  <text x="52" y="558" font-size="26" font-weight="700" fill="#111827">挂号费</text>
  <text x="488" y="558" text-anchor="end" font-size="34" font-weight="800" fill="#DC2626">¥ 15.00</text>

  <!-- TARGET Button: 确认预约 (center x=270 -> 0.50, y=826 -> 0.860) -->
  <rect x="32" y="774" width="476" height="104" rx="24" fill="#16A34A" />
  <text x="270" y="838" text-anchor="middle" font-size="34" font-weight="800" fill="#FFFFFF">确认预约挂号</text>
`);

/* ============================================================================
 * Template 4: 手机字体调大更清晰 (4 Steps)
 * ========================================================================== */

export const SCREEN_FONT_1 = phoneShell(`
  <!-- Warm Wallpaper -->
  <rect y="58" width="540" height="902" fill="#FFF7ED" />
  <!-- Clock Widget -->
  <text x="270" y="168" text-anchor="middle" font-size="68" font-weight="800" fill="#7C2D12">09:41</text>
  <text x="270" y="212" text-anchor="middle" font-size="24" font-weight="600" fill="#9A3412">11月28日 星期六 · 晴 18°C</text>

  <!-- Home Screen App Icons (3x2 big icons) -->
  <rect x="46" y="286" width="114" height="114" rx="28" fill="#22C55E" />
  <text x="103" y="362" text-anchor="middle" font-size="54">📞</text>
  <text x="103" y="434" text-anchor="middle" font-size="24" font-weight="700" fill="#1C1917">电话</text>

  <rect x="213" y="286" width="114" height="114" rx="28" fill="#3B82F6" />
  <text x="270" y="362" text-anchor="middle" font-size="54">💬</text>
  <text x="270" y="434" text-anchor="middle" font-size="24" font-weight="700" fill="#1C1917">短信</text>

  <rect x="380" y="286" width="114" height="114" rx="28" fill="#F59E0B" />
  <text x="437" y="362" text-anchor="middle" font-size="54">📷</text>
  <text x="437" y="434" text-anchor="middle" font-size="24" font-weight="700" fill="#1C1917">相机</text>

  <rect x="46" y="484" width="114" height="114" rx="28" fill="#EC4899" />
  <text x="103" y="560" text-anchor="middle" font-size="54">🖼️</text>
  <text x="103" y="632" text-anchor="middle" font-size="24" font-weight="700" fill="#1C1917">相册</text>

  <rect x="213" y="484" width="114" height="114" rx="28" fill="#10B981" />
  <text x="270" y="560" text-anchor="middle" font-size="54">🗓️</text>
  <text x="270" y="632" text-anchor="middle" font-size="24" font-weight="700" fill="#1C1917">日历</text>

  <!-- TARGET: 设置 (center x=437 -> 0.809, y=541 -> 0.564) -->
  <rect x="380" y="484" width="114" height="114" rx="28" fill="#475569" stroke="#1E293B" stroke-width="3" />
  <text x="437" y="560" text-anchor="middle" font-size="56">⚙️</text>
  <text x="437" y="632" text-anchor="middle" font-size="26" font-weight="800" fill="#1C1917">设置</text>
`, { statusBg: '#FFF7ED', statusInk: '#7C2D12' });

export const SCREEN_FONT_2 = phoneShell(`
  <!-- Header -->
  <rect y="58" width="540" height="82" fill="#F4F5F7" />
  <text x="34" y="114" font-size="38" font-weight="800" fill="#111827">设置</text>

  <!-- Settings List -->
  <rect x="20" y="160" width="500" height="456" rx="24" fill="#FFFFFF" />

  <text x="64" y="226" text-anchor="middle" font-size="32">📶</text>
  <text x="114" y="226" font-size="28" font-weight="600" fill="#111827">无线网络 (Wi-Fi)</text>
  <text x="486" y="226" text-anchor="end" font-size="28" fill="#9CA3AF">›</text>
  <line x1="114" y1="264" x2="500" y2="264" stroke="#F3F4F6" stroke-width="2" />

  <text x="64" y="330" text-anchor="middle" font-size="32">🔊</text>
  <text x="114" y="330" font-size="28" font-weight="600" fill="#111827">声音与振动</text>
  <text x="486" y="330" text-anchor="end" font-size="28" fill="#9CA3AF">›</text>
  <line x1="114" y1="368" x2="500" y2="368" stroke="#F3F4F6" stroke-width="2" />

  <!-- TARGET: 显示与亮度 (center x=270 -> 0.50, y=432 -> 0.450) -->
  <rect x="26" y="378" width="488" height="108" rx="18" fill="#FEF3C7" />
  <text x="64" y="444" text-anchor="middle" font-size="36">☀️</text>
  <text x="114" y="444" font-size="30" font-weight="800" fill="#92400E">显示与亮度</text>
  <text x="486" y="444" text-anchor="end" font-size="30" fill="#92400E">›</text>

  <text x="64" y="556" text-anchor="middle" font-size="32">🔋</text>
  <text x="114" y="556" font-size="28" font-weight="600" fill="#111827">电池与省电</text>
  <text x="486" y="556" text-anchor="end" font-size="28" fill="#9CA3AF">›</text>
`);

export const SCREEN_FONT_3 = phoneShell(`
  <!-- Header -->
  <rect y="58" width="540" height="72" fill="#F4F5F7" />
  <text x="32" y="106" font-size="32" font-weight="700" fill="#111827">‹</text>
  <text x="270" y="106" text-anchor="middle" font-size="30" font-weight="700" fill="#111827">显示与亮度</text>

  <!-- Brightness Slider Card -->
  <rect x="20" y="156" width="500" height="140" rx="22" fill="#FFFFFF" />
  <text x="46" y="202" font-size="24" font-weight="700" fill="#6B7280">屏幕亮度</text>
  <rect x="46" y="238" width="448" height="16" rx="8" fill="#E5E7EB" />
  <rect x="46" y="238" width="310" height="16" rx="8" fill="#F59E0B" />
  <circle cx="356" cy="246" r="18" fill="#FFFFFF" stroke="#F59E0B" stroke-width="5" />

  <!-- Options Card -->
  <rect x="20" y="324" width="500" height="270" rx="22" fill="#FFFFFF" />
  <text x="48" y="390" font-size="28" font-weight="600" fill="#111827">护眼模式（减少蓝光）</text>
  <rect x="424" y="362" width="70" height="38" rx="19" fill="#16A34A" />
  <circle cx="474" cy="381" r="15" fill="#FFFFFF" />
  <line x1="46" y1="436" x2="496" y2="436" stroke="#F3F4F6" stroke-width="2" />

  <!-- TARGET: 字体大小与粗细 (center x=270 -> 0.50, y=514 -> 0.535) -->
  <rect x="30" y="454" width="480" height="120" rx="18" fill="#FFF7ED" stroke="#F59E0B" stroke-width="2.5" />
  <text x="64" y="524" font-size="32" font-weight="800" fill="#C2410C">Aa</text>
  <text x="122" y="514" font-size="30" font-weight="800" fill="#111827">字体大小与粗细</text>
  <text x="122" y="550" font-size="21" fill="#9A3412">当前：标准字号</text>
  <text x="488" y="524" text-anchor="end" font-size="30" fill="#C2410C">›</text>
`);

export const SCREEN_FONT_4 = phoneShell(`
  <!-- Header (TARGET: 应用 button at x=456 -> 0.844, y=98 -> 0.102) -->
  <rect y="58" width="540" height="80" fill="#FFFFFF" />
  <text x="32" y="110" font-size="32" font-weight="700" fill="#111827">‹</text>
  <text x="240" y="110" text-anchor="middle" font-size="29" font-weight="700" fill="#111827">字体大小</text>
  <rect x="396" y="68" width="120" height="60" rx="16" fill="#E0533C" />
  <text x="456" y="108" text-anchor="middle" font-size="27" font-weight="800" fill="#FFFFFF">应用</text>

  <!-- Large Font Preview Card -->
  <rect x="24" y="176" width="492" height="360" rx="26" fill="#FFFFFF" />
  <text x="52" y="232" font-size="22" font-weight="700" fill="#16A34A">✓ 已选：特大号字体预览</text>
  <text x="52" y="314" font-size="44" font-weight="800" fill="#111827">这样看字超清楚！</text>
  <text x="52" y="388" font-size="36" font-weight="600" fill="#374151">不戴老花镜也能看清</text>
  <text x="52" y="454" font-size="36" font-weight="600" fill="#374151">微信消息和短信内容。</text>

  <!-- Bottom Font Size Slider -->
  <rect x="24" y="586" width="492" height="220" rx="26" fill="#FFFFFF" />
  <text x="58" y="652" font-size="24" fill="#6B7280">小</text>
  <text x="270" y="652" text-anchor="middle" font-size="30" fill="#4B5563">标准</text>
  <text x="478" y="652" text-anchor="end" font-size="40" font-weight="800" fill="#E0533C">特大</text>

  <line x1="66" y1="726" x2="474" y2="726" stroke="#E5E7EB" stroke-width="10" stroke-linecap="round" />
  <line x1="66" y1="726" x2="474" y2="726" stroke="#E0533C" stroke-width="10" stroke-linecap="round" />
  <circle cx="474" cy="726" r="24" fill="#E0533C" stroke="#FFFFFF" stroke-width="6" />
`);
