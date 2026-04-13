const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { projectId, action } = event

  if (!projectId) {
    return { code: 1001, message: 'projectId不能为空', data: null, timestamp: Date.now() }
  }
  if (!action || !['archive', 'restore'].includes(action)) {
    return { code: 1001, message: 'action参数无效，应为archive或restore', data: null, timestamp: Date.now() }
  }

  try {
    const { data: project } = await db.collection('project_books').doc(projectId).get()

    // 验证owner权限
    if (project.creatorId !== OPENID) {
      return { code: 2001, message: '无权限操作，仅项目创建者可归档/恢复', data: null, timestamp: Date.now() }
    }

    // 检查状态冲突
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
