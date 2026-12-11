import qrcode from './vendor/qrcode.mjs'

const boardWidth = 1170
const previewScale = 3
const center = boardWidth / 2
const textWidth = 648
const ink = '#503314'
const backdrop = '#a92832'
const displayFont = '"Q11 Signboard", "Ma Shan Zheng", KaiTi, cursive'
const questionFont = '"Zhi Mang Xing", KaiTi, cursive'
const shareCode = qrcode(0, 'L')
shareCode.addData('https://xlwgua.com')
shareCode.make()
const qrModules = shareCode.getModuleCount()
const qrWidth = (qrModules + 8) * 6
const diagramTop = 95
const diagramHeight = 165

const posterScenes = {
  事业: { emblem: [75, 68, 53], person: [663, 73, 120], crop: [16, 2, 200, 346] },
  求财: { emblem: [73, 59, 53], person: [644, 120, 97], crop: [7, 1, 366, 327] },
  感情: { emblem: [83, 53, 52], person: [656, 87, 126], crop: [34, 2, 193, 256] },
  不分类: { emblem: [78, 53, 51], person: [656, 87, 126], crop: [7, 1, 295, 383] }
}

async function loadImage(source) {
  const image = new Image()
  image.src = source
  await image.decode()
  return image
}

export async function loadArtwork(element, property) {
  const cssImage = getComputedStyle(element).getPropertyValue(property).trim()
  const source = /^url\(["']?(.*?)["']?\)$/.exec(cssImage)?.[1]
  if (!source) throw new Error('Missing share artwork')
  return loadImage(source)
}

function drawSprite(context, image, [x, y, width, height], shift = 0) {
  context.drawImage(image, x * previewScale, y * previewScale + shift,
    width * previewScale, height * previewScale)
}

function drawFish(context, fish, shift) {
  context.save()
  context.translate((25 + 51) * previewScale, 545 * previewScale + shift)
  context.scale(-1, 1)
  drawSprite(context, fish, [0, 0, 51, 42])
  context.restore()
  drawSprite(context, fish, [268, 782, 64, 40], shift)
}

function drawPerson(context, person, [y, width, height], crop, shift) {
  const [cropX, cropY, cropWidth, cropHeight] = crop
  context.drawImage(person, cropX, cropY, cropWidth, cropHeight,
    center - width * previewScale / 2, y * previewScale + shift,
    width * previewScale, height * previewScale)
}

function wrapText(context, text) {
  const lines = []
  let row = ''
  for (const character of text) {
    if (row && context.measureText(row + character).width > textWidth &&
        !'，。、；：？！）》」』〕】'.includes(character)) {
      lines.push(row)
      row = ''
    }
    row += character
  }
  if (row) lines.push(row)
  return lines
}

function layOutReading(context, blocks) {
  let y = 399
  const layout = []
  for (const block of blocks) {
    if (block.diagrams) {
      y += 34
      layout.push({ y, diagrams: block.diagrams })
      y += diagramTop + diagramHeight + 33
      continue
    }
    const heading = block.tag === 'H2'
    const subheading = block.tag === 'H3'
    const fontSize = heading ? 53 : subheading ? 42 : 36
    const font = fontSize + 'px ' + (block.question ? questionFont : displayFont)
    context.font = font
    if (heading || subheading) y += heading ? 29 : 21
    if (block.paragraph) y += block.interpretation ? 10 : 18
    for (const text of wrapText(context, block.text)) {
      layout.push({ y, font, text, color: heading || subheading ? '#321707' : ink })
      y += fontSize * (block.paragraph ? 1.1 : 1.42)
    }
    if (block.question) y += 9
  }
  return { layout, bottom: y }
}

function drawBoard(context, board, extraHeight) {
  context.save()
  context.shadowColor = '#40051366'
  context.shadowOffsetX = 3
  context.shadowOffsetY = 16
  context.shadowBlur = 20
  if (extraHeight) {
    const stretchAt = 1050
    const extended = document.createElement('canvas')
    extended.width = boardWidth
    extended.height = board.height + extraHeight
    const layer = extended.getContext('2d')
    layer.drawImage(board, 0, 0, boardWidth, stretchAt, 0, 0, boardWidth, stretchAt)
    layer.drawImage(board, 0, stretchAt, boardWidth, 1, 0, stretchAt, boardWidth, extraHeight)
    const rest = board.height - stretchAt
    layer.drawImage(board, 0, stretchAt, boardWidth, rest, 0, stretchAt + extraHeight, boardWidth, rest)
    context.drawImage(extended, 0, 0)
    extended.width = extended.height = 0
  } else {
    context.drawImage(board, 0, 0)
  }
  context.restore()
}

function drawQr(context, top) {
  const moduleSize = Math.floor(qrWidth / (qrModules + 8))
  const margin = (qrWidth - qrModules * moduleSize) / 2
  const left = Math.round(center - qrWidth / 2)
  const gridLeft = Math.round((left + margin) / previewScale) * previewScale
  const gridTop = Math.round((top + margin) / previewScale) * previewScale
  context.fillStyle = '#ffffff'
  context.fillRect(left, top, qrWidth, qrWidth)
  context.fillStyle = '#1a160f'
  for (let row = 0; row < qrModules; row++) {
    for (let column = 0; column < qrModules; column++) {
      if (shareCode.isDark(row, column)) context.fillRect(gridLeft + column * moduleSize,
        gridTop + row * moduleSize, moduleSize, moduleSize)
    }
  }
}

function drawDiagrams(context, { y, diagrams }) {
  const width = 240
  const gap = 51
  const lineHeight = 13.2
  const lineSpacing = (diagramHeight - lineHeight) / 5
  for (const [index, { title, order, lines }] of diagrams.entries()) {
    const x = center + (index - 0.5) * (width + gap)
    const left = x - width / 2
    context.fillStyle = ink
    context.font = '36px ' + displayFont
    context.fillText(title, x, y, width)
    context.font = '39px ' + displayFont
    context.fillText(order, x, y + 40, width)
    context.fillStyle = '#78541b'
    for (const [line, solid] of lines.entries()) {
      const top = y + diagramTop + line * lineSpacing
      if (solid) context.fillRect(left, top, width, lineHeight)
      else {
        const half = (width - 27) / 2
        context.fillRect(left, top, half, lineHeight)
        context.fillRect(x + 13.5, top, half, lineHeight)
      }
    }
  }
}

function readingBlocks(article) {
  // Use the displayed reading as the source so the downloaded text matches the page.
  return [...article.children].map(node => {
    if (node.classList.contains('gua-diagrams')) {
      return { diagrams: [...node.children].map(column => ({
        title: column.querySelector('.gua-title').textContent,
        order: column.querySelector('.reading-ordinal').textContent,
        lines: [...column.querySelectorAll('.yao')].map(line => line.children.length === 1)
      })) }
    }
    return {
      tag: node.tagName,
      text: node.textContent,
      question: node.classList.contains('reading-question'),
      paragraph: node.classList.contains('reading-paragraph'),
      interpretation: node.classList.contains('reading-interpretation')
    }
  })
}

export async function createShareImage(article, emblem, person, category) {
  const blocks = readingBlocks(article)
  const text = article.textContent
  const [board, artwork, character, cloud, fish] = await Promise.all([
    loadImage('./assets/v6/share-board.webp'),
    emblem ? loadArtwork(emblem, '--sprite') : null,
    loadArtwork(person, '--sprite'),
    loadImage('./assets/v6/cloud.webp'),
    loadImage('./assets/v6/share-koi.webp'),
    document.fonts.load('36px "Q11 Signboard"', text),
    document.fonts.load('36px "Ma Shan Zheng"', text),
    document.fonts.load('36px "Zhi Mang Xing"', blocks.find(block => block.question)?.text ?? '')
  ])
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  const { layout, bottom } = layOutReading(context, blocks)
  const scene = posterScenes[category] ?? posterScenes.不分类
  const targetQrTop = (scene.person[0] - 10) * previewScale - qrWidth
  const qrTop = Math.ceil(Math.max(targetQrTop, bottom + 24) / previewScale) * previewScale
  const extraHeight = qrTop - targetQrTop
  canvas.width = boardWidth
  canvas.height = Math.ceil((board.height + extraHeight) / previewScale) * previewScale
  context.fillStyle = backdrop
  context.fillRect(0, 0, canvas.width, canvas.height)
  drawSprite(context, cloud, [14, 47, 107, 91])
  drawSprite(context, cloud, [308, 188, 70, 48])
  drawBoard(context, board, extraHeight)
  drawSprite(context, cloud, [24, 321, 82, 56])
  drawSprite(context, cloud, [300, 562, 76, 52], extraHeight)
  drawFish(context, fish, extraHeight)
  if (artwork) {
    const [y, width, height] = scene.emblem
    drawSprite(context, artwork, [(390 - width) / 2, y, width, height])
  }
  context.textAlign = 'center'
  context.textBaseline = 'top'
  for (const row of layout) {
    if (row.diagrams) {
      drawDiagrams(context, row)
      continue
    }
    context.fillStyle = row.color
    context.font = row.font
    context.fillText(row.text, center, row.y)
  }
  drawQr(context, qrTop)
  drawPerson(context, character, scene.person, scene.crop, extraHeight)
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      canvas.width = canvas.height = 0
      if (blob) resolve(blob)
      else reject(new Error('Share image could not be generated'))
    }, 'image/png')
  })
}
