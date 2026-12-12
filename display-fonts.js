// Code points from the cmap tables of assets/v6/signboard.woff2 and assets/ma-shan-zheng.woff2.
export const songFont = '"Songti SC", "Noto Serif CJK SC", SimSun, serif'
const signboardFont = '"Q11 Signboard", ' + songFont
const maShanFont = '"Ma Shan Zheng", ' + songFont

const sharedGlyphs = new Set([
  "!\"#$%&'()*+,-./0123456789:;<=>?ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_abcdefghijklmnopqr",
  "stuvwxyz{|}—、。《》「」一七丈三上下不与丑且丘业丛东两丧个中丰临为主乃久么之乐乘乙九也习乱乾了争事二于亏云互五井亡亢交亦亨享亮亲人亿仅仆仇今介从他仗",
  "以仪件伏伐休众会伤伴但位低住佑体何作你使依侯侵保信修候倾假偏做停像允元先光克免兑入全八公六共兴其具兹养内再写冥冯冰冲决冽净准凝几凭凶出击刀分切刑划刖列则刚初利别",
  "到制前剥剩劓力办功加动助努劳势勾勿包匕化北匪匹十升华协单南占卡卦卫印即历厉压厚原厥去又及友反发取受变口另只可台史右号吃合吉同后君吝否含听吾告周命和咎咨咬咸品哑商",
  "啕喜嗑嗟嘉嘴嘻器噬囊四回团园困围固国圆土在圭地坎坚坤坦垂型垮城塞填墉增士壮处备复夕外夙多夜够夤大天太夫失头夷奔女好如妄妇妣妹妻妾始威娣婚媾子孕字存孚孤学宁它守安",
  "完宗官定宜实宠审客宫害家容宾密寇富寒察寸对射小少尔尚就尸尾局居屋履屦屯山岁岐岔川巢工左巩巫差己已巷巽帅师帛帝带帮常幕干平年并幽庆床序庐应底庙庚度庭庶康建开异弃弄",
  "弊弋引弗弟张弧强归当录形彭彼往征律徐徒得御循德徽心必忧快怀怎思急怨总恋恒恤息恶恻悔悦情惊惑惕惟惠想愁愆感愠慎慢憧戋戎成我戒戕或战戚户所手才扎打托执扬扶找承把抓投",
  "折报抱拂担拇拔拖拘括拯拾持按挛振损换据掉排掣接推提握摆摊摧攀攒收攸改攻放故敌教敛敝散敦敬数整文斗斧斩断斯新方旅旋无既日旧旬时旺昃明易是昼显晋晦智暂曰曳更曷最月有",
  "朋望朝期木未本朱朵机杀杞束条来杨枕林果枯柔查标栋校株样根框桎桑桓桡桷梏棘楚樽次欲歌止正此步武歧死母每毒比气水永求汇汔汗汲沙沛没沫沱河沿泉法泣泥泰泽活流济浏浚海涂",
  "涉涕涟涣深清渊渎渐渗渝渡渥渫源滑滞满漏潜濡火灭灵灾点烂焚然照燕爵父爻牌牖牙牛牝牲牵牿狐狩独狱玄玉王现班理琐瓜瓮瓶甘生用田由甲申畅留畜畴疑疾登白百的皤盈益盍盘盛盥",
  "目盱直相眇眈看眚眼着睽矍矢知矩石码破硕硬确碍碑磋磐示礼祀祉祖祗神祥祭福离禽种积稳穴空突窒窥立章童笑笔第等筐筮箕算管簋簪类精系素索紧累约纳纷绂组终经结维绿缓缶罔罢",
  "置羊羝羞群羸羽翩翰翻翼老考耋而耕耗耳聊聚肉股肤肥肱育胆背胜能脚脱腊腓腹膏臀臣臧自至致舆舌舍艮良艰节芒苋苏苞若苦范茅茹荐荒药莫获莽萃落葛蒙蒺蓄蔑蕃薄薰藉藜藩虎虚虞",
  "虽蛊蛮血行衢衣表袂被裕裳褫西要覆见观规视览觌角解触言誉记讲讼设证试诚话该诫诱说请读调谋谓谦谨谷豕豚象豫豹贝贞负财败贪贯贰贲贵费资赍赏赤走起趁超趋足趾跃跛跟路跳跻",
  "踩蹇躅身躬车转轮载辅辐辞辨迁过近返还这进远违连迟迷退选逊逋透逐逖通速遁遂遄遇遐道遗避邑那邻郊都酌配酒醒里重野量金钱铉链销锁锋锐错锡长门闭问闯闲间闻阅阒阔队防阳阴",
  "阵阶阻陂附际陆限陨险陵隆隍随隼难雁集雉雨雷需震霜非靡面革韬音页顶顺须顿预颊颐频题颠风飘飞食饮饰馈首马驱验高鬯鬼鱼鲋鸟鸣鸿鹤鹿麻黄鼎鼓鼠鼻齐龙龟（），：；？",
].join(''))

const signboardGlyphs = new Set([
  "@`~·…‹›【】仍侧关册匾卼启嗃图夬姤寘导展式态恢意愬扫摇撝板枚柅模汉洟测片版状畏禴稊稍窞繘繻纆胏脢臲蔀藟虩衎袽详蹢輹输邅铜零鞶頄餗鼫！",
].join(''))

const maShanGlyphs = new Set([
  "世些仙任传余倒储叠叫名向堂孔拿指某段注皮短研禁竹简线绝绳编联蓝计议识贴部除韦",
].join(''))

function fontCovers(text, exclusiveGlyphs) {
  for (const character of text) {
    if (!/\s/u.test(character) && !sharedGlyphs.has(character) && !exclusiveGlyphs.has(character)) return false
  }
  return true
}

export function questionFontFor(text) {
  return fontCovers(text, signboardGlyphs) ? signboardFont : songFont
}

export function displayFontFor(text) {
  const preferred = questionFontFor(text)
  if (preferred === signboardFont) return preferred
  if ([...text].every(character => /\s/u.test(character) || maShanGlyphs.has(character))) return maShanFont
  return songFont
}
