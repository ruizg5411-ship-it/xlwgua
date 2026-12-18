const overlay = document.querySelector('#fate-overlay')
const content = document.querySelector('#fate-content')
const title = document.querySelector('#fate-title')
const tabs = [...document.querySelectorAll('[data-fate-tab]')]
const storageKey = 'suan-gua.h5.fate-profile.v1'
const timeOptions = [
  ['早子时', '00:00–00:59'], ['丑时', '01:00–02:59'], ['寅时', '03:00–04:59'],
  ['卯时', '05:00–06:59'], ['辰时', '07:00–08:59'], ['巳时', '09:00–10:59'],
  ['午时', '11:00–12:59'], ['未时', '13:00–14:59'], ['申时', '15:00–16:59'],
  ['酉时', '17:00–18:59'], ['戌时', '19:00–20:59'], ['亥时', '21:00–22:59'],
  ['晚子时', '23:00–23:59']
]
const branchPosition = {
  巳: [1, 1], 午: [2, 1], 未: [3, 1], 申: [4, 1],
  辰: [1, 2], 酉: [4, 2], 卯: [1, 3], 戌: [4, 3],
  寅: [1, 4], 丑: [2, 4], 子: [3, 4], 亥: [4, 4]
}
const starNotes = {
  紫微: '重格局与担当，适合定方向、做主心骨。', 天机: '脑子快、善变化，适合策划与应变。',
  太阳: '外放明亮，重名声与行动力。', 武曲: '务实果断，重执行与财务秩序。',
  天同: '温和重感受，适合协调与服务。', 廉贞: '边界感强，重规则与专业深度。',
  天府: '稳重能守，适合积累与管理资源。', 太阴: '细腻敏感，重积累与内在安全感。',
  贪狼: '欲望与才艺并存，适合开拓与社交。', 巨门: '重表达与辨析，适合研究、咨询与传播。',
  天相: '重体面与协调，适合辅佐与制度。', 天梁: '重原则与照护，适合顾问与解难。',
  七杀: '行动果决，适合攻坚与开创。', 破军: '破旧立新，适合转型与突破。'
}
let mode = 'ziwei'
let profile = null
let ziweiChart = null
let ziweiHoroscope = null
let selectedPeriod = 'natal'
let selectedPalaceIndex = 0
let fateThree = null
const scriptPromises = new Map()

try { profile = JSON.parse(localStorage.getItem(storageKey)) } catch {}

function loadScript(src) {
  if (!scriptPromises.has(src)) {
    scriptPromises.set(src, new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = src
      script.onload = resolve
      script.onerror = reject
      document.head.append(script)
    }))
  }
  return scriptPromises.get(src)
}

async function loadLibraries() {
  await Promise.all([
    loadScript('./vendor/iztro.min.js?v=2.6.5'),
    loadScript('./vendor/lunar.js?v=1.7.9')
  ])
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]))
}

function setMode(next) {
  mode = next
  overlay.classList.toggle('bazi-mode', mode === 'bazi')
  title.textContent = mode === 'ziwei' ? '紫微斗数' : '八字命盘'
  tabs.forEach(tab => tab.setAttribute('aria-selected', String(tab.dataset.fateTab === mode)))
  fateThree?.setMode(mode)
  if (profile && ziweiChart) renderResult()
  else renderForm()
}

function openFate(nextMode) {
  overlay.hidden = false
  document.body.style.overflow = 'hidden'
  setMode(nextMode)
  overlay.scrollTop = 0
  initFateThree()
}

function closeFate() {
  overlay.hidden = true
  document.body.style.overflow = ''
  fateThree?.stop()
}

document.querySelectorAll('[data-open-fate]').forEach(button => {
  button.addEventListener('click', () => openFate(button.dataset.openFate))
})
document.querySelector('#fate-close').addEventListener('click', closeFate)
tabs.forEach(tab => tab.addEventListener('click', () => setMode(tab.dataset.fateTab)))

function renderForm() {
  const saved = profile || { name: '', gender: '女', date: '', timeIndex: 0 }
  content.innerHTML = `
    <section class="fate-card">
      <div class="fate-guide">
        <div class="fate-guide-people"><img src="./assets/v6/laojun.webp" alt=""><img src="./assets/v6/jiang.webp" alt=""></div>
        <div>
          <strong>一份出生资料，两种命盘</strong>
          <p>紫微看十二宫运势，八字看四柱五行。填一次，两边都能看。</p>
        </div>
      </div>
      <div class="fate-steps"><span>1<br>填出生资料</span><span>2<br>生成命盘</span><span>3<br>点宫位看解析</span></div>
      <form class="fate-form" id="fate-form">
        <label>姓名（可选）<input name="name" maxlength="12" value="${escapeHtml(saved.name)}" placeholder="例如：小明"></label>
        <div>
          <strong>性别</strong>
          <div class="fate-gender" style="margin-top:6px">
            <button type="button" data-gender="女" aria-pressed="${saved.gender === '女'}">女</button>
            <button type="button" data-gender="男" aria-pressed="${saved.gender === '男'}">男</button>
          </div>
        </div>
        <label>公历生日<input name="date" type="date" required value="${escapeHtml(saved.date)}"></label>
        <label>出生时辰
          <select name="timeIndex">
            ${timeOptions.map(([name, range], index) => `<option value="${index}" ${index === Number(saved.timeIndex) ? 'selected' : ''}>${name} ${range}</option>`).join('')}
          </select>
        </label>
        <button class="fate-primary" type="submit">生成命盘</button>
        <button class="fate-secondary" type="button" id="fate-example">用示例看看</button>
        <p class="fate-note">只在本机计算，不上传生日。结果为传统文化娱乐参考，不作为医疗、投资或人生重大决策依据。</p>
      </form>
    </section>`
  let gender = saved.gender
  content.querySelectorAll('[data-gender]').forEach(button => {
    button.addEventListener('click', () => {
      gender = button.dataset.gender
      content.querySelectorAll('[data-gender]').forEach(item => item.setAttribute('aria-pressed', String(item === button)))
    })
  })
  content.querySelector('#fate-example').addEventListener('click', async () => {
    await generate({ name: '示例人物', gender: '女', date: '1986-06-15', timeIndex: 0 })
  })
  content.querySelector('#fate-form').addEventListener('submit', async event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    await generate({
      name: String(form.get('name') || '').trim(),
      gender,
      date: String(form.get('date') || ''),
      timeIndex: Number(form.get('timeIndex'))
    })
  })
}

async function generate(nextProfile) {
  content.innerHTML = '<section class="fate-card"><strong>正在排盘…</strong><p class="fate-note">第一次打开需要加载排盘库。</p></section>'
  try {
    await loadLibraries()
    profile = nextProfile
    localStorage.setItem(storageKey, JSON.stringify(profile))
    const [year, month, day] = profile.date.split('-').map(Number)
    ziweiChart = window.iztro.astro.bySolar(`${year}-${month}-${day}`, profile.timeIndex, profile.gender, true, 'zh-CN')
    ziweiHoroscope = ziweiChart.horoscope(new Date())
    selectedPeriod = 'natal'
    selectedPalaceIndex = ziweiChart.palaces.findIndex(palace => palace.name === '命宫')
    renderResult()
  } catch (error) {
    console.error(error)
    content.innerHTML = '<section class="fate-card"><strong>排盘失败</strong><p>请检查生日和时辰后重试。</p><button class="fate-secondary" id="fate-retry">重新填写</button></section>'
    content.querySelector('#fate-retry').addEventListener('click', renderForm)
  }
}

function palaceScore(palace) {
  let score = 58
  const brightnessScore = { 庙: 9, 旺: 7, 得: 5, 利: 3, 平: 0, 不: -4, 陷: -7 }
  for (const star of palace.majorStars) {
    score += brightnessScore[star.brightness] || 0
    if (star.mutagen === '禄') score += 8
    if (star.mutagen === '权') score += 6
    if (star.mutagen === '科') score += 5
    if (star.mutagen === '忌') score -= 8
  }
  const good = ['左辅', '右弼', '文昌', '文曲', '天魁', '天钺', '禄存', '天马']
  const hard = ['擎羊', '陀罗', '火星', '铃星', '地空', '地劫']
  for (const star of palace.minorStars) {
    if (good.includes(star.name)) score += 3
    if (hard.includes(star.name)) score -= 3
  }
  return Math.max(28, Math.min(92, score))
}

function rating(score) {
  if (score >= 82) return '上吉'
  if (score >= 72) return '吉'
  if (score >= 62) return '次吉'
  if (score >= 52) return '吉中带凶'
  if (score >= 42) return '平'
  return '凶中带吉'
}

function periodData() {
  const now = new Date()
  const periods = [
    { key: 'natal', seal: '天', title: '先天命盘', subtitle: '一生底色与十二宫', palaceIndex: ziweiChart.palaces.findIndex(p => p.name === '命宫') },
    { key: 'decadal', seal: '运', title: '大运命盘', subtitle: `${ziweiHoroscope.decadal.heavenlyStem}${ziweiHoroscope.decadal.earthlyBranch}大限 · 当前十年`, palaceIndex: ziweiHoroscope.decadal.index },
    { key: 'yearly', seal: '年', title: '流年命盘', subtitle: `${now.getFullYear()}年 ${ziweiHoroscope.yearly.heavenlyStem}${ziweiHoroscope.yearly.earthlyBranch}流年`, palaceIndex: ziweiHoroscope.yearly.index },
    { key: 'monthly', seal: '月', title: '流月命盘', subtitle: `${ziweiHoroscope.monthly.heavenlyStem}${ziweiHoroscope.monthly.earthlyBranch}流月 · 本月重点`, palaceIndex: ziweiHoroscope.monthly.index },
    { key: 'daily', seal: '日', title: '流日命盘', subtitle: `${ziweiHoroscope.daily.heavenlyStem}${ziweiHoroscope.daily.earthlyBranch}流日 · 今日状态`, palaceIndex: ziweiHoroscope.daily.index },
    { key: 'hourly', seal: '时', title: '流时命盘', subtitle: `${ziweiHoroscope.hourly.heavenlyStem}${ziweiHoroscope.hourly.earthlyBranch}流时 · 当下时段`, palaceIndex: ziweiHoroscope.hourly.index }
  ]
  return periods.map(period => {
    const palace = ziweiChart.palaces[period.palaceIndex]
    const score = palaceScore(palace)
    const main = palace.majorStars.map(star => star.name).join('、') || '无主星'
    return { ...period, palace, score, note: `${main}坐守，${rating(score)}。点开看十二宫与三方四正。` }
  })
}

function renderResult() {
  if (mode === 'ziwei') renderZiwei()
  else renderBazi()
  overlay.scrollTop = 0
}

function summaryHtml() {
  const soulPalace = ziweiChart.palaces.find(palace => palace.name === '命宫')
  const bazi = getBazi()
  const hero = mode === 'ziwei'
    ? `<section class="fate-hero"><div class="fate-hero-text"><small>紫微斗数</small><strong>星盘看一生，运势看阶段</strong><p>先看先天底色，再看大运和今年重点。</p></div><div class="fate-people"><img src="./assets/v6/laojun.webp" alt=""><img src="./assets/v6/matchmaker.webp" alt=""></div></section>`
    : `<section class="fate-hero"><div class="fate-hero-text"><small>八字命盘</small><strong>四柱看格局，大运看时机</strong><p>红棕赭金配米白牌面，先看日主和月令。</p></div><div class="fate-people"><img src="./assets/v6/wealth-god.webp" alt=""><img src="./assets/v6/jiang.webp" alt=""></div></section>`
  return hero + `<section class="fate-summary">
    <article><small>命宫主星</small><strong>${escapeHtml(soulPalace.majorStars.map(s => s.name).join('、') || '无主星')}</strong><div>${escapeHtml(ziweiChart.fiveElementsClass)} · 命主${escapeHtml(ziweiChart.soul)}</div></article>
    <article><small>八字日主</small><strong>${escapeHtml(bazi.dayStem)}${escapeHtml(bazi.dayElement)}</strong><div>${escapeHtml(bazi.pillars.map(p => p.ganZhi).join(' '))}</div></article>
    <article><small>当前大限</small><strong>${escapeHtml(ziweiHoroscope.decadal.heavenlyStem + ziweiHoroscope.decadal.earthlyBranch)}</strong><div>虚岁 ${ziweiHoroscope.age.nominalAge} 岁</div></article>
    <article><small>今年流年</small><strong>${escapeHtml(ziweiHoroscope.yearly.heavenlyStem + ziweiHoroscope.yearly.earthlyBranch)}</strong><div>${escapeHtml(profile.name || '命盘主人')} · ${escapeHtml(profile.gender)}</div></article>
  </section>`
}

function renderZiwei() {
  const periods = periodData()
  if (selectedPeriod === 'natal' && !content.dataset.chartOpen) {
    content.innerHTML = summaryHtml() + `
      <section class="fate-periods">
        ${periods.map(period => `
          <button class="fate-period" data-period="${period.key}">
            <span class="seal">${period.seal}</span>
            <div><h3>${escapeHtml(profile.name ? profile.name + '的' : '')}${period.title}</h3><p>${escapeHtml(period.subtitle)}<br>${escapeHtml(period.note)}</p><div class="fate-meter"><i style="width:${period.score}%"></i></div></div>
            <span class="fate-rating">${rating(period.score)} ›</span>
          </button>`).join('')}
      </section>
      <div class="fate-actions"><button class="fate-secondary" id="fate-edit">修改出生资料</button><button class="fate-secondary" id="fate-clear">清除本机记录</button></div>`
    content.querySelectorAll('[data-period]').forEach(button => {
      button.addEventListener('click', () => {
        selectedPeriod = button.dataset.period
        const period = periods.find(item => item.key === selectedPeriod)
        selectedPalaceIndex = period.palaceIndex
        content.dataset.chartOpen = 'yes'
        renderZiweiChart(period)
      })
    })
    bindProfileActions()
    return
  }
  const period = periods.find(item => item.key === selectedPeriod) || periods[0]
  renderZiweiChart(period)
}

function renderZiweiChart(period) {
  const horoscopePeriod = selectedPeriod === 'natal' ? null : ziweiHoroscope[selectedPeriod]
  const palaceNames = horoscopePeriod?.palaceNames || ziweiChart.palaces.map(palace => palace.name)
  const related = new Set([
    selectedPalaceIndex,
    (selectedPalaceIndex + 6) % 12,
    (selectedPalaceIndex + 4) % 12,
    (selectedPalaceIndex + 8) % 12
  ])
  const selected = ziweiChart.palaces[selectedPalaceIndex]
  const selectedName = palaceNames[selectedPalaceIndex]
  content.innerHTML = `
    <button class="fate-secondary" id="ziwei-back">‹ 返回命盘列表</button>
    <section class="fate-card fate-detail">
      <h2>${escapeHtml(period.title)}</h2>
      <p>${escapeHtml(period.subtitle)} · ${rating(period.score)}</p>
      <div class="ziwei-chart">
        ${ziweiChart.palaces.map((palace, index) => {
          const [column, row] = branchPosition[palace.earthlyBranch]
          return `<button class="palace ${index === selectedPalaceIndex ? 'active' : related.has(index) ? 'related' : ''}" data-palace="${index}" style="grid-column:${column};grid-row:${row}">
            <span class="branch">${palace.heavenlyStem}${palace.earthlyBranch}</span>
            <h4>${escapeHtml(palaceNames[index])}${palace.isBodyPalace ? ' · 身宫' : ''}</h4>
            <div class="major">${palace.majorStars.map(star => escapeHtml(star.name + (star.mutagen ? '·' + star.mutagen : ''))).join('<br>') || '无主星'}</div>
            <div class="minor">${palace.minorStars.map(star => escapeHtml(star.name)).join(' ')}</div>
            <div class="minor">${palace.decadal.range[0]}–${palace.decadal.range[1]}岁</div>
          </button>`
        }).join('')}
        <div class="chart-center">
          <img src="./assets/v6/laojun.webp" alt="">
          <strong>${escapeHtml(profile.name || '命盘')}</strong>
          <span>${escapeHtml(ziweiChart.solarDate)} ${escapeHtml(ziweiChart.time)}</span>
          <span>${escapeHtml(ziweiChart.lunarDate)}</span>
          <span>${escapeHtml(ziweiChart.fiveElementsClass)} · 属${escapeHtml(ziweiChart.zodiac)}</span>
          <span>命主${escapeHtml(ziweiChart.soul)} · 身主${escapeHtml(ziweiChart.body)}</span>
        </div>
      </div>
      <h3>${escapeHtml(selectedName)}解析</h3>
      <p>${selected.majorStars.length ? selected.majorStars.map(star => `<strong>${escapeHtml(star.name)}</strong>：${escapeHtml(starNotes[star.name] || '重在结合三方四正综合看。')}`).join('<br>') : '此宫无主星，要借对宫星曜一起看，运势更容易受环境和他人影响。'}</p>
      <p>辅星：${escapeHtml(selected.minorStars.map(star => star.name).join('、') || '无')}。大限年龄：${selected.decadal.range[0]}–${selected.decadal.range[1]}岁。</p>
      <p class="fate-note">金色为当前选中宫，淡紫为三方四正相关宫。评级为本站简版规则，只作娱乐参考。</p>
    </section>`
  content.querySelector('#ziwei-back').addEventListener('click', () => {
    delete content.dataset.chartOpen
    selectedPeriod = 'natal'
    renderZiwei()
  })
  content.querySelectorAll('[data-palace]').forEach(button => {
    button.addEventListener('click', () => {
      selectedPalaceIndex = Number(button.dataset.palace)
      renderZiweiChart(period)
    })
  })
}

function getBazi() {
  const [year, month, day] = profile.date.split('-').map(Number)
  const hour = [0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23][profile.timeIndex]
  const solar = window.Solar.fromYmdHms(year, month, day, hour, 30, 0)
  const lunar = solar.getLunar()
  const eightChar = lunar.getEightChar()
  const elementOfStem = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' }
  const pillars = [
    { label: '年柱', ganZhi: eightChar.getYear(), god: eightChar.getYearShiShenGan(), hide: eightChar.getYearHideGan(), hideGods: eightChar.getYearShiShenZhi(), naYin: eightChar.getYearNaYin(), diShi: eightChar.getYearDiShi(), xunKong: eightChar.getYearXunKong() },
    { label: '月柱', ganZhi: eightChar.getMonth(), god: eightChar.getMonthShiShenGan(), hide: eightChar.getMonthHideGan(), hideGods: eightChar.getMonthShiShenZhi(), naYin: eightChar.getMonthNaYin(), diShi: eightChar.getMonthDiShi(), xunKong: eightChar.getMonthXunKong() },
    { label: '日柱', ganZhi: eightChar.getDay(), god: '日主', hide: eightChar.getDayHideGan(), hideGods: eightChar.getDayShiShenZhi(), naYin: eightChar.getDayNaYin(), diShi: eightChar.getDayDiShi(), xunKong: eightChar.getDayXunKong() },
    { label: '时柱', ganZhi: eightChar.getTime(), god: eightChar.getTimeShiShenGan(), hide: eightChar.getTimeHideGan(), hideGods: eightChar.getTimeShiShenZhi(), naYin: eightChar.getTimeNaYin(), diShi: eightChar.getTimeDiShi(), xunKong: eightChar.getTimeXunKong() }
  ]
  const yun = eightChar.getYun(profile.gender === '男' ? 1 : 0)
  return {
    solar, lunar, eightChar, pillars,
    dayStem: eightChar.getDay().charAt(0),
    dayElement: elementOfStem[eightChar.getDay().charAt(0)],
    daYun: yun.getDaYun().filter(item => item.getGanZhi()).slice(0, 8),
    startAge: yun.getStartYear()
  }
}

function shenSha(pillar, bazi) {
  const branch = pillar.ganZhi.charAt(1)
  const dayStem = bazi.dayStem
  const yearBranch = bazi.pillars[0].ganZhi.charAt(1)
  const dayBranch = bazi.pillars[2].ganZhi.charAt(1)
  const result = []
  const tianYi = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '卯巳', 癸: '卯巳', 辛: '寅午' }
  const wenChang = { 甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' }
  const luShen = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' }
  const group = branchValue => {
    if ('申子辰'.includes(branchValue)) return { yiMa: '寅', taoHua: '酉', huaGai: '辰', jiangXing: '子' }
    if ('寅午戌'.includes(branchValue)) return { yiMa: '申', taoHua: '卯', huaGai: '戌', jiangXing: '午' }
    if ('巳酉丑'.includes(branchValue)) return { yiMa: '亥', taoHua: '午', huaGai: '丑', jiangXing: '酉' }
    return { yiMa: '巳', taoHua: '子', huaGai: '未', jiangXing: '卯' }
  }
  if (tianYi[dayStem]?.includes(branch)) result.push('天乙贵人')
  if (wenChang[dayStem] === branch) result.push('文昌')
  if (luShen[dayStem] === branch) result.push('禄神')
  for (const base of [yearBranch, dayBranch]) {
    const values = group(base)
    if (values.yiMa === branch) result.push('驿马')
    if (values.taoHua === branch) result.push('桃花')
    if (values.huaGai === branch) result.push('华盖')
    if (values.jiangXing === branch) result.push('将星')
  }
  return [...new Set(result)]
}

function renderBazi() {
  const bazi = getBazi()
  const currentYear = new Date().getFullYear()
  content.innerHTML = summaryHtml() + `
    <section class="fate-card">
      <h2 style="margin-top:0">八字基础</h2>
      <p>${escapeHtml(profile.name || '命盘主人')} · ${escapeHtml(profile.gender)} · ${escapeHtml(profile.date)} ${escapeHtml(timeOptions[profile.timeIndex][0])}</p>
      <div class="bazi-pillars">
        ${bazi.pillars.map(pillar => `
          <article class="pillar">
            <h3>${pillar.label}</h3>
            <div class="god">${escapeHtml(pillar.god)}</div>
            <div class="stem">${escapeHtml(pillar.ganZhi.charAt(0))}</div>
            <div class="branch">${escapeHtml(pillar.ganZhi.charAt(1))}</div>
            <div class="meta">藏干 ${escapeHtml(pillar.hide.join(' '))}<br>${escapeHtml(pillar.hideGods.join(' '))}<br>${escapeHtml(pillar.naYin)}</div>
          </article>`).join('')}
      </div>
      <div class="fate-detail">
        <h3>日主简析</h3>
        <p><strong>${escapeHtml(bazi.dayStem)}${escapeHtml(bazi.dayElement)}日主</strong>，月柱为${escapeHtml(bazi.pillars[1].ganZhi)}，先看月令定格局，再结合大运流年看阶段变化。</p>
        <details open>
          <summary>基本信息</summary>
          <p>公历：${escapeHtml(profile.date)} ${escapeHtml(timeOptions[profile.timeIndex][0])}，属${escapeHtml(bazi.lunar.getYearShengXiao())}<br>
          农历：${escapeHtml(bazi.lunar.toString())}<br>
          节气：${escapeHtml(String(bazi.lunar.getPrevJieQi()))} · ${escapeHtml(String(bazi.lunar.getNextJieQi()))}<br>
          星座：${escapeHtml(bazi.solar.getXingZuo())}座</p>
        </details>
        <details>
          <summary>星运、空亡与神煞</summary>
          ${bazi.pillars.map(pillar => `<p><strong>${pillar.label} ${escapeHtml(pillar.ganZhi)}</strong>：星运${escapeHtml(pillar.diShi)}，空亡${escapeHtml(pillar.xunKong)}，神煞${escapeHtml(shenSha(pillar, bazi).join('、') || '无常用神煞')}</p>`).join('')}
        </details>
        <details open>
          <summary>大运</summary>
          <p>${bazi.daYun.map(item => {
            const active = currentYear >= item.getStartYear() && currentYear <= item.getEndYear()
            return `<span style="${active ? 'font-weight:700;color:#8a2445' : ''}">${item.getStartAge()}–${item.getEndAge()}岁 ${escapeHtml(item.getGanZhi())}</span>`
          }).join(' · ')}</p>
        </details>
      </div>
      <div class="fate-actions"><button class="fate-secondary" id="fate-edit">修改出生资料</button><button class="fate-secondary" id="fate-clear">清除本机记录</button></div>
    </section>`
  bindProfileActions()
}

function bindProfileActions() {
  content.querySelector('#fate-edit')?.addEventListener('click', renderForm)
  content.querySelector('#fate-clear')?.addEventListener('click', () => {
    localStorage.removeItem(storageKey)
    profile = null
    ziweiChart = null
    delete content.dataset.chartOpen
    renderForm()
  })
}


async function initFateThree() {
  try {
    await loadScript('./vendor/three.min.js?v=three-ambient')
    if (!window.THREE || fateThree) {
      fateThree?.setMode(mode)
      fateThree?.start()
      return
    }
    const container = document.querySelector('#fate-three')
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
    renderer.setSize(window.innerWidth, window.innerHeight)
    container.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, .1, 80)
    camera.position.set(0, 2.2, 11)
    camera.lookAt(0, 0, 0)
    scene.add(new THREE.AmbientLight(0xffe2b0, 1.5))
    const key = new THREE.DirectionalLight(0xfff0d0, 2.2)
    key.position.set(4, 6, 5)
    scene.add(key)
    const group = new THREE.Group()
    group.position.set(0, 2.65, -3.4)
    group.scale.setScalar(.94)
    group.rotation.x = .16
    scene.add(group)
    const gold = new THREE.MeshStandardMaterial({ color: 0xf0bd62, metalness: .78, roughness: .22, emissive: 0x6b3a08, emissiveIntensity: .55, transparent: true, opacity: .98 })
    const purple = new THREE.MeshStandardMaterial({ color: 0xb04a8a, metalness: .42, roughness: .3, emissive: 0x4a1038, emissiveIntensity: .7, transparent: true, opacity: .96 })
    const ochre = new THREE.MeshStandardMaterial({ color: 0xd08a2d, metalness: .55, roughness: .3, emissive: 0x5a2c08, emissiveIntensity: .6, transparent: true, opacity: .98 })
    const rings = []
    ;[1.95, 2.7, 3.45, 4.05].forEach((radius, index) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, .055 + index * .016, 12, 160), index % 2 ? purple : gold)
      group.add(ring)
      rings.push(ring)
    })

    const faceCanvas = document.createElement('canvas')
    faceCanvas.width = faceCanvas.height = 1024
    const ctx = faceCanvas.getContext('2d')
    ctx.translate(512, 512); ctx.scale(2, 2)
    ctx.fillStyle = '#5d1738'; ctx.beginPath(); ctx.arc(0, 0, 248, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#f0bd62'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 0, 238, 0, Math.PI * 2); ctx.stroke()
    ctx.strokeStyle = 'rgba(240,189,98,.75)'; ctx.lineWidth = 4
    ;[196, 154].forEach(radius => { ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke() })
    for (let i = 0; i < 24; i++) {
      const angle = i / 24 * Math.PI * 2
      ctx.beginPath(); ctx.moveTo(Math.cos(angle) * 158, Math.sin(angle) * 158); ctx.lineTo(Math.cos(angle) * 232, Math.sin(angle) * 232); ctx.stroke()
    }
    const trigrams = [
      ['乾', [1,1,1]], ['兑', [1,1,0]], ['离', [1,0,1]], ['震', [1,0,0]],
      ['巽', [0,1,1]], ['坎', [0,1,0]], ['艮', [0,0,1]], ['坤', [0,0,0]]
    ]
    trigrams.forEach(([label, lines], index) => {
      const angle = -Math.PI / 2 + index * Math.PI / 4
      ctx.save(); ctx.rotate(angle); ctx.translate(0, -176)
      ctx.fillStyle = '#f7e8c8'; ctx.font = '700 25px serif'; ctx.textAlign = 'center'; ctx.fillText(label, 0, -34)
      lines.forEach((solid, lineIndex) => {
        const y = -18 + lineIndex * 15
        ctx.fillStyle = '#f0bd62'
        if (solid) ctx.fillRect(-34, y, 68, 8)
        else { ctx.fillRect(-34, y, 28, 8); ctx.fillRect(6, y, 28, 8) }
      })
      ctx.restore()
    })
    ctx.fillStyle = '#fff4d6'; ctx.beginPath(); ctx.arc(0, 0, 92, Math.PI / 2, Math.PI * 1.5); ctx.fill()
    ctx.fillStyle = '#2d1030'; ctx.beginPath(); ctx.arc(0, 0, 92, -Math.PI / 2, Math.PI / 2); ctx.fill()
    ctx.fillStyle = '#fff4d6'; ctx.beginPath(); ctx.arc(0, -46, 46, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#2d1030'; ctx.beginPath(); ctx.arc(0, 46, 46, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#2d1030'; ctx.beginPath(); ctx.arc(0, -46, 15, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#fff4d6'; ctx.beginPath(); ctx.arc(0, 46, 15, 0, Math.PI * 2); ctx.fill()
    const faceTexture = new THREE.CanvasTexture(faceCanvas)
    faceTexture.colorSpace = THREE.SRGBColorSpace
    const discPivot = new THREE.Group()
    discPivot.rotation.x = 1.08
    discPivot.position.z = -.08
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.86, 1.98, .24, 128),
      [gold, new THREE.MeshStandardMaterial({ map: faceTexture, metalness: .28, roughness: .34, emissive: 0x2d0a20, emissiveIntensity: .42 }), gold]
    )
    disc.castShadow = true
    discPivot.add(disc)
    group.add(discPivot)
    const glowCanvas = document.createElement('canvas')
    glowCanvas.width = glowCanvas.height = 256
    const glowCtx = glowCanvas.getContext('2d')
    const gradient = glowCtx.createRadialGradient(128, 128, 8, 128, 128, 128)
    gradient.addColorStop(0, 'rgba(255,214,130,.85)'); gradient.addColorStop(.42, 'rgba(240,150,90,.32)'); gradient.addColorStop(1, 'rgba(240,150,90,0)')
    glowCtx.fillStyle = gradient; glowCtx.fillRect(0, 0, 256, 256)
    const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowCanvas), transparent: true, opacity: .38, depthWrite: false }))
    glowSprite.scale.set(8, 8, 1); glowSprite.position.set(0, 2.5, -3.7); scene.add(glowSprite)
    const coins = []
    for (let i = 0; i < 28; i++) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .06, 32), gold)
      const angle = i / 28 * Math.PI * 2
      coin.position.set(Math.cos(angle) * 3.72, Math.sin(angle) * 3.72, Math.sin(i * 1.7) * .24)
      coin.rotation.set(Math.PI / 2, 0, angle)
      const hole = new THREE.Mesh(new THREE.BoxGeometry(.13, .13, .075), new THREE.MeshBasicMaterial({ color: 0x3a1028 }))
      coin.add(hole)
      group.add(coin)
      coins.push(coin)
    }
    const starGeometry = new THREE.BufferGeometry()
    const positions = []
    for (let i = 0; i < 520; i++) positions.push((Math.random() - .5) * 16, (Math.random() - .5) * 12, -3 - Math.random() * 6)
    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xffe9b8, size: .04, transparent: true, opacity: .5 }))
    scene.add(stars)
    const dustGeometry = new THREE.BufferGeometry()
    const dustPositions = []
    for (let i = 0; i < 420; i++) dustPositions.push((Math.random() - .5) * 13, (Math.random() - .5) * 11, -1.5 - Math.random() * 4)
    dustGeometry.setAttribute('position', new THREE.Float32BufferAttribute(dustPositions, 3))
    const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: 0xffd67a, size: .075, transparent: true, opacity: .38, depthWrite: false }))
    scene.add(dust)
    const rayMaterial = new THREE.MeshBasicMaterial({ color: 0xffd67a, transparent: true, opacity: .025, depthWrite: false, side: THREE.DoubleSide })
    const rays = new THREE.Group(); rays.position.set(0, 2.5, -3.4); scene.add(rays)
    for (let i = 0; i < 12; i++) {
      const ray = new THREE.Mesh(new THREE.ConeGeometry(.32, 7.5, 3, 1, true), rayMaterial)
      const angle = i / 12 * Math.PI * 2
      ray.position.set(Math.cos(angle) * 3.4, Math.sin(angle) * 3.4, 0)
      ray.rotation.z = angle + Math.PI / 2
      rays.add(ray)
    }
    const spriteLoader = new THREE.TextureLoader()
    const floaters = []
    ;[
      ['./assets/v6/cloud.webp', -3.5, 3.7, -1.8, 2.5, 1.25],
      ['./assets/v6/cloud.webp', 3.6, 1.3, -2.1, 2.2, 1.1],
      ['./assets/v6/crane.webp', 3.25, 4.15, -1.5, 1.25, 1.25],
      ['./assets/v6/share-koi.webp', -3.35, .55, -1.6, 1.35, 1.0],
      ['./assets/v6/lantern.webp', -3.7, 2.25, -1.7, .82, 1.1],
      ['./assets/v6/lantern.webp', 3.85, 2.7, -1.7, .82, 1.1]
    ].forEach(([src, x, y, z, w, h], index) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteLoader.load(src), transparent: true, opacity: .38, depthWrite: false }))
      sprite.position.set(x, y, z); sprite.scale.set(w, h, 1); sprite.userData.baseY = y; sprite.userData.phase = index * 1.37
      scene.add(sprite); floaters.push(sprite)
    })
    const pulseLight = new THREE.PointLight(0xffc96b, 55, 18, 1.6)
    pulseLight.position.set(0, 2.6, 1.5); scene.add(pulseLight)
    let running = false
    let frame = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    function resize() {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    }
    window.addEventListener('resize', resize)
    function tick(time) {
      if (!running) return
      const t = time * .001
      group.rotation.z = t * .07
      disc.rotation.y = -t * .2
      glowSprite.material.opacity = .34 + Math.sin(t * 1.8) * .06
      rings.forEach((ring, index) => { ring.rotation.z = t * (.09 + index * .04) * (index % 2 ? -1 : 1) })
      coins.forEach((coin, index) => { coin.rotation.z += .02 + index * .0006; coin.position.z = Math.sin(t * 1.8 + index) * .24 })
      stars.rotation.z = t * .012
      dust.rotation.z = -t * .018
      dust.position.y = Math.sin(t * .55) * .18
      rays.rotation.z = t * .045
      rayMaterial.opacity = .02 + Math.sin(t * 1.6) * .01
      pulseLight.intensity = 24 + Math.sin(t * 2.1) * 6
      floaters.forEach(sprite => { sprite.position.y = sprite.userData.baseY + Math.sin(t * 1.25 + sprite.userData.phase) * .16 })
      renderer.render(scene, camera)
      if (!reduced) frame = requestAnimationFrame(tick)
    }
    fateThree = {
      start() { if (!running) { running = true; frame = requestAnimationFrame(tick) } },
      stop() { running = false; cancelAnimationFrame(frame) },
      setMode(nextMode) {
        purple.color.set(nextMode === 'ziwei' ? 0x8b3a6b : 0x8a3a24)
        rings[1].material = nextMode === 'ziwei' ? purple : ochre
        group.position.y = nextMode === 'ziwei' ? 2.65 : 2.5
      }
    }
    fateThree.setMode(mode)
    fateThree.start()
  } catch (error) {
    console.warn('three.js ambient layer unavailable', error)
  }
}

if (location.hash === '#ziwei') openFate('ziwei')
if (location.hash === '#bazi') openFate('bazi')
