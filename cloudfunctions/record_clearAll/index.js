const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  if (!OPENID) {
    return { code: 401, message: '未登录', data: null }
  }

  try {
    // 获取该用户的所有记录
    const MAX_LIMIT = 100
    let batch = 0
    let hasMore = true
    const allIds = []

    while (hasMore) {
      const { data } = await db.collection('personal_records')
        .where({ userId: OPENID })
        .field({ _id: true })
        .skip(batch * MAX_LIMIT)
        .limit(MAX_LIMIT)
        .get()

      allIds.push(...data.map(r => r._id))
      hasMore = data.length === MAX_LIMIT
      batch++
    }

    // 批量删除
    const batchSize = 50
    for (let i = 0; i < allIds.length; i += batchSize) {
      const batch = allIds.slice(i, i + batchSize)
      await Promise.all(batch.map(id =>
        db.collection('personal_records').doc(id).remove()
      ))
    }

    return {
      code: 0,
      message: 'success',
      data: { deletedCount: allIds.length },
    }
  } catch (e) {
    console.error('清空记录失败', e)
    return { code: 500, message: '清空失败: ' + e.message, data: null }
  }
}
