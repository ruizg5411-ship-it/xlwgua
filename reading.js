import { zhouyi } from './zhouyi.js'

const trigrams = [
  null, ['乾', '111'], ['兑', '110'], ['离', '101'], ['震', '100'],
  ['巽', '011'], ['坎', '010'], ['艮', '001'], ['坤', '000']
]

const hexagrams = new Map(zhouyi.map((gua, index) => [gua.upper + gua.lower, { ...gua, number: index + 1 }]))
const namesByLines = new Map(trigrams.filter(Boolean).map(([name, lines]) => [lines, name]))

const traditionalVerdicts = [
  [/凶|无攸利|勿用/, '偏凶，宜止而审势。'],
  [/厉|吝|眚/, '有风险，宜谨慎。'],
  [/大吉|元吉|吉|无咎|悔亡|无悔/, '趋吉，宜依爻辞所示的条件行事。']
]

const trigramImages = {
  乾: ['天', '刚健', '主动推进'],
  兑: ['泽', '和悦', '沟通协调'],
  离: ['火', '明辨', '看清关键'],
  震: ['雷', '发动', '应对变化'],
  巽: ['风', '渐入', '逐步落实'],
  坎: ['水', '险陷', '辨别风险'],
  艮: ['山', '知止', '划清边界'],
  坤: ['地', '柔顺承载', '积累与协作']
}

const movingPositions = [
  '初爻在事情刚起步的位置，先看所凭的条件是否扎实。',
  '二爻居下卦中间，着眼于守住分寸，把眼前能做的做好。',
  '三爻到了下卦尽头，向前一步就要换阶段，尤其需要复核。',
  '四爻进入上卦，又贴近五爻，宜确认上方要求和自己的权限。',
  '五爻居上卦中位，着眼于主事者怎样拿主意、担责任。',
  '上爻在一卦终点，事情发展到尽头，宜留意收尾和转向。'
]

const verdictDirections = [
  '提示这一步阻力较大，宜暂停推进，先确认能否消除阻力。',
  '提示行动仍有风险，宜先找出隐患，再决定做到哪一步。',
  '提示条件合适时有利，先确认条件能否满足，再小步行动。'
]

const otherDirections = [
  [/无不利|无害|不咥/, '提示具备爻辞所说的条件时可能较顺，先看这些条件是否满足。'],
  [/不利|不可|不克|不兴|有悔|无成|失|困/, '提醒此时先查阻碍和代价，决定是否暂缓。'],
  [/有孚|利见大人|求|与|朋/, '把注意力引向可信的回应与可得到的支持。'],
  [/贞|居|归|止|待/, '把注意力引向能否守住立场和当下的节奏。'],
  [/往|涉|行|进|征|出/, '把注意力引向下一步的去向和行动条件。']
]

const categoryAdvice = {
  事业: [
    '先暂停新增承诺，把未完成的事项和各自的代价列出来。找相关人确认最小交付范围，约定何时重新评估。',
    '把最不确定的一个条件单独列出来，找能确认的人当面核对。先做小范围试验，结果达标再加资源。',
    '挑一件本周能完成的事，写清验收标准和负责人。定好复盘时间，从结果判断后续安排。'
  ],
  感情: [
    '有冲突时先暂停回应，留出冷静时间。再约一个双方方便的时间，只谈一件具体发生过的事。',
    '先分清对方说过的话和你自己的猜测。把想确认的问题问清楚，给对方时间回应，再决定下一步。',
    '找一个双方方便的时间，说一件你希望共同做的小事。先听对方怎么想，约定一个双方都愿意试的做法。'
  ],
  求财: [
    '先缓一缓新支出，列清近期要付的账和手头余额。把退款、违约与退出条款看清，再决定是否继续。',
    '先列预算、预期回款时间和最差情况下的缺口。给试行设金额上限和停止条件，到了就回头复核。',
    '核对报价、费用和确认到账的时间，写下这件事的收支估算。用已经收到的款项来评估下一次安排。'
  ],
  不分类: [
    '列出现在一做就难以撤回的决定，先缓一缓。用等待的时间确认还有哪些选择、各要付出什么。',
    '把事实和仍待核实的判断分开写。选最容易核实的一项，核实之后再决定下一步。',
    '把眼下能做的一步写下来，今天先做完这一件。记下做前和做后的变化，再决定是否继续。'
  ]
}

export function cast(numbers) {
  const [upper, lower, third] = numbers.map(Number)
  const [upperName, upperLines] = trigrams[upper % 8 || 8]
  const [lowerName, lowerLines] = trigrams[lower % 8 || 8]
  const moving = third % 6 || 6
  const lines = (lowerLines + upperLines).split('')
  const changed = [...lines]
  changed[moving - 1] = lines[moving - 1] === '1' ? '0' : '1'

  const initial = hexagrams.get(upperName + lowerName)
  const changedUpper = namesByLines.get(changed.slice(3).join(''))
  const changedLower = namesByLines.get(changed.slice(0, 3).join(''))
  return { initial, changed: hexagrams.get(changedUpper + changedLower), lines, changedLines: changed, moving }
}

export function interpretation(reading, category) {
  const { initial, changed, moving } = reading
  const line = initial.lines_text[moving - 1]
  const level = traditionalVerdicts.findIndex(([keyword]) => keyword.test(line))
  const verdict = traditionalVerdicts[level]?.[1]
    ?? '爻辞未明言吉凶，宜结合所问之事看时机和条件。'
  const [upperImage, upperQuality, upperFocus] = trigramImages[initial.upper]
  const [lowerImage, lowerQuality, lowerFocus] = trigramImages[initial.lower]
  const image = initial.upper === initial.lower
    ? '上下皆为' + initial.upper + '，取' + upperImage + '的' + upperQuality + '之象，整体着眼于' + upperFocus + '。'
    : '上' + initial.upper + '为' + upperImage + '，主' + upperQuality + '，下' + initial.lower + '为' + lowerImage + '，主' + lowerQuality + '，合看宜先考虑' + lowerFocus + '，再看如何' + upperFocus + '。'
  const cue = movingCue(line, level)
  const outside = moving > 3
  const [, , nextFocus] = trigramImages[outside ? changed.upper : changed.lower]
  const trend = '由' + initial.name + '变为' + changed.name + '，后续可留意' +
    (outside ? '外部条件' : '手头条件') + '是否逐渐有利于' + nextFocus + '。'
  const advice = Object.hasOwn(categoryAdvice, category) ? categoryAdvice[category] : categoryAdvice.不分类
  return { line, verdict, sections: [
    ['卦象', initial.plain + image],
    ['动爻', movingPositions[moving - 1] + cue],
    ['变卦', changed.plain + trend],
    ['行动建议', advice[level === -1 ? 1 : level]]
  ] }
}

function movingCue(line, level) {
  const text = line.replace(/^[^：:]+[：:]/u, '')
  if (level !== -1) {
    const keyword = text.match(traditionalVerdicts[level][0])[0]
    return '爻辞中的「' + keyword + '」' + verdictDirections[level]
  }
  const cue = otherDirections.find(([pattern]) => pattern.test(text))
  if (cue) return '爻辞中的「' + text.match(cue[0])[0] + '」' + cue[1]
  const opening = text.split(/[，。？！；]/u)[0]
  return '爻辞从「' + opening + '」起笔，可结合所处阶段看条件变化。'
}

export function localDay(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-')
}

export function daysLeft(day, today = localDay()) {
  const elapsed = (Date.parse(today) - Date.parse(day)) / 86_400_000
  return Math.max(0, 90 - elapsed)
}

export function normalizeQuestion(question) {
  return question.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu, '')
}
