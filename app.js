import { displayFontFor, questionFontFor } from './display-fonts.js?v=6.3.14-expanded'
import { selectStory } from './stories.js?v=6.3.14-classics'
import { cast, interpretation, localDay, daysLeft, normalizeQuestion } from './reading.js?v=6.3.14-reading'

// 开启后，正式模式恢复每日一卦免费、分享解锁第二卦。
const DAILY_LIMIT_ENABLED = false

const deck = document.querySelector('#deck')
const stage = document.querySelector('#stage')
const themeColor = document.querySelector('meta[name="theme-color"]')
const build = document.querySelector('meta[name="q11-build"]').content
document.querySelector('#build-label').textContent = '版本 ' + build
const cards = [...stage.querySelectorAll('.card')]
const caster = cards[1]
const storyName = document.querySelector('#story-name')
const storySource = document.querySelector('#story-source')
const storyQuote = document.querySelector('#story-quote')
const storyText = document.querySelector('#story-text')
const storyMeaning = document.querySelector('#story-meaning')
const shareBody = document.querySelector('#reading-scroll')
const shareArt = cards[3].querySelector('.card-art')
const omenArt = caster.querySelector('.card-art')
const sharePlate = cards[3].querySelector('.plate-visual')
const coach = document.querySelector('#coach')
const coachToggle = document.querySelector('#coach-toggle')
const guideTab = document.querySelector('#guide-tab')
const guideVideo = document.querySelector('#guide-video')
const guidePortrait = document.querySelector('#guide-portrait')
const stillPortrait = guidePortrait.getAttribute('src')
const deckNavigation = document.querySelector('.deck-navigation')
const dots = [...document.querySelectorAll('#dots button')]
const deckPosition = document.querySelector('#deck-position')
const deckFace = document.querySelector('#deck-face')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const form = document.querySelector('#cast-form')
const submit = document.querySelector('#cast-submit')
const clear = document.querySelector('#clear')
const random = document.querySelector('#random')
const question = form.elements.question
const numberInputs = [...form.querySelectorAll('.number')]
const castTour = document.querySelector('#cast-tour')
const castTourSpotlight = document.querySelector('#cast-tour-spotlight')
const castTourArrow = document.querySelector('#cast-tour-arrow')
const castTourText = document.querySelector('#cast-tour-text')
const castTourNext = document.querySelector('#cast-tour-next')
const castTourSteps = [
  { target: question, text: '先写你要求的事' },
  { target: numberInputs[0], text: '填一组三位数，定上卦' },
  { target: numberInputs[1], text: '再填一组三位数，定下卦' },
  { target: numberInputs[2], text: '再填一组三位数，定动爻' },
  { target: submit, text: '点这里开始起卦' },
  { target: clear, text: '点这里清空，重新填' },
  { target: random, text: '想不出数字？点这里随机填三组' }
]
const categories = [...form.querySelectorAll('.category')]
const questionArc = document.querySelector('#question-arc')
const omen = document.querySelector('#omen')
const share = document.querySelector('#share')
const shareLimit = share.querySelector('.share-limit')
const shareEntry = document.querySelector('#share-entry')
const notice = document.querySelector('#notice')
const noticeMessage = document.querySelector('#notice-message')
const restriction = document.querySelector('#restriction-dialog')
const restrictionResult = document.querySelector('#restriction-result')
const names = ['问卦须知', '起卦', '周易小典故', '卦辞详解']
const paths = ['guide', 'yellow', 'green']
const shareCategories = new Map([['work', '事业'], ['love', '感情'], ['wealth', '求财'], ['general', '不分类']])
const categoryKeywords = {
  事业: ['工作', '事业', '职业', '升职', '加薪', '面试', '跳槽', '创业', '开店', '生意', '老板', '上司', '同事', '项目', '考试', '学业'],
  感情: ['感情', '姻缘', '爱情', '恋爱', '结婚', '对象', '男友', '女友', '喜欢', '暗恋', '分手', '复合', '桃花', '脱单', '相亲'],
  求财: ['财运', '求财', '发财', '赚钱', '工资', '收入', '投资', '理财', '股票', '基金', '彩票', '买房', '买车']
}
const digits = '零一二三四五六七八九'
const testing = new URLSearchParams(location.search).get('test') === '1'
const enforceDailyLimit = DAILY_LIMIT_ENABLED && !testing
const storageKey = testing ? 'suan-gua.h5.test.v1' : 'suan-gua.h5.v1'
const guidanceKey = 'suan-gua.h5.guidance.v6'
const storyKey = 'suan-gua.h5.last-story'
const castTourKey = 'suan-gua.h5.cast-tour.' + build
const appStorage = () => testing ? sessionStorage : localStorage
const samples = [
  { id: 'sample-1', q: '去朋友那聊 AI 变现', date: '2026-11-29', numbers: ['523', '689', '159'], category: '事业' },
  { id: 'sample-2', q: '求客源', date: '2026-11-29', numbers: ['326', '147', '012'], category: '求财' },
  { id: 'sample-3', q: '朋友求子', date: '2026-11-28', numbers: ['139', '764', '274'], category: '不分类' },
  { id: 'sample-4', q: '工作', date: '2026-11-28', numbers: ['123', '456', '789'], category: '事业' },
  { id: 'sample-5', q: '来福变现', date: '2026-11-28', numbers: ['008', '003', '001'], category: '求财', reconstructed: true }
]
let state = { records: [], cooldowns: {} }
let storageUnavailable = false
let current = 0
let categoryOverride = null
let currentReading = null
let sharingRecord = null
let guideMotion
let lastStory = -1
let previousResult
let sharePlateMask
let sharePlateMaskLoading = false
let castTimer
let pageTimer
let toastTimer
let shareImageRequest
let shareFile
let sendingShare = false
let saving = false
let manualCoach = false
let castTourStep = -1
let castTourEditing = false
let castTourSeen = false
let castTourReturning = false
let guidance = {}
try { guidance = JSON.parse(appStorage().getItem(guidanceKey)) ?? {} } catch {}
try { castTourSeen = localStorage.getItem(castTourKey) === 'yes' } catch {}
if (testing) {
  const testLink = document.querySelector('#test-mode-link')
  testLink.href = location.pathname + '#yellow'
  testLink.textContent = '返回正式模式'
  const quickLink = document.querySelector('#test-quick-link')
  quickLink.querySelector('span').textContent = '测试中 ·\n不限次数'
  quickLink.classList.add('test-active')
  quickLink.href = testLink.href
  quickLink.setAttribute('aria-label', '测试中 · 不限次数，返回正式模式')
}

function makeElement(tag, value, className) {
  const node = document.createElement(tag)
  if (value) node.textContent = value
  if (className) node.className = className
  return node
}

function artBox(node, [x, y, w, h]) {
  for (const [key, value] of Object.entries({ x, y, w, h })) node.style.setProperty('--' + key, value)
  return node
}

function decoration(name, box) {
  return artBox(makeElement('i', '', 'art-piece art-sprite art-' + name), box)
}

const sceneArt = [
  [],
  [['lantern', 168, 706, 54, 62]],
  [['crane', 176, 722, 46, 73], ['tree', 264, 732, 126, 112]]
]
const shareScenes = {
  求财: { emblem: ['ingot', 160, 72, 70, 55], person: ['wealth-god', 606, 112, 104] },
  事业: { emblem: ['mountain', 155, 71, 80, 58], person: ['jiang', 593, 82, 122] },
  感情: { emblem: ['plum', 163, 75, 64, 60], person: ['matchmaker', 603, 93, 109] },
  不分类: { emblem: ['plum', 168, 78, 53, 51], person: ['laojun', 572, 86, 103] }
}

const cloudTracks = [
  { box: [15, 48, 126, 86], speed: 10 },
  { box: [308, 188, 70, 48], speed: 6 },
  { box: [24, 321, 82, 56], speed: 8, foreground: true },
  { box: [300, 562, 76, 52], speed: 7, foreground: true }
]

const guideCloudTracks = [...cloudTracks, { box: [148, 455, 90, 62], speed: 8 }]

function mountScene(card, index) {
  const atmosphere = card.querySelector('.atmosphere')
  const isGuide = index === 0
  const distantClouds = makeElement('div', '', 'cloud-layer')
  atmosphere.append(distantClouds)
  const nearClouds = isGuide ? null : makeElement('div', '', 'cloud-layer cloud-layer-front')
  if (nearClouds) {
    if (card.classList.contains('sharing')) card.querySelector('.plate-visual').after(nearClouds)
    else atmosphere.append(nearClouds)
  }
  const tracks = isGuide ? guideCloudTracks : cloudTracks
  const timeScale = isGuide ? 1.5 : 1
  for (const { box, speed, foreground } of tracks) {
    const [x, , width] = box
    const cloud = decoration('cloud', box)
    cloud.classList.add('cloud')
    cloud.style.setProperty('--flight-from', -width - x)
    cloud.style.setProperty('--flight-to', 390 - x)
    cloud.style.animationDuration = (390 + width) / speed * timeScale + 's'
    cloud.style.animationDelay = -(x + width) / speed * timeScale + 's'
    const layer = foreground && nearClouds ? nearClouds : distantClouds
    layer.append(cloud)
  }
  const swimmers = [
    { box: [19, 55, 47, 34], phase: .14, period: 32, travel: 96, wave: 2 },
    { box: [24, 757, 48, 35], phase: .61, period: 34, travel: 100, wave: 3 }
  ].map(track => {
    const fish = artBox(makeElement('i', '', 'art-piece fish'), track.box)
    const turn = makeElement('i', '', 'fish-turn')
    turn.append(makeElement('i', '', 'fish-tail'), makeElement('i', '', 'fish-body'))
    fish.append(turn)
    atmosphere.append(fish)
    return { ...track, fish, turn, steering: Math.sin(2 * Math.PI * .6 / track.period) }
  })
  const artwork = card.querySelector('.card-art')
  for (const [name, ...box] of sceneArt[index] ?? []) {
    const art = decoration(name, box)
    if (name === 'crane') art.classList.add('character-entrance')
    artwork.append(art)
  }
  return swimmers
}

const swimmersByCard = cards.map(mountScene)
let swimFrame

function paintFish(now) {
  for (const { fish, turn, phase, period, travel, wave, steering } of swimmersByCard[current]) {
    const orbit = 2 * Math.PI * ((now / 1000 / period + phase) % 1)
    const x = travel / 2 * (1 - Math.cos(orbit))
    const y = 5 * Math.sin(orbit * wave)
    fish.style.transform = 'translate(calc(' + x.toFixed(2) + ' * var(--u)), calc(' + y.toFixed(2) + ' * var(--u)))'
    turn.style.transform = 'rotateY(' + (90 * (1 - Math.tanh(Math.sin(orbit) / steering))).toFixed(2) + 'deg)'
  }
  swimFrame = requestAnimationFrame(paintFish)
}

function syncSwim() {
  cancelAnimationFrame(swimFrame)
  if (!reducedMotion.matches) swimFrame = requestAnimationFrame(paintFish)
}

reducedMotion.addEventListener('change', syncSwim)

function markGuidance(field) {
  guidance = { ...guidance, [field]: true }
  try { appStorage().setItem(guidanceKey, JSON.stringify(guidance)) } catch {}
}

function refreshCoach() {
  const first = current > 0 && current < 3 && guidance.dismissed !== true && guidance.swiped !== true
  coach.hidden = !manualCoach && (castTourStep >= 0 || !first)
  document.querySelector('#test-label').hidden = !testing || current === 1
  coachToggle.setAttribute('aria-expanded', String(!coach.hidden))
  coach.querySelector('[data-coach-next]').textContent = names[(current + 1) % 3]
  coach.querySelector('[data-coach-previous]').textContent = names[(current + 2) % 3]
  const prompts = ['点圆盘进入起卦', '点数字或问题原位填写', '每次翻来会看到一则新典故', '点牌匾两侧返回起卦结果']
  coach.querySelector('[data-coach-tap]').textContent = prompts[current]
}

guideTab.addEventListener('click', () => go(0, -1))
document.querySelector('#guide-cover-action').addEventListener('click', () => go(1, 1))

function supportsGuideVideoAlpha() {
  const probe = document.createElement('video')
  if (!probe.canPlayType('video/webm; codecs="vp9"')) return Promise.resolve(false)
  probe.preload = 'auto'
  probe.muted = true
  probe.playsInline = true

  // The encoded 16px frame is transparent on the left and opaque on the right.
  return new Promise(resolve => {
    const timer = setTimeout(() => finish(false), 1500)
    function finish(supported) {
      clearTimeout(timer)
      probe.onloadeddata = probe.onerror = null
      probe.removeAttribute('src')
      probe.load()
      resolve(supported)
    }
    probe.onloadeddata = () => {
      let supported = false
      try {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 16
        const context = canvas.getContext('2d', { willReadFrequently: true })
        context.drawImage(probe, 0, 0)
        const rgba = context.getImageData(0, 8, 16, 1).data
        supported = rgba[4 * 3 + 3] === 0 && rgba[4 * 12 + 3] === 255
      } catch {}
      finish(supported)
    }
    probe.onerror = () => finish(false)
    probe.src = 'data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAIhEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEnTbuMU6uEHFO7a1OsggIL7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDBXQYxMYXZmNjEuNy4xMDBEiYhAX0AAAAAAABZUrmvMrgEAAAAAAABD14EBc8WI5kRaBnYRMeacgQAitZyDdW5kiIEAhoVWX1ZQOYOBASPjg4QHc1lA4JSwgRC6gRCagQJTwIEBVbCEVbmBARJUw2dAf3Nzn2PAgGfImUWjh0VOQ09ERVJEh4xMYXZmNjEuNy4xMDBzc9pjwItjxYjmRFoGdhEx5mfIpUWjh0VOQ09ERVJEh5hMYXZjNjEuMTkuMTAwIGxpYnZweC12cDlnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAwLjEyNTAwMDAwMAAfQ7Z12ueBAKDVoaaBAAAAgkmDQgAA8AD2ADgkHBg+AAAgIABMh///9RvP///7PsDeoHWhqqao7oEBpaOCSYNCAADwAPYAOCQcGD4AACAgAFFgf///a9l///+2YRrYABxTu2uRu4+zgQC3iveBAfGCAazwgQM='
  })
}

async function updateGuideVideo() {
  if (reducedMotion.matches && guidePortrait.getAttribute('src') !== stillPortrait) guidePortrait.src = stillPortrait
  if (current !== 0 || reducedMotion.matches) {
    guideVideo.pause()
    delete guideVideo.dataset.playing
    return
  }

  guideMotion ??= supportsGuideVideoAlpha()
  const videoSupported = await guideMotion
  if (current !== 0 || reducedMotion.matches) return
  if (videoSupported) {
    if (!guideVideo.getAttribute('src')) guideVideo.src = guideVideo.dataset.src
    guideVideo.play().catch(() => {})
  } else if (guidePortrait.getAttribute('src') !== guidePortrait.dataset.motion) {
    guidePortrait.src = guidePortrait.dataset.motion
  }
}

guideVideo.addEventListener('playing', () => {
  if (current === 0 && !reducedMotion.matches) guideVideo.dataset.playing = ''
})
guideVideo.addEventListener('error', () => { delete guideVideo.dataset.playing })

coachToggle.addEventListener('click', () => {
  manualCoach = coach.hidden
  if (!manualCoach) markGuidance('dismissed')
  refreshCoach()
})
document.querySelector('#coach-done').addEventListener('click', () => {
  manualCoach = false
  markGuidance('dismissed')
  refreshCoach()
  coachToggle.focus({ preventScroll: true })
})

function pointOnArc(angle, radius, centerX, centerY) {
  const radians = angle * Math.PI / 180
  return [centerX + radius * Math.cos(radians), centerY + radius * Math.sin(radians)]
}

function applyDisplayFont(element) {
  element.style.fontFamily = displayFontFor(element.textContent)
}

document.querySelectorAll(
  '.guide-disc :is(h1, h2, p), .number-slot span:not([id]), #cast-submit span, #review-input span, ' +
  '.action-pill, .share-skin, .share-page-action span:not(.share-icon), #story-title, #guide-tab, ' +
  '#cast-tour-skip, #cast-tour-next, .story-meaning strong'
).forEach(applyDisplayFont)

function drawArc(element, text, radius, from, to, size, centerY, { button = false, font = displayFontFor(text) } = {}) {
  const letters = [...text]
  element.style.setProperty('--arc-font', font)
  const points = letters.map((_, index) => {
    const angle = letters.length < 2 ? (from + to) / 2 : from + index * (to - from) / (letters.length - 1)
    const [x, y] = pointOnArc(angle, radius, 195, centerY)
    return { x, y, angle }
  })
  let left = 0
  let top = 0
  if (button) {
    const xs = points.map(point => point.x)
    const ys = points.map(point => point.y)
    left = Math.min(...xs) - 14
    top = (Math.min(...ys) + Math.max(...ys)) / 2
    element.classList.add('arc-target')
    element.style.setProperty('--button-x', left)
    element.style.setProperty('--button-y', top)
    element.style.setProperty('--button-w', Math.max(...xs) - left + 14)
    element.style.setProperty('--button-h', Math.max(...ys) - Math.min(...ys) + 28)
  }
  element.replaceChildren(...letters.map((letter, index) => {
    const { x, y, angle } = points[index]
    const glyph = makeElement('span', letter, 'arc-glyph')
    glyph.style.setProperty('--arc-x', x - left)
    glyph.style.setProperty('--arc-y', y - top)
    glyph.style.setProperty('--arc-size', size)
    glyph.style.setProperty('--arc-rotation', angle + (to > from ? 90 : -90) + 'deg')
    glyph.setAttribute('aria-hidden', 'true')
    return glyph
  }))
}

const categoryAngles = { 事业: [-141, -130], 感情: [-118, -107], 求财: [-95, -84] }
for (const button of categories) {
  drawArc(button, button.dataset.cat, 156, ...categoryAngles[button.dataset.cat], 17, 227, { button: true })
}
drawArc(document.querySelector('#cast-instruction'), '三组数字填好后，点开始', 116, -147, -33, 19, 618)
for (const [id, label, from, to] of [
  ['clear', '清空重来', 155, 116], ['random', '随机一组', 64, 25],
  ['recast', '再算一卦', 155, 116]
]) drawArc(document.getElementById(id), label, 120, from, to, 19, 618, { button: true })

function visibleQuestion(text) {
  const letters = [...text]
  return letters.length <= 14 ? text : letters.slice(0, 13).join('') + '…'
}

function updateQuestionArc() {
  const fullQuestion = question.value.trim() || question.placeholder
  const text = visibleQuestion(fullQuestion)
  const font = questionFontFor(fullQuestion)
  question.style.fontFamily = font
  const spread = Math.min(125, Math.max(56, (text.length - 1) * 13))
  drawArc(questionArc, text, 118, -90 - spread / 2, -90 + spread / 2, 18, 228, { font })
  refreshCategory()
}

function draftQuestion() {
  return question.value.trim() || question.defaultValue
}

function categoryFor(text) {
  const normalized = text.normalize('NFKC')
  let category = '不分类'
  let bestHits = 0
  let bestFirst = Infinity
  for (const [name, keywords] of Object.entries(categoryKeywords)) {
    let hits = 0
    let first = Infinity
    for (const keyword of keywords) {
      let match = normalized.indexOf(keyword)
      if (match !== -1) first = Math.min(first, match)
      while (match !== -1) {
        hits++
        match = normalized.indexOf(keyword, match + keyword.length)
      }
    }
    if (hits > bestHits || (hits === bestHits && first < bestFirst)) {
      category = name
      bestHits = hits
      bestFirst = first
    }
  }
  return category
}

function refreshCategory() {
  const category = categoryOverride ?? categoryFor(draftQuestion())
  for (const button of categories) button.setAttribute('aria-pressed', String(button.dataset.cat === category))
}

for (const button of categories) button.addEventListener('click', () => {
  categoryOverride = button.getAttribute('aria-pressed') === 'true' ? '不分类' : button.dataset.cat
  refreshCategory()
})

function numericValue(text) {
  return [...text.normalize('NFKC')].map(char => {
    if (/^[0-9]$/.test(char)) return char
    if (char === '〇') return '0'
    const index = digits.indexOf(char)
    return index >= 0 ? String(index) : ''
  }).join('').slice(0, 3)
}
const chineseDigits = value => [...value].map(char => digits[Number(char)] ?? char).join('')
const chineseCount = n => n < 10 ? digits[n] : (n < 20 ? '' : digits[Math.floor(n / 10)]) + '十' + (n % 10 ? digits[n % 10] : '')
const ordinal = n => '第' + chineseCount(n) + '卦'
const randomNumber = () => String(Math.floor(Math.random() * 1000)).padStart(3, '0')

for (const input of numberInputs) {
  input.addEventListener('focus', () => input.select())
  input.addEventListener('input', () => {
    const caret = numericValue(input.value.slice(0, input.selectionStart ?? 0)).length
    input.value = chineseDigits(numericValue(input.value))
    input.setSelectionRange(caret, caret)
  })
}
question.addEventListener('input', updateQuestionArc)
form.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing || !event.target.matches('input')) return
  event.preventDefault()
  event.target.blur()
})
random.addEventListener('click', () => {
  for (const input of numberInputs) input.value = chineseDigits(randomNumber())
})
function clearDraft() {
  question.value = ''
  for (const input of numberInputs) input.value = ''
  categoryOverride = null
  updateQuestionArc()
}
form.addEventListener('reset', event => {
  event.preventDefault()
  clearDraft()
})

function positionCastTour() {
  const step = castTourSteps[castTourStep]
  if (!step) return
  const { left, top, width, height } = step.target.getBoundingClientRect()
  const padding = step.target === submit ? 5 : 7
  const center = left + width / 2
  const arrowWidth = Math.min(Math.max(160, [...step.text].length * 16 + 16), innerWidth - 20)
  const arrowX = Math.min(innerWidth - 10 - arrowWidth / 2, Math.max(10 + arrowWidth / 2, center))
  const positions = {
    left: left - padding,
    top: top - padding,
    width: width + padding * 2,
    height: height + padding * 2,
    'arrow-x': arrowX,
    'arrow-width': arrowWidth,
    'tip-offset': center - arrowX,
    'arrow-top': Math.max(8, top - padding - 65)
  }
  for (const [name, value] of Object.entries(positions)) castTour.style.setProperty('--tour-' + name, value + 'px')
}

function showCastTour(step) {
  castTourStep = step
  castTourEditing = false
  castTourReturning = false
  castTourNext.hidden = true
  const { target, text } = castTourSteps[step]
  castTour.toggleAttribute('data-round', target === submit)
  castTourText.textContent = text
  applyDisplayFont(castTourText)
  castTourSpotlight.setAttribute('aria-label', text)
  positionCastTour()
  if (!castTour.open) castTour.showModal()
  castTourArrow.focus({ preventScroll: true })
  positionCastTour()
  requestAnimationFrame(() => { if (castTour.open) positionCastTour() })
  refreshCoach()
}

function completeCastTour() {
  castTourStep = -1
  castTourEditing = false
  castTourReturning = false
  castTourNext.hidden = true
  castTourSeen = true
  if (castTour.open) castTour.close()
  try { localStorage.setItem(castTourKey, 'yes') } catch {}
  markGuidance('dismissed')
  refreshCoach()
}

function syncCastTour() {
  const onForm = current === 1 && caster.dataset.face === 'front'
  if (castTourReturning) {
    if (onForm) showCastTour(castTourStep)
    else castTourNext.hidden = current !== 1
    return
  }
  if (!onForm) {
    castTourStep = -1
    castTourEditing = false
    castTourNext.hidden = true
    if (castTour.open) castTour.close()
  } else if (!castTourSeen && castTourStep === -1) {
    showCastTour(0)
  }
}

function activateCastTourStep() {
  if (!castTour.open) return
  const { target } = castTourSteps[castTourStep]
  if (target === submit) {
    castTour.close()
    castTourStep++
    castTourReturning = true
    form.requestSubmit(submit)
    return
  }
  if (target === clear || target === random) {
    target.click()
    advanceCastTour()
    return
  }
  castTour.close()
  castTourEditing = true
  castTourNext.hidden = false
  target.focus({ preventScroll: true })
}

function advanceCastTour() {
  if (castTourReturning) {
    if (hasVisibleOmen()) setCastFace('front', true)
    else showCastTour(castTourStep)
    return
  }
  if (!castTour.open && !castTourEditing) return
  if (castTourStep === castTourSteps.length - 1) {
    completeCastTour()
    return
  }
  castTourEditing = false
  castTourNext.hidden = true
  const next = ++castTourStep
  requestAnimationFrame(() => {
    if (castTourStep === next && current === 1 && caster.dataset.face === 'front' && !saving) showCastTour(next)
  })
}

castTourArrow.addEventListener('click', activateCastTourStep)
castTourSpotlight.addEventListener('click', activateCastTourStep)
castTourNext.addEventListener('pointerdown', event => event.preventDefault())
castTourNext.addEventListener('click', advanceCastTour)
castTour.addEventListener('click', event => {
  if (event.target.id === 'cast-tour-skip') completeCastTour()
  else if (event.target === castTour) advanceCastTour()
})
castTour.addEventListener('cancel', event => {
  event.preventDefault()
  completeCastTour()
})
document.querySelector('#replay-cast-tour').addEventListener('click', () => {
  if (caster.classList.contains('turning')) return
  manualCoach = false
  if (hasVisibleOmen()) setCastFace('front', false)
  go(1)
  showCastTour(0)
})
form.addEventListener('focusout', event => {
  if (castTourEditing && castTourSteps[castTourStep]?.target === event.target) advanceCastTour()
})
form.addEventListener('input', event => {
  const input = event.target
  if (castTourEditing && castTourSteps[castTourStep]?.target === input &&
      numberInputs.includes(input) && input.value.length === 3 && document.activeElement === input) input.blur()
})
window.addEventListener('resize', () => { if (castTour.open) positionCastTour() })
window.visualViewport?.addEventListener('resize', () => { if (castTour.open) positionCastTour() })

function showNotice(text) {
  clearTimeout(toastTimer)
  noticeMessage.textContent = text
  notice.hidden = false
  toastTimer = setTimeout(() => { notice.hidden = true }, 4200)
}
function hideNotice() {
  clearTimeout(toastTimer)
  notice.hidden = true
}

function showRestriction(title, message, record) {
  previousResult = record
  restrictionResult.hidden = !record
  hideNotice()
  document.querySelector('#restriction-title').textContent = title
  document.querySelector('#restriction-message').textContent = message
  if (!restriction.open) restriction.showModal()
}

restrictionResult.addEventListener('click', () => {
  if (!previousResult) return
  restriction.close()
  setOmen(previousResult, false)
  history.replaceState(null, '', hashFor(1))
  omen.focus({ preventScroll: true })
})

function readState() {
  if (storageUnavailable) return state
  try {
    const saved = JSON.parse(appStorage().getItem(storageKey))
    if (saved && typeof saved === 'object') {
      state = {
        records: Array.isArray(saved.records) ? saved.records : [],
        cooldowns: saved.cooldowns ?? {},
        ...(saved.quota && { quota: saved.quota })
      }
    }
  } catch { storageUnavailable = true }
  return state
}
function writeState(next) {
  state = next
  try {
    appStorage().setItem(storageKey, JSON.stringify(next))
    return true
  } catch {
    storageUnavailable = true
    return false
  }
}
function withStateLock(operation) {
  return navigator.locks?.request(storageKey, operation) ?? Promise.resolve().then(operation)
}
function datedQuota(quota, today = localDay()) {
  return quota?.day === today ? quota : { day: today, count: 0, shared: false }
}
function updateShare() {
  const showReadingLinks = hasVisibleOmen() && !caster.classList.contains('turning')
  shareEntry.hidden = !showReadingLinks
  share.hidden = !sharingRecord
  if (enforceDailyLimit) {
    const quota = datedQuota(readState().quota)
    shareLimit.hidden = !sharingRecord || quota.count !== 1 || quota.shared
  }
}
function hasVisibleOmen() {
  return Boolean(currentReading) && caster.dataset.face === 'result'
}
function records() {
  return [...readState().records, ...samples].slice(0, 30)
}
function recordQuestion(record) {
  if (typeof record.q === 'string') return record.q.trim()
  return typeof record.question === 'string' ? record.question.trim() : ''
}

function sameQuestion(key, previous) {
  const partial = Math.min(key.length, previous.length) >= 5 && (key.includes(previous) || previous.includes(key))
  return key === previous || partial
}

function matchingQuestion(key, today, cooldowns) {
  const entries = [...samples.map(sample => [normalizeQuestion(sample.q), sample.date]), ...Object.entries(cooldowns)]
  return entries.reduce((left, [previous, date]) =>
    sameQuestion(key, previous) ? Math.max(left, daysLeft(date, today)) : left, 0)
}

function renderStory() {
  try { lastStory = Number(appStorage().getItem(storyKey) ?? lastStory) } catch {}
  const { index, title, source, quote, text, meaning } = selectStory(lastStory)
  lastStory = index
  try { appStorage().setItem(storyKey, String(index)) } catch {}
  storyName.textContent = title
  applyDisplayFont(storyName)
  storySource.textContent = source
  storyQuote.textContent = quote
  storyText.textContent = text
  storyMeaning.textContent = meaning
}

function movingName(reading) {
  const kind = reading.lines[reading.moving - 1] === '1' ? '九' : '六'
  if (reading.moving === 1) return '初' + kind
  if (reading.moving === 6) return '上' + kind
  return kind + digits[reading.moving]
}

function shortVerdict(verdict) {
  if (verdict.startsWith('趋吉')) return '吉'
  if (verdict.startsWith('偏凶')) return '偏凶'
  if (verdict.startsWith('有风险')) return '慎'
  return '平'
}

function fillOmen(record) {
  const reading = cast(record.numbers)
  const { verdict } = interpretation(reading, record.category)
  document.querySelector('#initial-order').textContent = '本卦 ' + ordinal(reading.initial.number)
  document.querySelector('#initial-name').textContent = reading.initial.name
  document.querySelector('#moving-name').textContent = movingName(reading)
  document.querySelector('#changed-order').textContent = '变卦 ' + ordinal(reading.changed.number)
  document.querySelector('#changed-name').textContent = reading.changed.name
  document.querySelector('#verdict').textContent = shortVerdict(verdict)
  omen.querySelectorAll('#initial-order, #initial-name, #moving-name, #changed-order, #changed-name, #verdict')
    .forEach(applyDisplayFont)
  const categoryLabel = document.querySelector('#omen-category')
  categoryLabel.textContent = record.category === '不分类' ? '' : (record.category || '')
  applyDisplayFont(categoryLabel)
  categoryLabel.hidden = !categoryLabel.textContent
  omenArt.querySelectorAll('.omen-character').forEach(node => node.remove())
  const { emblem, person } = shareScenes[record.category] ?? shareScenes.不分类
  const personArt = decoration(person[0], [13, 515, 46, 64])
  personArt.classList.add('character-entrance')
  const artworks = [personArt]
  if (emblem?.[0] && emblem[0] !== 'mountain') artworks.unshift(decoration(emblem[0], [332, 210, 42, 42]))
  for (const artwork of artworks) {
    artwork.classList.add('omen-character')
    omenArt.append(artwork)
  }
  const fullQuestion = recordQuestion(record) || '未填写问题'
  const asked = visibleQuestion(fullQuestion)
  const spread = Math.min(125, Math.max(50, (asked.length - 1) * 13))
  drawArc(document.querySelector('#omen-question'), asked, 118, -90 - spread / 2, -90 + spread / 2, 18, 228, {
    font: questionFontFor(fullQuestion)
  })
  for (const [i, key, from, to] of [[0, 'upper', -146, -121], [1, 'lower', -102, -78], [2, 'moving', -58, -34]]) {
    drawArc(document.querySelector('#omen-' + key), chineseDigits(record.numbers[i]), 116, from, to, 21, 618)
  }
  omen.setAttribute('aria-label', [fullQuestion, reading.initial.name, movingName(reading), reading.changed.name,
    '数字 ' + record.numbers.join('、'), '吉凶总断 ' + shortVerdict(verdict)].join('，'))
}

function hexagramColumn(label, hexagram, lines) {
  const column = makeElement('div', '', 'gua-column')
  const title = makeElement('p', label + ' ' + hexagram.name, 'gua-title')
  const order = makeElement('p', ordinal(hexagram.number), 'reading-ordinal')
  const figure = makeElement('div', '', 'gua-figure')
  figure.setAttribute('role', 'img')
  figure.setAttribute('aria-label', label + '六爻自下而上：' + lines.map(value => value === '1' ? '阳' : '阴').join('、'))
  for (const value of [...lines].reverse()) {
    const segment = makeElement('span', '', 'yao')
    segment.append(makeElement('i'))
    if (value === '0') segment.append(makeElement('i'))
    figure.append(segment)
  }
  column.append(title, order, figure)
  return column
}

function renderShare(record) {
  sharingRecord = record
  const reading = cast(record.numbers)
  const { line, verdict, sections } = interpretation(reading, record.category)
  const diagrams = makeElement('div', '', 'gua-diagrams')
  diagrams.append(
    hexagramColumn('本卦', reading.initial, reading.lines),
    hexagramColumn('变卦', reading.changed, reading.changedLines)
  )
  const asked = recordQuestion(record)
  const shareQuestion = makeElement('p', asked ? '问：「' + asked + '」' : '未填写问题', 'reading-question')
  shareQuestion.style.fontFamily = questionFontFor(shareQuestion.textContent)
  const showQuestion = Boolean(asked || record.id)
  const source = makeElement('a', '《周易》经文出处')
  source.href = 'https://github.com/shengyustudio/i-ching-hexagrams'
  source.target = '_blank'
  source.rel = 'noopener noreferrer'
  const credit = makeElement('p', '', 'reading-paragraph reading-credit')
  credit.append(source)
  shareBody.replaceChildren(
    ...(showQuestion ? [shareQuestion] : []),
    diagrams,
    makeElement('h2', '原文'),
    makeElement('p', reading.initial.name + '卦辞：' + reading.initial.judgment, 'reading-paragraph'),
    makeElement('p', movingName(reading) + '：' + line.replace(/^[^：:]+[：:]/u, ''), 'reading-paragraph'),
    makeElement('p', reading.changed.name + '卦辞：' + reading.changed.judgment, 'reading-paragraph'),
    makeElement('h2', '白话解读'),
    ...sections.flatMap(([title, text]) => [
      makeElement('h3', title),
      makeElement('p', text, 'reading-paragraph reading-interpretation')
    ]),
    makeElement('h2', '吉凶总断'),
    makeElement('p', shortVerdict(verdict) + '。' + verdict, 'reading-paragraph'),
    credit
  )
  shareBody.querySelectorAll('.gua-title, .reading-ordinal, h2, h3, .reading-paragraph').forEach(applyDisplayFont)
  shareBody.scrollTop = 0
  cards[3].classList.toggle('share-with-reference', record.category !== '不分类')
  const { emblem, person: [name, y, width, height] } = shareScenes[record.category] ?? shareScenes.不分类
  cards[3].style.setProperty('--reading-start', showQuestion && emblem ? emblem[2] + emblem[4] + 4 : 131)
  const emblemArt = emblem ? decoration(emblem[0], emblem.slice(1)) : null
  const personArt = decoration(name, [(390 - width) / 2, y, width, height])
  personArt.classList.add('character-entrance')
  shareArt.replaceChildren(...(emblemArt ? [emblemArt, personArt] : [personArt]))
  updateShare()
  prepareShareDownload(reading.initial.name, emblemArt, personArt, record.category)
}

function prepareShareDownload(name, emblem, person, category) {
  const previousUrl = share.getAttribute('href')
  if (previousUrl) setTimeout(() => URL.revokeObjectURL(previousUrl), 60_000)
  share.removeAttribute('href')
  shareFile = null
  share.setAttribute('aria-disabled', 'true')
  share.setAttribute('aria-busy', 'true')
  const request = import('./share-image.js?v=6.3.14-expanded')
    .then(({ createShareImage }) => {
      if (shareImageRequest === request) return createShareImage(shareBody, emblem, person, category)
    })
  shareImageRequest = request
  request.then(blob => {
    if (shareImageRequest !== request) return
    share.download = '算卦-' + name + '.png'
    shareFile = new File([blob], share.download, { type: 'image/png' })
    share.href = URL.createObjectURL(blob)
    share.removeAttribute('aria-disabled')
    share.removeAttribute('aria-busy')
  }, () => {
    if (shareImageRequest !== request) return
    share.removeAttribute('aria-busy')
    if (current === 3) showNotice('分享图生成失败，请返回卦象后再打开分享页。')
  })
}

share.addEventListener('click', async event => {
  if (!shareFile || sendingShare) {
    event.preventDefault()
    if (share.hasAttribute('aria-busy')) showNotice('正在生成图片，请稍等。')
    return
  }
  const payload = { files: [shareFile] }
  const today = enforceDailyLimit && !shareLimit.hidden ? localDay() : null
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (navigator.share && navigator.canShare?.(payload)) {
    event.preventDefault()
    sendingShare = true
    showNotice('点「存储图像」即可存入相册。')
    try {
      await navigator.share(payload)
    } catch (error) {
      if (error?.name === 'AbortError') hideNotice()
      else if (current === 3) showNotice('未能打开存储选项，请再试一次。')
      return
    } finally {
      sendingShare = false
    }
  } else if (appleMobile) {
    event.preventDefault()
    showNotice('当前浏览器不支持存储图像。')
    return
  }
  if (!today) return
  withStateLock(() => {
    const latest = readState()
    const quota = datedQuota(latest.quota)
    if (quota.day !== today || quota.count !== 1 || quota.shared) return
    if (!writeState({ ...latest, quota: { ...quota, shared: true } })) {
      if (current === 3) showNotice('本机无法记录解锁状态。')
      return
    }
    updateShare()
    if (current === 3) showNotice('已解锁今天的第 2 次起卦。')
  }).catch(() => {
    if (current === 3) showNotice('解锁未完成，请再点一次下载图片。')
  })
})

function finishCast(focus = false) {
  clearTimeout(castTimer)
  caster.classList.remove('turning')
  const result = hasVisibleOmen()
  form.hidden = result
  omen.hidden = !result
  form.inert = false
  omen.inert = false
  if (focus && current === 1) (result ? omen : submit).focus({ preventScroll: true })
  updateShare()
  syncCastTour()
}

function setCastFace(face, animate) {
  const changed = caster.dataset.face !== face
  clearTimeout(castTimer)
  caster.dataset.face = face
  deckFace.value = face === 'result' ? '起卦结果' : names[1]
  if (animate && changed && !reducedMotion.matches) {
    form.hidden = false
    omen.hidden = false
    form.inert = true
    omen.inert = true
    caster.classList.add('turning')
    const duration = parseFloat(getComputedStyle(caster).getPropertyValue('--flip-time'))
    castTimer = setTimeout(() => finishCast(true), duration + 32)
    updateShare()
  } else finishCast(animate)
}

function setOmen(record, animate) {
  currentReading = record
  question.value = recordQuestion(record)
  numberInputs.forEach((input, index) => { input.value = chineseDigits(record.numbers[index]) })
  categoryOverride = record.categoryManual === false ? null : (record.category || '不分类')
  updateQuestionArc()
  fillOmen(record)
  setCastFace('result', animate)
}

function resetOmen() {
  currentReading = null
  clearDraft()
  setCastFace('front', true)
  history.replaceState(null, '', '#yellow')
}

function toggleCastFace() {
  if (!currentReading || caster.classList.contains('turning')) return
  document.activeElement?.blur()
  setCastFace(hasVisibleOmen() ? 'front' : 'result', true)
  history.replaceState(null, '', hashFor(1))
}

document.querySelector('#recast').addEventListener('click', resetOmen)
document.querySelector('#review-input').addEventListener('click', toggleCastFace)
caster.querySelector('.plate-flip').addEventListener('click', event => {
  if (!event.target.closest('button, input, label')) toggleCastFace()
})

form.addEventListener('submit', async event => {
  event.preventDefault()
  if (saving || caster.classList.contains('turning')) return
  const q = draftQuestion()
  const categoryManual = categoryOverride !== null
  const category = categoryOverride ?? categoryFor(q)
  const key = normalizeQuestion(q)
  const entered = numberInputs.map(input => numericValue(input.value))
  if (currentReading && q === recordQuestion(currentReading) && category === currentReading.category &&
      entered.every((value, index) => value === currentReading.numbers[index])) {
    toggleCastFace()
    return
  }
  const values = entered.map(value => value || randomNumber())
  document.activeElement?.blur()
  saving = true
  submit.disabled = true
  try {
    await withStateLock(() => {
      const latest = readState()
      const today = localDay()
      const left = !testing && key ? matchingQuestion(key, today, latest.cooldowns) : 0
      if (left) {
        const record = records().find(item => daysLeft(item.date, today) > 0 && sameQuestion(key, normalizeQuestion(recordQuestion(item))))
        showRestriction('同一件事 90 天内只能算一次', '还剩 ' + left + ' 天可以重算。', record)
        return
      }
      const quota = enforceDailyLimit ? datedQuota(latest.quota, today) : null
      if (quota && quota.count >= (quota.shared ? 2 : 1)) {
        updateShare()
        const record = latest.records.find(item => item.date === today)
        if (quota.shared) showRestriction('今天的两次已用完', '明天可以再起卦。', record)
        else showRestriction('今天的免费次数已用完', '打开上次结果，再到分享页解锁第 2 次。', record)
        return
      }
      const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
      const record = { id, q, category, categoryManual, numbers: values, date: today }
      const cooldowns = Object.fromEntries(Object.entries(latest.cooldowns).filter(([, date]) => daysLeft(date, today) > 0))
      if (key && !testing) cooldowns[key] = today
      const saved = writeState({
        ...latest,
        records: [record, ...latest.records].slice(0, 30),
        cooldowns,
        ...(quota && { quota: { ...quota, count: quota.count + 1 } })
      })
      if (saved) hideNotice()
      else showNotice('此浏览器暂无法保存，记录仅在当前页面保留。')
      setOmen(record, current === 1)
      if (current === 1) history.replaceState(null, '', '#result/' + record.id + '/yellow')
    })
  } catch {
    showNotice('起卦暂未完成，请重试。')
  } finally {
    saving = false
    submit.disabled = false
    if (castTourReturning && !hasVisibleOmen() && !restriction.open) syncCastTour()
  }
})

restriction.addEventListener('close', () => { if (castTourReturning && !hasVisibleOmen()) syncCastTour() })

function sharedReadingHash(record, page) {
  const key = [...shareCategories].find(([, name]) => name === record.category)?.[0] ?? 'general'
  return '#' + page + '/shared/' + key + '/' + record.numbers.join('-')
}

function clearCardDrag(card) {
  card.style.removeProperty('--drag')
}

function switchCard(index, direction = 0) {
  const last = current
  current = index
  if (index === 2 && last !== index) renderStory()
  const moving = direction && index !== last && !reducedMotion.matches
  clearTimeout(pageTimer)
  cards.forEach((card, i) => {
    card.hidden = i !== index
    card.inert = i !== index
    card.classList.remove('enter', 'dragging')
    clearCardDrag(card)
  })
  if (moving) {
    const incoming = cards[index]
    incoming.style.setProperty('--arrive', direction * 12 + 'px')
    incoming.classList.add('enter')
    const duration = parseFloat(getComputedStyle(incoming).getPropertyValue('--swap-time'))
    pageTimer = setTimeout(() => {
      incoming.classList.remove('enter')
      if (castTour.open) positionCastTour()
    }, duration + 32)
  }
  for (const [i, dot] of dots.entries()) {
    if (i === index) dot.setAttribute('aria-current', 'true')
    else dot.removeAttribute('aria-current')
  }
  deckPosition.value = index === 3 ? '卦辞详解' : '第 ' + (index + 1) + ' 页，共 3 页'
  deckFace.value = index === 1 && hasVisibleOmen() ? '起卦结果' : names[index]
  deckFace.hidden = index === 3
  deckNavigation.hidden = index === 3
  guideTab.hidden = index === 0
  updateGuideVideo()
  themeColor.content = index === 3 ? '#a92832' : '#aa2833'
  document.documentElement.classList.remove('opening-share')
  syncCastTour()
  refreshCoach()
  if (index === 3 && last !== index) {
    shareBody.scrollTop = 0
    loadSharePlateMask()
  }
  if (index === 1 || index === 3) updateShare()
}
stage.addEventListener('animationend', event => {
  if (event.animationName === 'settle' && event.target.matches('.plate-motion')) {
    event.target.closest('.card')?.classList.remove('enter')
    if (castTour.open) positionCastTour()
  }
  if (event.animationName === 'plate-turn' && caster.classList.contains('turning')) finishCast(true)
})
reducedMotion.addEventListener('change', () => {
  finishCast()
  switchCard(current)
})

function hashFor(index) {
  if (index === 3) return sharingRecord.id ? '#share/' + sharingRecord.id : sharedReadingHash(sharingRecord, 'share')
  if (index === 1 && currentReading) {
    const result = currentReading.id ? '#result/' + currentReading.id + '/yellow' : sharedReadingHash(currentReading, 'result')
    return result + (hasVisibleOmen() ? '' : '/front')
  }
  return '#' + paths[index]
}

function go(index, direction = 0) {
  if (index === current || caster.classList.contains('turning')) return
  document.activeElement?.matches('input') && document.activeElement.blur()
  hideNotice()
  switchCard(index, direction)
  history.replaceState(null, '', hashFor(index))
}

function openShare(direction = -1, record = currentReading) {
  if (!record || caster.classList.contains('turning')) return
  renderShare(record)
  go(3, direction)
}

function closeShare() {
  go(1, -1)
  omen.focus({ preventScroll: true })
}

async function loadSharePlateMask() {
  if (sharePlateMask || sharePlateMaskLoading) return
  sharePlateMaskLoading = true
  try {
    const { loadArtwork } = await import('./share-image.js?v=6.3.14-expanded')
    const image = await loadArtwork(cards[3], '--plate')
    const mask = document.createElement('canvas')
    mask.width = Math.ceil(image.naturalWidth / 6)
    mask.height = Math.ceil(image.naturalHeight / 6)
    const ctx = mask.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(image, 0, 0, mask.width, mask.height)
    sharePlateMask = ctx.getImageData(0, 0, mask.width, mask.height)
  } catch {
    // The share card has a geometric fallback while the mask is unavailable.
  } finally {
    sharePlateMaskLoading = false
  }
}

deck.addEventListener('click', event => {
  if (current !== 3 || event.target.closest('a, button, article, figure')) return
  const bounds = sharePlate.getBoundingClientRect()
  const x = (event.clientX - bounds.left) / bounds.width
  const y = (event.clientY - bounds.top) / bounds.height
  if (Math.abs(x - .5) < .12 || y < .065 || y > .945) return
  if (!sharePlateMask) {
    if (x < .065 || x > .935) closeShare()
    return
  }
  const scale = parseFloat(getComputedStyle(sharePlate).backgroundSize) / 100
  const { width, height, data } = sharePlateMask
  const col = Math.floor((.5 + (x - .5) / scale) * width)
  const row = Math.floor(y * height)
  if (col < 0 || col >= width || data[(row * width + col) * 4 + 3] < 24) closeShare()
})

function changeSlide(direction, index) {
  if (current === 3) return
  if (index !== undefined) return go(index, direction)
  if (current === 1 && hasVisibleOmen() && direction < 0) return openShare(direction)
  return go((current + direction + 3) % 3, direction)
}

shareEntry.addEventListener('click', () => openShare())
document.querySelector('#share-home').addEventListener('click', () => go(0, -1))
deckNavigation.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  if (button.dataset.shift) changeSlide(Number(button.dataset.shift))
  else {
    const index = Number(button.dataset.slide)
    if (index !== current) changeSlide(Math.sign(index - current), index)
  }
})
function route() {
  const [page, id, categoryKey, packedNumbers, sharedFace] = location.hash.slice(1).split('/')
  if (page === 'result' || page === 'share') {
    const shared = id === 'shared' && shareCategories.has(categoryKey) && /^\d{1,3}-\d{1,3}-\d{1,3}$/.test(packedNumbers ?? '')
    const record = shared
      ? { category: shareCategories.get(categoryKey), numbers: packedNumbers.split('-') }
      : records().find(entry => entry.id === id)
    if (record) {
      setOmen(record, false)
      if (page === 'result' && (shared ? sharedFace : packedNumbers) === 'front') setCastFace('front', false)
      if (page === 'share') renderShare(record)
      switchCard(page === 'share' ? 3 : 1)
    } else {
      switchCard(1)
      showNotice('这条历史已超出保留范围，或保存在另一台设备。')
    }
    return
  }
  switchCard(Math.max(0, paths.indexOf(page)))
}
window.addEventListener('hashchange', route)
function refreshToday() {
  if (enforceDailyLimit && (current === 1 || current === 3)) updateShare()
}
window.addEventListener('storage', e => { if (e.key === storageKey) refreshToday() })
window.addEventListener('pageshow', refreshToday)
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshToday() })
setInterval(refreshToday, 60_000)

const scrollAreas = '#reading-scroll'
const gestureThreshold = 8
const cardThreshold = 33
const flickThreshold = 18
const flickSpeed = .7
let drag
let lastDrag = -Infinity
let wheelAt = -Infinity

function startDrag(kind, point, target, time) {
  if (caster.classList.contains('turning')) return
  const scrollBox = target.closest(scrollAreas)
  drag = {
    kind, id: point.identifier ?? point.pointerId,
    x: point.clientX, y: point.clientY,
    input: target.closest('#cast-form input'),
    scrollBox, scrollTop: scrollBox?.scrollTop ?? 0,
    moved: false, axis: null, offset: 0,
    lastOffset: 0, lastMove: time, speed: 0
  }
}
function moveDrag(point, time) {
  const dx = point.clientX - drag.x
  const dy = point.clientY - drag.y
  if (!drag.axis) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < gestureThreshold) return
    drag.moved = true
    drag.axis = Math.abs(dy) > Math.abs(dx) ? 'vertical' : 'horizontal'
    const field = document.activeElement
    if (field?.matches('#cast-form input')) {
      field.setSelectionRange(field.value.length, field.value.length)
      field.blur()
    }
    window.getSelection()?.removeAllRanges()
    if (point.type === 'pointermove') deck.setPointerCapture(drag.id)
  }
  if (drag.axis !== 'vertical') return
  drag.offset = dy
  if (drag.scrollBox) {
    const desired = drag.scrollTop - dy
    const max = Math.max(0, drag.scrollBox.scrollHeight - drag.scrollBox.clientHeight)
    const clamped = Math.max(0, Math.min(desired, max))
    drag.scrollBox.scrollTop = clamped
    drag.offset = clamped - desired
  }
  if (current === 3) return
  if (drag.offset !== drag.lastOffset) {
    drag.speed = (drag.offset - drag.lastOffset) / Math.max(time - drag.lastMove, 1)
    drag.lastMove = time
    drag.lastOffset = drag.offset
  }
  const card = cards[current]
  card.classList.remove('enter')
  card.classList.add('dragging')
  card.style.setProperty('--drag', Math.sign(drag.offset) * Math.min(Math.abs(drag.offset) * .8, 160) + 'px')
}
function finishDrag(cancelled, releaseTime) {
  const { moved, axis, offset, speed, lastMove } = drag
  drag = undefined
  if (moved || cancelled) lastDrag = performance.now()
  if (current === 3) return
  const flick = Math.abs(offset) >= flickThreshold && Math.sign(offset) * speed >= flickSpeed && releaseTime - lastMove < 90
  if (!cancelled && axis === 'vertical' && (Math.abs(offset) >= cardThreshold || flick)) {
    if (guidance.swiped !== true) markGuidance('swiped')
    manualCoach = false
    changeSlide(offset < 0 ? 1 : -1)
    return
  }
  cards[current].classList.remove('dragging')
  clearCardDrag(cards[current])
}

function changedTouch(event) {
  if (drag?.kind !== 'touch') return undefined
  return Array.from(event.changedTouches).find(touch => touch.identifier === drag.id)
}
deck.addEventListener('touchstart', event => {
  if (event.touches.length !== 1) {
    if (drag?.kind === 'touch') finishDrag(true, event.timeStamp)
    return
  }
  startDrag('touch', event.changedTouches[0], event.target, event.timeStamp)
}, { passive: true })
deck.addEventListener('touchmove', event => {
  const touch = changedTouch(event)
  if (!touch) return
  moveDrag(touch, event.timeStamp)
  if (drag.moved && event.cancelable) event.preventDefault()
}, { passive: false })
deck.addEventListener('touchend', event => {
  const touch = changedTouch(event)
  if (!touch) return
  moveDrag(touch, event.timeStamp)
  if (drag.moved && event.cancelable) event.preventDefault()
  finishDrag(false, event.timeStamp)
}, { passive: false })
deck.addEventListener('touchcancel', event => {
  if (changedTouch(event)) finishDrag(true, event.timeStamp)
})
deck.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' || !event.isPrimary || event.button !== 0) return
  startDrag('pointer', event, event.target, event.timeStamp)
  if (drag?.input) event.preventDefault()
})
window.addEventListener('pointermove', event => {
  if (drag?.kind !== 'pointer' || drag.id !== event.pointerId) return
  moveDrag(event, event.timeStamp)
  if (drag.moved && event.cancelable) event.preventDefault()
})
window.addEventListener('pointerup', event => {
  if (drag?.kind !== 'pointer' || drag.id !== event.pointerId) return
  moveDrag(event, event.timeStamp)
  const input = !drag.moved && drag.input === event.target ? drag.input : null
  finishDrag(false, event.timeStamp)
  if (input) {
    input.focus({ preventScroll: true })
    if (input.matches('.number')) input.select()
  }
})
window.addEventListener('pointercancel', event => {
  if (drag?.kind === 'pointer' && drag.id === event.pointerId) finishDrag(true, event.timeStamp)
})
for (const type of ['dragstart', 'drop']) {
  deck.addEventListener(type, event => event.preventDefault())
}
deck.addEventListener('selectstart', event => {
  if (drag || !event.target.matches?.('#cast-form input')) event.preventDefault()
})
deck.addEventListener('click', event => {
  if (performance.now() - lastDrag > 320) return
  event.preventDefault()
  event.stopPropagation()
}, true)

function canScroll(area, direction) {
  return area && (direction > 0
    ? area.scrollTop + area.clientHeight < area.scrollHeight - 1
    : area.scrollTop > 0)
}
deck.addEventListener('wheel', event => {
  if (current === 3) {
    if (!event.target.closest('#reading-scroll')) event.preventDefault()
    return
  }
  if (Math.abs(event.deltaY) < Math.max(9, Math.abs(event.deltaX))) return
  const now = performance.now()
  const continuing = now - wheelAt < 290
  wheelAt = now
  const direction = event.deltaY > 0 ? 1 : -1
  if (canScroll(event.target.closest(scrollAreas), direction)) return
  event.preventDefault()
  if (!continuing) changeSlide(direction)
}, { passive: false })
deck.addEventListener('keydown', event => {
  if (event.key === 'Escape' && current === 3) return closeShare()
  if (event.target.matches('input')) return
  const direction = {ArrowUp: -1, ArrowDown: 1, PageUp: -1, PageDown: 1}[event.key]
  if (!direction || canScroll(event.target.closest(scrollAreas), direction)) return
  event.preventDefault()
  changeSlide(direction)
})

const dust = document.querySelector('#dust')
for (let i = 0; i < 8; i++) {
  const dot = makeElement('i')
  const duration = 19 + ((i * 5) % 9) * 1.4
  dot.style.cssText = [
    '--x:' + (i % 2 === 0 ? 2 + ((i * 7) % 11) : 87 + ((i * 7) % 11)) + '%',
    '--rise:' + (3 + ((i * 13) % 36)) + '%',
    '--size:' + (1.5 + ((i * 2) % 7) * .26) + 'px',
    '--time:' + duration + 's',
    '--delay:' + (-duration * ((i * 7) % 24) / 24) + 's'
  ].join(';')
  dust.append(dot)
}
updateQuestionArc()
route()
syncSwim()
