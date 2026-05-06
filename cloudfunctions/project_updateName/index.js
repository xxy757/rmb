const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { projectId, name } = event

  if (!projectId) {
    return { code: 1001, message: 'projectId不能为空', data: null, timestamp: Date.now() }
  }
  if (!name || typeof name !== 'string' || !name.trim()) {
    return { code: 1001, message: '项目名称不能为空', data: null, timestamp: Date.now() }
  }
  try {
    const { data: project } = await db.collection('project_books').doc(projectId).get()
    if (project.creatorId !== OPENID) {
      return { code: 2001, message: '无权限，仅项目创建者可修改', data: null, timestamp: Date.now() }
    }
    await db.collection('project_books').doc(projectId).update({
      data: { name: name.trim(), updateTime: new Date() }
    })
    return { code: 0, message: 'success', data: { projectId, name: name.trim() }, timestamp: Date.now() }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '项目不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '更新项目失败', data: null, timestamp: Date.now() }
  }
}
