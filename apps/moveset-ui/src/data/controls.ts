export type ControlId =
  | 'delete'
  | 'toggle'
  | 'refresh'
  | 'publish'
  | 'email'
  | 'save'
  | 'volume'
  | 'submit'
  | 'expire'
  | 'password'
  | 'sort'
  | 'transfer'
  | 'snooze'
  | 'dark'

export type ControlDef = {
  id: ControlId
  name: string
  move: string
  tag: string
  /** 必杀技一句话说明 */
  descriptionZh: string
  /** 交互提示 */
  hintZh: string
  /** 上游 gallery 同款演示 HTML */
  html: string
}

export const CONTROLS: ControlDef[] = [
  {
    id: 'delete',
    name: 'Delete',
    move: '光束',
    tag: 'moveset-delete',
    descriptionZh: '蓄力后对选中行发射光束，整行碎成像素飞散。',
    hintZh: '先点选一行，再按 Delete。',
    html: '<moveset-delete name="delete" value="final-FINAL.psd" again></moveset-delete>',
  },
  {
    id: 'toggle',
    name: 'Toggle',
    move: '雷击',
    tag: 'moveset-toggle',
    descriptionZh: '三道闪电劈下，把开关扳到新状态。',
    hintZh: '点击开关试试。',
    html: '<moveset-toggle name="toggle"></moveset-toggle>',
  },
  {
    id: 'refresh',
    name: 'Refresh',
    move: '替身',
    tag: 'moveset-refresh',
    descriptionZh: '用缝合的替身撑住画面，真内容在后台加载。',
    hintZh: '按 Refresh，盯着卡片变化。',
    html: '<moveset-refresh name="refresh"></moveset-refresh>',
  },
  {
    id: 'publish',
    name: 'Publish',
    move: '蓄力',
    tag: 'moveset-publish',
    descriptionZh: '按住不放，聚够光芒才会发布出去。',
    hintZh: '按住约一秒半再松手。',
    html: '<moveset-publish name="publish"></moveset-publish>',
  },
  {
    id: 'email',
    name: 'Email',
    move: '力场',
    tag: 'moveset-email',
    descriptionZh: '力场弹开不能出现在邮箱里的字符。',
    hintZh: '往框里砸字符，或直接输入。',
    html: '<moveset-email name="email" value="hello@" keys></moveset-email>',
  },
  {
    id: 'save',
    name: 'Save',
    move: '状态机',
    tag: 'moveset-save',
    descriptionZh: '一颗按钮演五种故障：禁用、卡住、离线、失败、冲突。',
    hintZh: '先选一种麻烦，再点 Save。',
    html: '<moveset-save name="save" picker></moveset-save>',
  },
  {
    id: 'volume',
    name: 'Volume',
    move: '潮汐',
    tag: 'moveset-volume',
    descriptionZh: '推得快时海浪会立起来，跟着音量起伏。',
    hintZh: '拖动滑块，试着快速甩动。',
    html: '<moveset-volume name="volume"></moveset-volume>',
  },
  {
    id: 'submit',
    name: 'Submit',
    move: '幽灵',
    tag: 'moveset-submit',
    descriptionZh: '表单没填完前按钮是幽灵，点不到实处。',
    hintZh: '先不勾选项，直接按 Submit。',
    html: '<moveset-submit name="submit" again></moveset-submit>',
  },
  {
    id: 'expire',
    name: 'Expire',
    move: '剧毒',
    tag: 'moveset-expire',
    descriptionZh: '毒液每过一会儿咬更大一口，直到消息过期。',
    hintZh: '按 Expire，再决定要不要 Cure。',
    html: '<moveset-expire name="expire" again></moveset-expire>',
  },
  {
    id: 'password',
    name: 'Password',
    move: '锻造',
    tag: 'moveset-password',
    descriptionZh: '密码从纸、木、石、铁一路锻到钢，还能敲一下测试。',
    hintZh: '把密码变强，再按 Test。',
    html: '<moveset-password name="password" value="moss"></moveset-password>',
  },
  {
    id: 'sort',
    name: 'Sort',
    move: '抬升',
    tag: 'moveset-sort',
    descriptionZh: '整张列表被拎起来，再按规则重新落下。',
    hintZh: '按 Sort，可以再按一次换规则。',
    html: '<moveset-sort name="sort"></moveset-sort>',
  },
  {
    id: 'transfer',
    name: 'Transfer',
    move: '萌芽',
    tag: 'moveset-transfer',
    descriptionZh: '在一侧种下种子，从另一账户汲取余额。',
    hintZh: '按 Transfer 看资金流动。',
    html: '<moveset-transfer name="transfer" again></moveset-transfer>',
  },
  {
    id: 'snooze',
    name: 'Snooze',
    move: '钻地',
    tag: 'moveset-snooze',
    descriptionZh: '邮件钻进日程表里，到点再钻出来。',
    hintZh: '给邮件选一个稍后提醒的时间。',
    html: '<moveset-snooze name="snooze" time="8:14"></moveset-snooze>',
  },
  {
    id: 'dark',
    name: 'Dark mode',
    move: '撕裂',
    tag: 'moveset-dark',
    descriptionZh: '利爪撕开页面，露出背后的深色世界。',
    hintZh: '开关拨动；本页背景和控件会一起变暗。',
    html: '<moveset-dark name="dark" card></moveset-dark>',
  },
]