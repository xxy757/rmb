import { IKeywordMap, IAccountKeywordMap, ITypeKeywordMap } from '../types/voice'

export const CATEGORY_KEYWORD_MAP: IKeywordMap[] = [
  { keywords: ['打车', '滴滴', '高德', '地铁', '公交', '出租', '骑行', '加油', '停车', '过路费', '机票', '火车', '高铁', '机票'], categoryId: 'transport', categoryName: '交通' },
  { keywords: ['咖啡', '奶茶', '外卖', '午餐', '晚餐', '早餐', '火锅', '烧烤', '快餐', '零食', '水果', '饮料', '星巴克', '瑞幸', '麦当劳', '肯德基', '吃饭', '饭', '面', '餐'], categoryId: 'food', categoryName: '餐饮' },
  { keywords: ['工资', '薪水', '薪资', '月薪', '底薪'], categoryId: 'salary', categoryName: '工资' },
  { keywords: ['奖金', '提成', '年终奖', '绩效'], categoryId: 'bonus', categoryName: '奖金' },
  { keywords: ['红包', '转账', '收款'], categoryId: 'gift', categoryName: '红包' },
  { keywords: ['房租', '租金', '物业', '水费', '电费', '燃气', '宽带', '网费'], categoryId: 'housing', categoryName: '住房' },
  { keywords: ['电影', '游戏', 'KTV', '旅游', '门票', '健身', '会员'], categoryId: 'entertainment', categoryName: '娱乐' },
  { keywords: ['衣服', '鞋子', '包', '化妆品', '护肤', '洗发水', '日用品'], categoryId: 'clothing', categoryName: '服饰' },
  { keywords: ['看病', '药', '体检', '挂号', '医院', '诊所'], categoryId: 'medical', categoryName: '医疗' },
  { keywords: ['话费', '充值', '流量'], categoryId: 'communication', categoryName: '通讯' },
  { keywords: ['猫粮', '狗粮', '宠物', '猫砂'], categoryId: 'pet', categoryName: '宠物' },
  { keywords: ['淘宝', '京东', '拼多多', '网购', '超市', '买菜'], categoryId: 'shopping', categoryName: '购物' },
  { keywords: ['投资', '理财', '利息', '股息', '基金'], categoryId: 'investment', categoryName: '投资' },
  { keywords: ['退款', '退货', '报销'], categoryId: 'refund', categoryName: '退款' },
]

export const ACCOUNT_KEYWORD_MAP: IAccountKeywordMap[] = [
  { keywords: ['微信', '微信支付', '微信转账'], account: 'wechat' },
  { keywords: ['支付宝', '花呗', '借呗'], account: 'alipay' },
  { keywords: ['现金', '付现', '给现金'], account: 'cash' },
  { keywords: ['银行卡', '信用卡', '储蓄卡', '刷卡'], account: 'bank_card' },
]

export const TYPE_KEYWORD_MAP: ITypeKeywordMap = {
  expenseKeywords: ['花', '付', '支出', '买了', '买了', '消费', '花费', '给了', '块', '元', '买', '充', '充值', '交', '刷'],
  incomeKeywords: ['收入', '赚', '到账', '工资', '入账', '收到', '领了', '退了', '报销'],
}
