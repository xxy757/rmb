const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { page = 1, pageSize = 20, month, categoryId, type, keyword, startDate, endDate } = event

  const pageNum = Math.max(1, page)
  const size = Math.min(100, Math.max(1, pageSize))
  const where = { userId: OPENID }

  if (month) {
    const [y, m] = month.split('-').map(Number)
    const s = new Date(y, m - 1, 1).toISOString().split('T')[0]
    const e = new Date(y, m, 0).toISOString().split('T')[0]
    where.date = _.gte(s).and(_.lte(e))
  } else if (startDate && endDate) {
    where.date = _.gte(startDate).and(_.lte(endDate))
  }

  if (categoryId) where.categoryId = categoryId
  if (type) where.type = type
  if (keyword) {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    where.note = db.RegExp({ regexp: escaped, options: 'i' })
  }

  try {
    const { total } = await db.collection('personal_records').where(where).count()
    const { data } = await db.collection('personal_records')
      .where(where)
      .orderBy('date', 'desc')
      .orderBy('createTime', 'desc')
      .skip((pageNum - 1) * size)
      .limit(size)
      .get()

    return {
      code: 0,
      message: 'success',
      data: { list: data, total, page: pageNum, pageSize: size },
      timestamp: Date.now(),
    }
  } catch (e) {
    return { code: 5001, message: '查询失败', data: null, timestamp: Date.now() }
  }
}
