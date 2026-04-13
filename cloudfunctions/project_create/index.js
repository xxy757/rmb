const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

const VALID_PROJECT_TYPES = ['travel', 'renovation', 'wedding', 'event', 'other']

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { name, type, startDate, totalBudget, config } = event

  // 参数校验
  if (!name || typeof name !== 'string' || !name.trim()) {
    return { code: 1001, message: '项目名称不能为空', data: null, timestamp: Date.now() }
  }
  if (name.trim().length > 50) {
    return { code: 1001, message: '项目名称不能超过50个字符', data: null, timestamp: Date.now() }
  }
  if (!type || !VALID_PROJECT_TYPES.includes(type)) {
    return { code: 1001, message: 'type参数无效', data: null, timestamp: Date.now() }
  }
  if (!startDate || typeof startDate !== 'string') {
    return { code: 1001, message: 'startDate不能为空', data: null, timestamp: Date.now() }
  }
  if (totalBudget !== undefined && (typeof totalBudget !== 'number' || totalBudget < 0)) {
    return { code: 1001, message: 'totalBudget参数无效', data: null, timestamp: Date.now() }
  }

  try {
    const now = new Date()

    const project = {
      name: name.trim(),
      type,
      startDate,
      endDate: '',
      totalBudget: totalBudget || 0,
      spentBudget: 0,
      config: config || {},
      status: 'active', // active | archived
      creatorId: OPENID,
      members: [{
        userId: OPENID,
        role: 'admin',
        joinTime: now,
        nickname: '',
        avatarUrl: '',
      }],
      memberCount: 1,
      categories: [],
      createTime: now,
      updateTime: now,
    }

    const { _id } = await db.collection('project_books').add({ data: project })

    return {
      code: 0,
      message: 'success',
      data: { _id, ...project },
      timestamp: Date.now(),
    }
  } catch (e) {
    return { code: 5001, message: '创建项目失败', data: null, timestamp: Date.now() }
  }
}
