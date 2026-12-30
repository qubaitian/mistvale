import { DEFAULT_DAMAGE } from './damage.js'
export const HEROES = {
  warden: {
    name: '铁卫',
    role: '近战 · 保护',
    hp: 280,
    speed: 5.2,
    range: 2.65,
    period: 0.75,
    tip: '贴身迎战，用盾保护身边的队友。',
    skills: [
      ['旋风斩', 4, '横扫身边的敌人，造成范围伤害。', 'slash'],
      ['破阵', 7, '向前冲锋，击伤沿途的敌人。', 'charge'],
      ['誓约壁垒', 18, '治疗附近友军，提供短时减伤。', 'ward'],
    ],
  },
  ranger: {
    name: '巡林客',
    role: '远程 · 游猎',
    hp: 166,
    speed: 6.9,
    range: 7.8,
    period: 0.63,
    tip: '擅长侦察和追击，翻滚能快速拉开距离。',
    skills: [
      ['散射', 4, '向前方扇形区域齐射。', 'arrows'],
      ['疾行', 6, '向前翻滚，短暂加速。', 'dash'],
      ['箭雨', 15, '向目标区域倾泻箭雨。', 'rain'],
    ],
  },
  gunner: {
    name: '火枪手',
    role: '远程 · 爆发',
    hp: 185,
    speed: 4.65,
    range: 10,
    period: 1.27,
    tip: '射程最远，跟随铁卫从后排输出。',
    skills: [
      ['穿甲弹', 5, '重击直线上的所有敌人。', 'shot'],
      ['震退弹', 8, '轰击近身敌人并向后跳开。', 'blast'],
      ['重炮轰击', 17, '轰击目标区域，重创范围内的敌人。', 'bomb'],
    ],
  },
  oracle: {
    name: '祈星师',
    role: '远程 · 治疗',
    hp: 190,
    speed: 5.5,
    range: 7.3,
    period: 0.92,
    tip: '为队友恢复生命，集结时发挥最大作用。',
    skills: [
      ['星芒', 4, '引爆一片星光，伤害目标周围的敌人。', 'spark'],
      ['春晖', 8, '治疗自己和附近的队友。', 'heal'],
      ['星幕', 19, '大幅恢复附近友军生命并提供短时减伤。', 'stars'],
    ],
  },
}
export const ITEMS = {
  blade: ['精铁刃', `伤害提高 ${DEFAULT_DAMAGE.blade}%`, 'blade'],
  boots: ['行风靴', '移速提高 16%', 'boots'],
  mail: ['铜鳞甲', '生命上限提高 18%', 'mail'],
  charm: ['山灵符', '技能冷却缩短 10%', 'charm'],
}
export const TALENTS = {
  swift: ['灵巧', '普通攻击间隔缩短 20%', 'shot'],
  brave: ['坚韧', `承受伤害降低 ${DEFAULT_DAMAGE.brave}%`, 'ward'],
  tide: ['回响', '技能冷却缩短 20%', 'spark'],
}
export const TEAMS = ['苍松盟', '赤枫盟']
export const MODES = {
  valley: {
    name: '双旗争鸣',
    size: [20, 20],
    duration: 300,
    limit: 320,
    icon: 'flag',
    hint: '抢占据点，护送矿车，击退兽群。先得 320 分或时间结束时领先的一方获胜。',
  },
  pact: {
    name: '山谷盟约',
    size: [20, 20],
    duration: 240,
    limit: 0,
    icon: 'pact',
    hint: '前半场争夺据点积累优势。过半后双方结盟，限时击败岩冠巨像，共守圣火。',
  },
  pass: {
    name: '长桥突围',
    size: [16, 20],
    duration: 195,
    limit: 0,
    icon: 'cart',
    hint: '苍松盟护送矿车穿过长桥抵达东岸，赤枫盟设法拦截。矿车被毁或超时则赤枫盟获胜。',
  },
}
export const POINTS = { capture: 8, defend: 16, escort: 25 }
export const TYPES = { capture: '占点', escort: '护送', defend: '守卫' }
export const STEP = 0.05
export const clamp = (n, l, h) => Math.max(l, Math.min(h, n))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const mix = (a, b, f) => a + (b - a) * f
export function random(seed) {
  let n = seed | 0
  return () => {
    let u = (n += 0x6d2b79f5)
    u = Math.imul(u ^ (u >>> 15), u | 1)
    u ^= u + Math.imul(u ^ (u >>> 7), u | 61)
    return ((u ^ (u >>> 14)) >>> 0) / 4294967296
  }
}
export const levelHp = (h, level) =>
  Math.round(HEROES[h.hero].hp * (1 + (level - 1) * 0.075) * (h.item === 'mail' ? 1.18 : 1))
export const cooldown = (h, index) =>
  HEROES[h.hero].skills[index][1] * (h.talent === 'tide' ? 0.8 : 1) * (h.item === 'charm' ? 0.9 : 1)
