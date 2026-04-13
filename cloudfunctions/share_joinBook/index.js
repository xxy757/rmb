const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { inviteCode } = event

  if (!inviteCode || typeof inviteCode !== 'string' || !inviteCode.trim()) {
    return { code: 1001, message: '邀请码不能为空', data: null, timestamp: Date.now() }
  }

  try {
    // 查找邀请码对应的账本
    const { data: books } = await db.collection('share_books')
      .where({
        inviteCode: inviteCode.trim().toUpperCase(),
        status: 'active',
      })
      .limit(1)
      .get()

    if (books.length === 0) {
      return { code: 2003, message: '邀请码无效或账本已关闭', data: null, timestamp: Date.now() }
    }

    const book = books[0]

    // 检查是否已是成员
    const isMember = book.members && book.members.some(m => m.userId === OPENID)
    if (isMember) {
      return { code: 3001, message: '你已经是该账本成员', data: null, timestamp: Date.now() }
    }

    const now = new Date()
    const newMember = {
      userId: OPENID,
      role: 'member',
      joinTime: now,
      nickname: '',
      avatarUrl: '',
    }

    // 添加成员
    await db.collection('share_books').doc(book._id).update({
      data: {
        members: _.push(newMember),
        memberCount: _.inc(1),
        updateTime: now,
      }
    })

    return {
      code: 0,
      message: 'success',
      data: {
        bookId: book._id,
        name: book.name,
        role: 'member',
      },
      timestamp: Date.now(),
    }
  } catch (e) {
    return { code: 5001, message: '加入共享账本失败', data: null, timestamp: Date.now() }
  }
}
