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

const categoryAdvice = {
  事业: '事业上，先选一个本周可验证的行动，明确目标、合作人和复盘时间。',
  感情: '感情上，先说清自己的感受和需求，听完对方的回应再决定下一步。',
  求财: '求财上，先把成本、现金流和能承受的损失算清，再决定是否试行。',
  不分类: '先把眼下能做的一步写下来，做完看看实际变化，再决定是否往前。'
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
  const line = reading.initial.lines_text[reading.moving - 1]
  const verdict = traditionalVerdicts.find(([keyword]) => keyword.test(line))?.[1]
    ?? '爻辞未明言吉凶，宜结合所问之事看时机和条件。'
  return { line, verdict, advice: categoryAdvice[category] ?? categoryAdvice.不分类 }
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
