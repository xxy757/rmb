const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { bookId, action, targetUserId, role } = event

  if (!bookId) {
    return { code: 1001, message: 'bookId不能为空', data: null, timestamp: Date.now() }
  }
  if (!action || !['remove', 'setRole'].includes(action)) {
    return { code: 1001, message: 'action参数无效', data: null, timestamp: Date.now() }
  }
  if (!targetUserId) {
    return { code: 1001, message: 'targetUserId不能为空', data: null, timestamp: Date.now() }
  }
  if (action === 'setRole' && (!role || !['admin', 'member'].includes(role))) {
    return { code: 1001, message: 'role参数无效', data: null, timestamp: Date.now() }
  }

  try {
    const { data: book } = await db.collection('share_books').doc(bookId).get()

    // 验证操作者是admin
    const operator = book.members.find(m => m.userId === OPENID)
    if (!operator || operator.role !== 'admin') {
      return { code: 2001, message: '无权限操作，仅管理员可管理成员', data: null, timestamp: Date.now() }
    }

    // 不能操作自己
    if (targetUserId === OPENID) {
      return { code: 1001, message: '不能操作自己', data: null, timestamp: Date.now() }
    }

    // 查找目标成员
    const targetIndex = book.members.findIndex(m => m.userId === targetUserId)
    if (targetIndex === -1) {
      return { code: 2002, message: '目标用户不是该账本成员', data: null, timestamp: Date.now() }
    }

    const now = new Date()

    if (action === 'remove') {
      // 移除成员
      const updatedMembers = book.members.filter(m => m.userId !== targetUserId)
      await db.collection('share_books').doc(bookId).update({
        data: {
          members: updatedMembers,
          memberCount: _.inc(-1),
          updateTime: now,
        }
      })
      return { code: 0, message: 'success', data: { removedUserId: targetUserId }, timestamp: Date.now() }
    }

    if (action === 'setRole') {
      const updatedMembers = book.members.map(m =>
        m.userId === targetUserId ? { ...m, role } : m
      )
      await db.collection('share_books').doc(bookId).update({
        data: {
          members: updatedMembers,
          updateTime: now,
        }
      })
      return { code: 0, message: 'success', data: { targetUserId, newRole: role }, timestamp: Date.now() }
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '账本不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '管理成员失败', data: null, timestamp: Date.now() }
  }
}
