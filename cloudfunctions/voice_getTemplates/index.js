const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { page = 1, pageSize = 20 } = event

  if (typeof page !== 'number' || page < 1) {
    return { code: 1001, message: 'page参数无效', data: null, timestamp: Date.now() }
  }
  if (typeof pageSize !== 'number' || pageSize < 1 || pageSize > 100) {
    return { code: 1001, message: 'pageSize参数无效', data: null, timestamp: Date.now() }
  }

  try {
    const skip = (page - 1) * pageSize

    // 查询总数
    const { total } = await db.collection('voice_templates')
      .where({ userId: OPENID })
      .count()

    // 分页查询，按useCount降序
    const { data } = await db.collection('voice_templates')
      .where({ userId: OPENID })
      .orderBy('useCount', 'desc')
      .orderBy('lastUsedTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get()

    return {
      code: 0,
      message: 'success',
      data: {
        list: data,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
      timestamp: Date.now(),
    }
  } catch (e) {
    return { code: 5001, message: '获取语音模板失败', data: null, timestamp: Date.now() }
  }
}
