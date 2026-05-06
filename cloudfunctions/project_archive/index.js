const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { projectId, action, filter } = event

  if (action === 'list' || action === 'listArchived') {
    try {
      const statusFilter = filter === 'archived' ? 'archived' : (filter === 'all' ? _.neq('deleted') : 'active')
      const MAX_LIMIT = 100
      let allProjects = []
      let offset = 0

      while (true) {
        const { data } = await db.collection('project_books')
          .where({
            'members.userId': OPENID,
            status: statusFilter,
          })
          .skip(offset)
          .limit(MAX_LIMIT)
          .orderBy('updateTime', 'desc')
          .get()
        allProjects = allProjects.concat(data)
        if (data.length < MAX_LIMIT) break
        offset += MAX_LIMIT
      }

      allProjects = allProjects.map(p => {
        const budgetProgress = (p.totalBudget && p.totalBudget > 0)
          ? Math.min(Math.round((p.spentBudget || 0) / p.totalBudget * 100), 999)
          : 0
        return { ...p, budgetProgress }
      })

      return {
        code: 0,
        message: 'success',
        data: allProjects,
        timestamp: Date.now(),
      }
    } catch (e) {
      return { code: 5001, message: '查询项目列表失败', data: null, timestamp: Date.now() }
    }
  }

  if (!projectId) {
    return { code: 1001, message: 'projectId不能为空', data: null, timestamp: Date.now() }
  }
  if (!action || !['archive', 'restore'].includes(action)) {
    return { code: 1001, message: 'action参数无效，应为archive或restore', data: null, timestamp: Date.now() }
  }

  try {
    const { data: project } = await db.collection('project_books').doc(projectId).get()

    if (project.creatorId !== OPENID) {
      return { code: 2001, message: '无权限操作，仅项目创建者可归档/恢复', data: null, timestamp: Date.now() }
    }

    if (action === 'archive' && project.status === 'archived') {
      return { code: 3001, message: '项目已处于归档状态', data: null, timestamp: Date.now() }
    }
    if (action === 'restore' && project.status === 'active') {
      return { code: 3001, message: '项目已处于活跃状态', data: null, timestamp: Date.now() }
    }

    const now = new Date()
    const newStatus = action === 'archive' ? 'archived' : 'active'

    await db.collection('project_books').doc(projectId).update({
      data: {
        status: newStatus,
        updateTime: now,
      }
    })

    return {
      code: 0,
      message: 'success',
      data: { projectId, status: newStatus },
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '项目不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '归档/恢复项目失败', data: null, timestamp: Date.now() }
  }
}
