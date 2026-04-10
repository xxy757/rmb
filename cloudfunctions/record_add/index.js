const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { type, amount, categoryId, categoryName, categoryIcon, account, date, note, tags } = event

  if (!type || !['income', 'expense'].includes(type)) {
    return { code: 1001, message: 'type参数无效', data: null, timestamp: Date.now() }
  }
  if (typeof amount !== 'number' || amount <= 0 || !isFinite(amount)) {
    return { code: 1001, message: 'amount参数无效', data: null, timestamp: Date.now() }
  }
  if (!categoryId) {
    return { code: 1001, message: 'categoryId不能为空', data: null, timestamp: Date.now() }
  }

  const now = new Date()
  const record = {
    userId: OPENID,
    type,
    amount: Math.round(amount * 100) / 100,
    categoryId,
    categoryName: categoryName || '',
    categoryIcon: categoryIcon || '',
    account: account || 'cash',
    date: date || now.toISOString().split('T')[0],
    note: (note || '').trim().substring(0, 500),
    tags: tags || [],
    createTime: now,
    updateTime: now,
  }

  try {
    const { _id } = await db.collection('personal_records').add({ data: record })
    return { code: 0, message: 'success', data: { _id, ...record }, timestamp: Date.now() }
  } catch (e) {
    return { code: 5001, message: '添加记录失败', data: null, timestamp: Date.now() }
  }
}
