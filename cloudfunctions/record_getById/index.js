const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { recordId } = event

  try {
    if (!recordId) {
      return { code: 1001, message: 'recordId不能为空', data: null, timestamp: Date.now() }
    }

    const { data } = await db.collection('personal_records').doc(recordId).get()
    if (!data) {
      return { code: 2002, message: '记录不存在', data: null, timestamp: Date.now() }
    }
    if (data.userId !== OPENID) {
      return { code: 2001, message: '无权访问此记录', data: null, timestamp: Date.now() }
    }

    return { code: 0, message: 'success', data, timestamp: Date.now() }
  } catch (e) {
    return { code: 5001, message: '查询失败', data: null, timestamp: Date.now() }
  }
}
