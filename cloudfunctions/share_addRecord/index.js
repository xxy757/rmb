const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { bookId, type, amount, categoryId, isCommon, shareMode, shareDetails, date, note } = event

  // 参数校验
  if (!bookId) {
    return { code: 1001, message: 'bookId不能为空', data: null, timestamp: Date.now() }
  }
  if (!type || !['income', 'expense'].includes(type)) {
    return { code: 1001, message: 'type参数无效', data: null, timestamp: Date.now() }
  }
  if (typeof amount !== 'number' || amount <= 0 || !isFinite(amount)) {
    return { code: 1001, message: 'amount参数无效', data: null, timestamp: Date.now() }
  }
  if (!categoryId) {
    return { code: 1001, message: 'categoryId不能为空', data: null, timestamp: Date.now() }
  }

  try {
    const { data: book } = await db.collection('share_books').doc(bookId).get()

    // 验证成员身份
    const member = book.members.find(m => m.userId === OPENID)
    if (!member) {
      return { code: 2001, message: '你不是该账本成员', data: null, timestamp: Date.now() }
    }

    const now = new Date()
    const record = {
      bookId,
      userId: OPENID,
      type,
      amount: Math.round(amount * 100) / 100,
      categoryId,
      isCommon: isCommon !== false, // 默认为公共费用
      shareMode: shareMode || 'equal', // equal | custom | ratio
      shareDetails: shareDetails || [],
      date: date || now.toISOString().split('T')[0],
      note: (note || '').trim().substring(0, 500),
      // 公共费用需要确认，个人费用直接确认
      status: isCommon !== false ? 'pending' : 'confirmed',
      confirmations: isCommon !== false
        ? [{ userId: OPENID, action: 'confirmed', time: now }]
        : [],
      createTime: now,
      updateTime: now,
    }

    const { _id } = await db.collection('share_records').add({ data: record })

    return {
      code: 0,
      message: 'success',
      data: { _id, ...record },
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '账本不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '添加共享记录失败', data: null, timestamp: Date.now() }
  }
}
