const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { userInfo } = event

  try {
    const { data: users } = await db.collection('users')
      .where({ openid: OPENID })
      .limit(1)
      .get()

    if (users.length > 0) {
      const user = users[0]
      if (userInfo) {
        await db.collection('users').doc(user._id).update({
          data: {
            nickname: userInfo.nickName || user.nickname,
            avatar: userInfo.avatarUrl || user.avatar,
            updateTime: new Date(),
          },
        })
        user.nickname = userInfo.nickName || user.nickname
        user.avatar = userInfo.avatarUrl || user.avatar
      }
      return { code: 0, message: 'success', data: user, timestamp: Date.now() }
    }

    const newUser = {
      openid: OPENID,
      nickname: (userInfo && userInfo.nickName) || '微信用户',
      avatar: (userInfo && userInfo.avatarUrl) || '',
      gender: (userInfo && userInfo.gender) || 0,
      settings: {
        theme: 'light',
        currency: 'CNY',
        offlineMode: false,
        budgetAlertEnabled: true,
        budgetAlertThreshold: 80,
      },
      createTime: new Date(),
      updateTime: new Date(),
    }

    const { _id } = await db.collection('users').add({ data: newUser })
    return {
      code: 0,
      message: 'success',
      data: { _id, ...newUser, isNew: true },
      timestamp: Date.now(),
    }
  } catch (e) {
    return { code: 5001, message: '登录失败', data: null, timestamp: Date.now() }
  }
}
