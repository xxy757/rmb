const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { userId, nickname, avatar } = event

  try {
    // 验证用户只能更新自己的信息
    const { data: users } = await db.collection('users')
      .where({ _id: userId, openid: OPENID })
      .limit(1)
      .get()

    if (users.length === 0) {
      return { code: 403, message: '无权更新此用户信息', data: null }
    }

    const updateData = {
      updateTime: new Date(),
    }

    if (nickname !== undefined) {
      updateData.nickname = nickname
    }

    if (avatar !== undefined) {
      updateData.avatar = avatar
    }

    await db.collection('users').doc(userId).update({
      data: updateData,
    })

    // 获取更新后的用户信息
    const { data: updatedUsers } = await db.collection('users')
      .where({ _id: userId })
      .limit(1)
      .get()

    return {
      code: 0,
      message: 'success',
      data: updatedUsers[0],
      timestamp: Date.now(),
    }
  } catch (e) {
    console.error('更新用户信息失败', e)
    return { code: 5001, message: '更新用户信息失败', data: null, timestamp: Date.now() }
  }
}
