const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { bookId } = event

  if (!bookId) {
    return { code: 1001, message: 'bookId不能为空', data: null, timestamp: Date.now() }
  }

  try {
    const { data: book } = await db.collection('share_books').doc(bookId).get()

    // 验证成员身份
    const member = book.members.find(m => m.userId === OPENID)
    if (!member) {
      return { code: 2001, message: '你不是该账本成员', data: null, timestamp: Date.now() }
    }

    // 获取所有已确认记录
    const MAX_LIMIT = 100
    let allRecords = []
    let offset = 0

    while (true) {
      const { data } = await db.collection('share_records')
        .where({
          bookId,
          status: _.in(['confirmed', 'pending']),
        })
        .skip(offset)
        .limit(MAX_LIMIT)
        .get()

      allRecords = allRecords.concat(data)
      if (data.length < MAX_LIMIT) break
      offset += MAX_LIMIT
    }

    // 计算总支出/收入
    let totalExpense = 0
    let totalIncome = 0
    const memberContributions = {}

    book.members.forEach(m => {
      memberContributions[m.userId] = {
        userId: m.userId,
        nickname: m.nickname || '',
        expense: 0,
        income: 0,
        count: 0,
      }
    })

    allRecords.forEach(record => {
      const mc = memberContributions[record.userId]
      if (!mc) return

      mc.count++
      if (record.type === 'expense') {
        totalExpense += record.amount
        mc.expense += record.amount
      } else {
        totalIncome += record.amount
        mc.income += record.amount
      }
    })

    return {
      code: 0,
      message: 'success',
      data: {
        bookId,
        bookName: book.name,
        memberCount: book.memberCount,
        totalExpense: Math.round(totalExpense * 100) / 100,
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalRecords: allRecords.length,
        memberContributions: Object.values(memberContributions),
      },
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '账本不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '获取统计失败', data: null, timestamp: Date.now() }
  }
}
