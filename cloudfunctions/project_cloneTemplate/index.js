const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { templateProjectId, name, startDate, totalBudget } = event

  if (!templateProjectId) {
    return { code: 1001, message: 'templateProjectId不能为空', data: null, timestamp: Date.now() }
  }
  if (!name || typeof name !== 'string' || !name.trim()) {
    return { code: 1001, message: 'name不能为空', data: null, timestamp: Date.now() }
  }
  if (!startDate || typeof startDate !== 'string') {
    return { code: 1001, message: 'startDate不能为空', data: null, timestamp: Date.now() }
  }
  if (totalBudget !== undefined && (typeof totalBudget !== 'number' || totalBudget < 0)) {
    return { code: 1001, message: 'totalBudget参数无效', data: null, timestamp: Date.now() }
  }

  try {
    const { data: template } = await db.collection('project_books').doc(templateProjectId).get()

    // 验证身份：需是模板项目的成员
    const isMember = template.members && template.members.some(m => m.userId === OPENID)
    if (!isMember) {
      return { code: 2001, message: '无权限，你不是模板项目的成员', data: null, timestamp: Date.now() }
    }

    const now = new Date()

    const newProject = {
      name: name.trim(),
      type: template.type,
      startDate,
      endDate: '',
      totalBudget: totalBudget || 0,
      spentBudget: 0,
      // 复制源项目的config和categories
      config: JSON.parse(JSON.stringify(template.config || {})),
      categories: JSON.parse(JSON.stringify(template.categories || [])),
      status: 'active',
      creatorId: OPENID,
      members: [{
        userId: OPENID,
        role: 'admin',
        joinTime: now,
        nickname: '',
        avatarUrl: '',
      }],
      memberCount: 1,
      sourceProjectId: templateProjectId,
      createTime: now,
      updateTime: now,
    }

    const { _id } = await db.collection('project_books').add({ data: newProject })

    return {
      code: 0,
      message: 'success',
      data: { _id, ...newProject },
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '模板项目不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '克隆项目模板失败', data: null, timestamp: Date.now() }
  }
}
