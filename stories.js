import { zhouyi } from './zhouyi.js'

const stories = [
  { hexagram: 1, line: 1, name: "乾", label: "潜龙勿用",
    text: "乾卦用龙的处境串起不同阶段。第一爻的龙潜而未出，到了九二，龙出现在田野，九五则飞上天空。初九的劝告放在这条线索里读，意思是本事已经有了，眼下还不到施展的时候。",
    meaning: "条件还没成熟时，先把本事练扎实，等机会明确再出手。" },
  { hexagram: 2, line: 1, name: "坤", label: "履霜坚冰",
    text: "坤卦初六写脚踩到霜，便知道坚冰也快来了。薄霜是寒冷正在累积的第一个征兆。《象传》用阴气渐凝解释这一步，把最早能觉察的征兆与后来形成的坚冰连在了一起。",
    meaning: "看到小征兆就查它在往哪儿发展，别等难题变大才处理。" },
  { hexagram: 12, line: 6, name: "否", label: "否极泰来",
    text: "《周易》把泰卦和否卦并排。泰卦讲上下互通，否卦讲彼此隔绝。否卦最后一爻却说闭塞的局面已经倾覆，先前的不顺转为欢喜。后人用否极泰来概括这层从闭塞走向通达的意思。",
    meaning: "局面再僵也会变，先找哪一处还能重新说上话、做成事。" },
  { hexagram: 15, line: 3, name: "谦", label: "劳谦君子",
    text: "《系辞上传》专门解释谦卦九三。它说一个人出过力却不夸耀，有功劳也不以恩人自居，这才是厚道。爻辞说的好结果，落在做成事之后仍肯把功劳和敬意分给同行者的分寸上。",
    meaning: "事情做成之后，把同伴的贡献说清，才更容易走好下一程。" },
  { hexagram: 25, line: 3, name: "无妄", label: "无妄之灾",
    text: "无妄卦六三记下一桩丢牛的事。有人把牛拴起来，经过的行人得了牛，附近居民却承受了灾祸。爻辞用得利者与受害者错位的情形，写清了无妄之灾何以落到本来无关的人身上。",
    meaning: "分清谁得了好处、谁承担后果，再凭证据判断谁该负责。" },
  { hexagram: 50, line: 1, name: "鼎", label: "革故鼎新",
    text: "鼎卦初六说把鼎倒过来，有利于清除其中积滞的东西。《杂卦传》又把革与鼎并提，前者去旧，后者取新。鼎原是烹煮的器具，先倒掉积存的残渣，才有清洁的容器可以重新开火。",
    meaning: "若要换一种做法，先处理旧流程留下的问题，再上新办法。" },
  { hexagram: 48, line: 0, name: "井", label: "改邑不改井",
    text: "井卦一开头就写村邑能改，水井仍在原处，往来的人照样取水。紧接着卦辞又写井绳还没够到水、汲水器破损的麻烦。两处放在一起，提醒人一口好井也要靠妥善维护才能一直供水。",
    meaning: "环境变了也要认清哪些基础仍有用，把它们维护到能用。" },
  { hexagram: 64, line: 0, name: "未济", label: "小狐渡河",
    text: "未济卦用一只渡水的小狐狸收住六十四卦。从卦辞看，它已经快渡过去了，尾巴却在收尾时沾了水。《象传》接着说它没能把这一程续到最后。故事只给了离岸一步的画面，把差一点讲得很清楚。",
    meaning: "越接近完成，越要核对最后一项，把结果稳稳交到手里。" }
]

export function selectStory(previous) {
  const exclude = Number.isInteger(previous) && previous >= 0 && previous < stories.length
  let index = Math.floor(Math.random() * (stories.length - Number(exclude)))
  if (exclude && index >= previous) index++
  const { hexagram, line, name, label, text, meaning } = stories[index]
  const { judgment, lines_text: lines } = zhouyi[hexagram - 1]
  const [lineName, quote] = line ? lines[line - 1].split('：', 2) : ['', judgment]
  return {
    index, title: name + '卦 · ' + label,
    source: '《周易·' + name + '卦》' + (line ? lineName + '爻辞' : '卦辞'),
    quote, text, meaning
  }
}
