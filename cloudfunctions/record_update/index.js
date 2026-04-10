const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { recordId, type, amount, categoryId, categoryName, categoryIcon, account, date, note, tags } = event

  if (!recordId) {
    return { code: 1001, message: 'recordId不能为空', data: null, timestamp: Date.now() }
  }

  try {
    const { data: record } = await db.collection('personal_records').doc(recordId).get()
    if (!record || record.userId !== OPENID) {
      return { code: 2001, message: '无权修改此记录', data: null, timestamp: Date.now() }
    }

    const updateData = { updateTime: new Date() }
    if (type !== undefined) {
      if (!['income', 'expense'].includes(type)) {
        return { code: 1001, message: 'type参数无效', data: null, timestamp: Date.now() }
      }
      updateData.type = type
    }
    if (amount !== undefined) {
      if (typeof amount !== 'number' || amount <= 0 || !isFinite(amount)) {
        return { code: 1001, message: 'amount参数无效', data: null, timestamp: Date.now() }
      }
      updateData.amount = Math.round(amount * 100) / 100
    }
    if (categoryId !== undefined) updateData.categoryId = categoryId
    if (categoryName !== undefined) updateData.categoryName = categoryName
    if (categoryIcon !== undefined) updateData.categoryIcon = categoryIcon
    if (account !== undefined) updateData.account = account
    if (date !== undefined) updateData.date = date
    if (note !== undefined) updateData.note = note.trim().substring(0, 500)
    if (tags !== undefined) updateData.tags = tags

    await db.collection('personal_records').doc(recordId).update({ data: updateData })
    return { code: 0, message: 'success', data: { recordId }, timestamp: Date.now() }
  } catch (e) {
    return { code: 5001, message: '更新记录失败', data: null, timestamp: Date.now() }
  }
}
