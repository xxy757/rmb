const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { projectId } = event

  if (!projectId) {
    return { code: 1001, message: 'projectId不能为空', data: null, timestamp: Date.now() }
  }
  try {
    const { data: project } = await db.collection('project_books').doc(projectId).get()
    const isMember = project.members && project.members.some(m => m.userId === OPENID)
    if (!isMember) {
      return { code: 2001, message: '你不是该项目成员', data: null, timestamp: Date.now() }
    }
    return {
      code: 0,
      message: 'success',
      data: { project },
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '项目不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '加载项目信息失败', data: null, timestamp: Date.now() }
  }
}
