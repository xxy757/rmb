const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { recordId } = event

  if (!recordId) {
    return { code: 1001, message: 'recordId不能为空', data: null, timestamp: Date.now() }
  }

  try {
    const { data: record } = await db.collection('personal_records').doc(recordId).get()
    if (!record || record.userId !== OPENID) {
      return { code: 2001, message: '无权删除此记录', data: null, timestamp: Date.now() }
    }

    await db.collection('personal_records').doc(recordId).remove()
    return { code: 0, message: 'success', data: { recordId }, timestamp: Date.now() }
  } catch (e) {
    return { code: 5001, message: '删除记录失败', data: null, timestamp: Date.now() }
  }
}
