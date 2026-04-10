const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { categoryId } = event

  try {
    if (!categoryId) {
      return { code: 1001, message: 'categoryId不能为空', data: null, timestamp: Date.now() }
    }

    const { data } = await db.collection('categories').doc(categoryId).get()
    if (!data) {
      return { code: 2002, message: '分类不存在', data: null, timestamp: Date.now() }
    }
    if (data.userId !== OPENID && data.userId !== 'system') {
      return { code: 2001, message: '无权访问此分类', data: null, timestamp: Date.now() }
    }

    return { code: 0, message: 'success', data, timestamp: Date.now() }
  } catch (e) {
    return { code: 5001, message: '查询失败', data: null, timestamp: Date.now() }
  }
}
