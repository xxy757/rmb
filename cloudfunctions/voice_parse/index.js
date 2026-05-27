const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

// 分类关键词映射表
const CATEGORY_KEYWORDS = {
  'transport': ['打车', '滴滴', '高德', '地铁', '公交', '出租', '骑行', '加油', '停车', '过路费', '机票', '火车', '高铁'],
  'food': ['咖啡', '奶茶', '外卖', '午餐', '晚饭', '早餐', '火锅', '烧烤', '快餐', '零食', '水果', '饮料', '星巴克', '瑞幸', '麦当劳', '肯德基', '吃饭', '饭', '面', '餐'],
  'salary': ['工资', '薪水', '薪资', '月薪', '底薪'],
  'bonus': ['奖金', '提成', '年终奖', '绩效'],
  'gift': ['红包', '转账', '收款'],
  'housing': ['房租', '租金', '物业', '水费', '电费', '燃气', '宽带', '网费'],
  'entertainment': ['电影', '游戏', 'KTV', '旅游', '门票', '健身', '会员'],
  'clothing': ['衣服', '鞋子', '包', '化妆品', '护肤', '洗发水', '日用品'],
  'medical': ['看病', '药', '体检', '挂号', '医院', '诊所'],
  'communication': ['话费', '充值', '流量'],
  'pet': ['猫粮', '狗粮', '宠物', '猫砂'],
  'shopping': ['淘宝', '京东', '拼多多', '网购', '超市', '买菜'],
  'investment': ['投资', '理财', '利息', '股息', '基金'],
  'refund': ['退款', '退货', '报销'],
}

const CATEGORY_NAMES = {
  'transport': '交通',
  'food': '餐饮',
  'salary': '工资',
  'bonus': '奖金',
  'gift': '红包',
  'housing': '住房',
  'entertainment': '娱乐',
  'clothing': '服饰',
  'medical': '医疗',
  'communication': '通讯',
  'pet': '宠物',
  'shopping': '购物',
  'investment': '投资',
  'refund': '退款',
}

// 日期关键词映射
const DATE_KEYWORDS = {
  '今天': 0,
  '今日': 0,
  '昨天': -1,
  '昨日': -1,
  '前天': -2,
}

// 解析金额
function parseAmount(text) {
  // 匹配各种金额格式
  const patterns = [
    /(\d+\.?\d*)\s*[元块钱]/,
    /[花了费了支了]\s*(\d+\.?\d*)/,
    /(\d+\.?\d*)/,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      const amount = parseFloat(match[1])
      if (amount > 0 && isFinite(amount)) return amount
    }
  }
  return null
}

// 解析类型
function parseType(text) {
  const incomeKeywords = ['收入', '赚', '到账', '工资', '入账', '收到', '领了', '退了', '报销']
  const expenseKeywords = ['花', '付', '支出', '买了', '消费', '花费', '给了', '块', '元', '买', '充', '充值', '交', '刷']

  for (const kw of incomeKeywords) {
    if (text.includes(kw)) return 'income'
  }
  for (const kw of expenseKeywords) {
    if (text.includes(kw)) return 'expense'
  }
  return 'expense' // 默认为支出
}

// 解析分类
function parseCategory(text) {
  for (const [categoryId, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const kw of keywords) {
      if (text.includes(kw)) {
        return { categoryId, categoryName: CATEGORY_NAMES[categoryId] || keywords[0] }
      }
    }
  }
  return { categoryId: null, categoryName: '' }
}

// 解析日期
function parseDate(text) {
  for (const [keyword, offset] of Object.entries(DATE_KEYWORDS)) {
    if (text.includes(keyword)) {
      const d = new Date()
      d.setDate(d.getDate() + offset)
      return d.toISOString().split('T')[0]
    }
  }
  // 匹配具体日期 YYYY-MM-DD 或 MM-DD
  const fullDateMatch = text.match(/(\d{4})[年/\-.](\d{1,2})[月/\-.](\d{1,2})[日号]?/)
  if (fullDateMatch) {
    return `${fullDateMatch[1]}-${fullDateMatch[2].padStart(2, '0')}-${fullDateMatch[3].padStart(2, '0')}`
  }
  const shortDateMatch = text.match(/(\d{1,2})[月/\-.](\d{1,2})[日号]?/)
  if (shortDateMatch) {
    const year = new Date().getFullYear()
    return `${year}-${shortDateMatch[1].padStart(2, '0')}-${shortDateMatch[2].padStart(2, '0')}`
  }
  return new Date().toISOString().split('T')[0]
}

// 提取备注
function extractNote(text) {
  // 移除金额和日期部分，剩余作为备注
  let note = text
    .replace(/\d+\.?\d*\s*[元块钱]?/g, '')
    .replace(/今天|昨天|前天|今日|昨日/g, '')
    .replace(/\d{4}年|\d{1,2}月|\d{1,2}[日号]/g, '')
    .replace(/[花了买收入支出费了消费付交]/g, '')
    .trim()
  return note.substring(0, 100)
}

exports.main = async (event, context) => {
  const { text } = event

  if (!text || typeof text !== 'string' || !text.trim()) {
    return { code: 1001, message: 'text参数不能为空', data: null, timestamp: Date.now() }
  }

  try {
    const input = text.trim()
    const amount = parseAmount(input)
    const type = parseType(input)
    const { categoryId, categoryName } = parseCategory(input)
    const date = parseDate(input)
    const note = extractNote(input)

    // 计算置信度
    let confidence = 0
    if (amount !== null) confidence += 0.4
    if (categoryId) confidence += 0.3
    if (type) confidence += 0.2
    // 日期明确识别时加分（无论是否今天）
    if (date) confidence += 0.1
    if (confidence === 0) confidence = 0.1

    const result = {
      type,
      amount,
      categoryId,
      categoryName,
      date,
      note,
      confidence: Math.round(confidence * 100) / 100,
    }

    return {
      code: 0,
      message: 'success',
      data: result,
      timestamp: Date.now(),
    }
  } catch (e) {
    return { code: 4001, message: '语音解析失败', data: null, timestamp: Date.now() }
  }
}
