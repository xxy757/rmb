const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { recordId, action } = event

  if (!recordId) {
    return { code: 1001, message: 'recordId不能为空', data: null, timestamp: Date.now() }
  }
  if (!action || !['confirmed', 'disputed'].includes(action)) {
    return { code: 1001, message: 'action参数无效', data: null, timestamp: Date.now() }
  }

  try {
    const { data: record } = await db.collection('share_records').doc(recordId).get()

    if (record.status === 'confirmed' && action === 'confirmed') {
      return { code: 3001, message: '记录已确认', data: null, timestamp: Date.now() }
    }

    // 获取账本成员列表
    const { data: book } = await db.collection('share_books').doc(record.bookId).get()
    const isMember = book.members.some(m => m.userId === OPENID)
    if (!isMember) {
      return { code: 2001, message: '你不是该账本成员', data: null, timestamp: Date.now() }
    }

    const now = new Date()
    const newConfirmation = { userId: OPENID, action, time: now }

    // 合并确认记录（同一用户可更新）
    const confirmations = [...(record.confirmations || [])]
    const existIndex = confirmations.findIndex(c => c.userId === OPENID)
    if (existIndex !== -1) {
      confirmations[existIndex] = newConfirmation
    } else {
      confirmations.push(newConfirmation)
    }

    // 如果有人争议，状态变为 disputed
    let newStatus = record.status
    if (action === 'disputed') {
      newStatus = 'disputed'
    } else {
      // 检查是否所有成员都已确认（排除记录创建者已确认）
      const memberIds = book.members.map(m => m.userId)
      const confirmedIds = confirmations
        .filter(c => c.action === 'confirmed')
        .map(c => c.userId)
      const allConfirmed = memberIds.every(id => confirmedIds.includes(id))
      if (allConfirmed) {
        newStatus = 'confirmed'
      }
    }

    await db.collection('share_records').doc(recordId).update({
      data: {
        confirmations,
        status: newStatus,
        updateTime: now,
      }
    })

    return {
      code: 0,
      message: 'success',
      data: { recordId, status: newStatus, confirmations },
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '记录不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '确认记录失败', data: null, timestamp: Date.now() }
  }
}
