import { CURRENT_SCHEMA_VERSION, type Step, type Tutorial } from '../core/types';
import { GENERATED_SCREENS } from './generatedScreensMeta';
import { GENERATED_SCREENS_MORE } from './generatedScreensMetaMore';

const ALL_SCREENS = { ...GENERATED_SCREENS, ...GENERATED_SCREENS_MORE };

/** Home-page groups so 10+ tutorials stay easy to scan. */
export const TEMPLATE_CATEGORIES = [
  { id: 'money', label: '防扣费 · 防诈骗' },
  { id: 'family', label: '和孩子联系' },
  { id: 'life', label: '看病 · 买菜' },
  { id: 'settings', label: '手机设置' },
] as const;
export type TemplateCategoryId = (typeof TEMPLATE_CATEGORIES)[number]['id'];

function makeRealStep(
  screenKey: string,
  id: string,
  text: string,
  dialectHint: string,
): Step {
  const asset = ALL_SCREENS[screenKey];
  if (!asset) throw new Error(`Unknown built-in screen: ${screenKey}`);
  return {
    id,
    imageId: `real-${screenKey}`,
    imageDataUrl: asset.src,
    imageWidth: asset.width,
    imageHeight: asset.height,
    target: { ...asset.target },
    text,
    dialectHint,
    audioId: `voice-${id}`,
    audioDataUrl: `./audio/${id}.mp3`,
  };
}

export const BUILTIN_TEMPLATES: Tutorial[] = [
  {
    id: 'tpl-wechat-autopay',
    version: CURRENT_SCHEMA_VERSION,
    title: '教妈妈关掉自动续费',
    subtitle: '视频会员每月偷扣钱？完整 6 步练会彻底关闭，再也不花冤枉钱',
    category: '防扣费必备',
    accentColor: '#E5252A',
    estimatedMinutes: 2,
    isTemplate: true,
    createdAt: 1764288000000,
    steps: [
      makeRealStep(
        'autopay-01',
        'ap-1',
        '点右下角的「我」',
        '妈，你看最右下角那个小人头像「我」，伸手点一下它！',
      ),
      makeRealStep(
        'autopay-02',
        'ap-2',
        '点绿图标这一行「服务」',
        '好，接着点最上面那个带绿勾图标的「服务」这一行。',
      ),
      makeRealStep(
        'autopay-03',
        'ap-3',
        '点绿卡片右边的「钱包」',
        '点大绿方块右边写着余额的「钱包」，里边能看扣费项目。',
      ),
      makeRealStep(
        'autopay-04',
        'ap-4',
        '点最下面的「支付设置」',
        '往下看，点最底下蓝色图标这一行「支付设置」。',
      ),
      makeRealStep(
        'autopay-05',
        'ap-5',
        '点红标这一行「自动续费」',
        '找到写着「1 项扣费中」的「自动续费」，点进去看看。',
      ),
      makeRealStep(
        'autopay-06',
        'ap-6',
        '点红字按钮「关闭扣费服务」',
        '最后点中间红字「关闭扣费服务」，下个月就不扣钱啦！',
      ),
    ],
  },
  {
    id: 'tpl-send-location',
    version: CURRENT_SCHEMA_VERSION,
    title: '给家人发送当前位置',
    subtitle: '出门买菜散步说不清在哪？完整 5 步发精准定位，开车接人超方便',
    category: '出行防走丢',
    accentColor: '#07C160',
    estimatedMinutes: 1,
    isTemplate: true,
    createdAt: 1764288001000,
    steps: [
      makeRealStep(
        'location-01',
        'loc-1',
        '先点开聊天「宝贝闺女」',
        '打开消息列表，先点最上面咱俩的对话框「宝贝闺女」。',
      ),
      makeRealStep(
        'location-02',
        'loc-2',
        '点右下角圆圈加号「＋」',
        '进到聊天框后，戳最右下角那个圆圈加号！',
      ),
      makeRealStep(
        'location-03',
        'loc-3',
        '点绿色定位图标「位置」',
        '下面弹出来的格子，点第一排最右边绿色的「位置」。',
      ),
      makeRealStep(
        'location-04',
        'loc-4',
        '点第一行「发送位置」',
        '选最上面这一行大字「发送位置」，别点成共享位置哈。',
      ),
      makeRealStep(
        'location-05',
        'loc-5',
        '看准地址，点右上角「发送」',
        '确认红针指着你那儿，点右上角绿按钮「发送」我就来接你！',
      ),
    ],
  },
  {
    id: 'tpl-hospital-booking',
    version: CURRENT_SCHEMA_VERSION,
    title: '手机提前预约医院挂号',
    subtitle: '不用大清早去医院排长队，在家 5 步选科室挑时段，提前约好号',
    category: '就医挂号',
    accentColor: '#0F766E',
    estimatedMinutes: 2,
    isTemplate: true,
    createdAt: 1764288002000,
    steps: [
      makeRealStep(
        'hospital-01',
        'hosp-1',
        '点左上角绿色「预约挂号」',
        '打开医院小程序，先点左上角最大那个青绿色「预约挂号」。',
      ),
      makeRealStep(
        'hospital-02',
        'hosp-2',
        '点右侧第一行「普通内科门诊」',
        '常规开药量血压就点右侧最上面「普通内科门诊」。',
      ),
      makeRealStep(
        'hospital-03',
        'hosp-3',
        '找有余号医生，点「余 6 · 挂号」',
        '选明天有号的张明医生，点右下角青绿色「余 6 · 挂号」。',
      ),
      makeRealStep(
        'hospital-04',
        'hosp-4',
        '点推荐时段「09:00 - 09:30」',
        '挑个不赶早的时间，点标着推荐的「09:00 - 09:30」。',
      ),
      makeRealStep(
        'hospital-05',
        'hosp-5',
        '核对信息，点「确认提交预约」',
        '核对名字和诊室没问题，点最底下大绿按钮就约上啦！',
      ),
    ],
  },
  {
    id: 'tpl-big-font',
    version: CURRENT_SCHEMA_VERSION,
    title: '把手机字体调大不费眼',
    subtitle: '手机字太小看着费劲？完整 5 步调成特大粗字，不戴老花镜也能看清',
    category: '护眼适老',
    accentColor: '#2563EB',
    estimatedMinutes: 1,
    isTemplate: true,
    createdAt: 1764288003000,
    steps: [
      makeRealStep(
        'font-01',
        'font-1',
        '在桌面点灰色齿轮「设置」',
        '回到手机桌面，点第二排最右边灰色齿轮图标「设置」。',
      ),
      makeRealStep(
        'font-02',
        'font-2',
        '点小太阳图标「显示与亮度」',
        '往下看，点蓝色小太阳图标那一栏「显示与亮度」。',
      ),
      makeRealStep(
        'font-03',
        'font-3',
        '点橙色 Aa「字体大小与粗细」',
        '点中间橙色 Aa 图标这一栏「字体大小与粗细」。',
      ),
      makeRealStep(
        'font-04',
        'font-4',
        '点最右下角的大写「A」',
        '点屏幕最右下角那个最大号的蓝色大写「A」，把字调大！',
      ),
      makeRealStep(
        'font-05',
        'font-5',
        '看清预览，点右上角「应用」',
        '字变大看清了吧？点右上角蓝色按钮「应用」保存下来！',
      ),
    ],
  },
  {
    id: 'tpl-video-call',
    version: CURRENT_SCHEMA_VERSION,
    title: '给孩子打视频电话',
    subtitle: '想孩子了就视频一下，4 步打出去，不用等孩子打过来',
    category: '和孩子联系',
    accentColor: '#07C160',
    estimatedMinutes: 1,
    isTemplate: true,
    createdAt: 1764288004000,
    steps: [
      makeRealStep('video-01', 'vc-1', '点开聊天「宝贝闺女」', '先在消息列表里点最上面咱俩的对话框「宝贝闺女」。'),
      makeRealStep('video-02', 'vc-2', '点右下角圆圈加号「＋」', '进来以后，点最右下角那个圆圈加号。'),
      makeRealStep('video-03', 'vc-3', '点摄像机图标「视频通话」', '下面弹出一排格子，点第一排第三个摄像机「视频通话」。'),
      makeRealStep('video-04', 'vc-4', '再点一次「视频通话」', '最后点上面那行「视频通话」，我这边就响啦！'),
    ],
  },
  {
    id: 'tpl-send-photo',
    version: CURRENT_SCHEMA_VERSION,
    title: '把手机里的照片发给孩子',
    subtitle: '拍了好看的照片想给孩子看？4 步从相册里挑一张发出去',
    category: '和孩子联系',
    accentColor: '#07C160',
    estimatedMinutes: 1,
    isTemplate: true,
    createdAt: 1764288005000,
    steps: [
      makeRealStep('photo-01', 'ph-1', '在聊天里点右下角「＋」', '在跟我的聊天里，点最右下角那个圆圈加号。'),
      makeRealStep('photo-02', 'ph-2', '点第一个图标「相册」', '点第一排最左边的「相册」，就能看到你拍的照片了。'),
      makeRealStep('photo-03', 'ph-3', '点第一张照片右上角的小圆圈', '想发哪张，就点那张照片右上角的小圆圈，变绿就是选上了。'),
      makeRealStep('photo-04', 'ph-4', '点右下角绿色「发送(1)」', '选好了点右下角绿色的「发送」，我马上就能看到！'),
    ],
  },
  {
    id: 'tpl-pay-code',
    version: CURRENT_SCHEMA_VERSION,
    title: '买菜时出示付款码',
    subtitle: '菜市场、超市扫码付钱，3 步打开付款码给收银员扫',
    category: '买菜付款',
    accentColor: '#2AAE67',
    estimatedMinutes: 1,
    isTemplate: true,
    createdAt: 1764288006000,
    steps: [
      makeRealStep('pay-01', 'pay-1', '点右上角圆圈加号「＋」', '在消息页，点最右上角那个圆圈加号。'),
      makeRealStep('pay-02', 'pay-2', '点最下面一行「收付款」', '弹出来的黑框里，点最下面一行「收付款」。'),
      makeRealStep('pay-03', 'pay-3', '点「点击显示付款码」给收银员扫', '点中间的「点击显示付款码」，把屏幕对着收银员扫就行。付款码别发给别人哈！'),
    ],
  },
  {
    id: 'tpl-block-scam-call',
    version: CURRENT_SCHEMA_VERSION,
    title: '挂断并拉黑诈骗电话',
    subtitle: '自称客服、说账户异常的陌生来电？4 步挂断并拉黑，以后再也打不进来',
    category: '防诈骗',
    accentColor: '#FF3B30',
    estimatedMinutes: 1,
    isTemplate: true,
    createdAt: 1764288007000,
    steps: [
      makeRealStep('call-01', 'bc-1', '标着「疑似诈骗」，点红色「拒绝」', '屏幕上写着疑似诈骗的，别接！直接点左下角红色「拒绝」。'),
      makeRealStep('call-02', 'bc-2', '点这个号码右边的蓝色「i」', '在最近通话里，点那个红色号码最右边的蓝色小圆圈「i」。'),
      makeRealStep('call-03', 'bc-3', '点红字「阻止此来电号码」', '往下看，点最下面红色的「阻止此来电号码」。'),
      makeRealStep('call-04', 'bc-4', '再点红字「阻止此号码」确认', '最后再点一次红字「阻止此号码」，这个骗子就打不进来了！'),
    ],
  },
  {
    id: 'tpl-report-scam-sms',
    version: CURRENT_SCHEMA_VERSION,
    title: '识破并删除"退款"诈骗短信',
    subtitle: '说包裹丢了要赔钱、让你点链接填银行卡？千万别点，3 步删掉并举报',
    category: '防诈骗',
    accentColor: '#FF3B30',
    estimatedMinutes: 1,
    isTemplate: true,
    createdAt: 1764288008000,
    steps: [
      makeRealStep('sms-01', 'sms-1', '点开这条「快递理赔」短信', '先点开最上面这条说快递丢了要赔钱的短信，看看它想干嘛。'),
      makeRealStep('sms-02', 'sms-2', '不点链接！点蓝字「报告垃圾信息」', '里面的蓝色链接千万别点！点下面的蓝字「报告垃圾信息」。'),
      makeRealStep('sms-03', 'sms-3', '点红字「删除并报告垃圾信息」', '点红字「删除并报告垃圾信息」，骗子短信就没了。'),
    ],
  },
  {
    id: 'tpl-home-wifi',
    version: CURRENT_SCHEMA_VERSION,
    title: '连上家里的 Wi-Fi 省流量',
    subtitle: '在家看视频总提示流量不够？4 步连上家里的无线网',
    category: '手机设置',
    accentColor: '#007AFF',
    estimatedMinutes: 1,
    isTemplate: true,
    createdAt: 1764288009000,
    steps: [
      makeRealStep('font-01', 'wifi-1', '在桌面点灰色齿轮「设置」', '回到手机桌面，点灰色齿轮图标「设置」。'),
      makeRealStep('wifi-02', 'wifi-2', '点蓝色图标「无线局域网」', '点蓝色扇形图标那一行「无线局域网」。'),
      makeRealStep('wifi-03', 'wifi-3', '点咱家的网络「Wang-Home-5G」', '在下面的网络里，找咱家路由器上写的名字「Wang-Home-5G」点一下。'),
      makeRealStep('wifi-04', 'wifi-4', '密码输好后，点右上角「加入」', '密码照着路由器背面输好，点右上角蓝字「加入」就连上了！'),
    ],
  },
];

/** Which home-page group each built-in tutorial belongs to. */
export const TEMPLATE_GROUP_OF: Record<string, TemplateCategoryId> = {
  'tpl-wechat-autopay': 'money',
  'tpl-block-scam-call': 'money',
  'tpl-report-scam-sms': 'money',
  'tpl-send-location': 'family',
  'tpl-video-call': 'family',
  'tpl-send-photo': 'family',
  'tpl-hospital-booking': 'life',
  'tpl-pay-code': 'life',
  'tpl-big-font': 'settings',
  'tpl-home-wifi': 'settings',
};

export function findBuiltinTemplate(id: string): Tutorial | undefined {
  return BUILTIN_TEMPLATES.find((t) => t.id === id);
}
