const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { recordId, type, amount, categoryId, isPaid, note } = event

  if (!recordId) {
    return { code: 1001, message: 'recordId不能为空', data: null, timestamp: Date.now() }
  }

  try {
    const { data: record } = await db.collection('project_records').doc(recordId).get()

    // 获取项目信息验证权限
    const { data: project } = await db.collection('project_books').doc(record.projectId).get()

    // 验证权限：记录所有者或管理员
    const isOwner = record.userId === OPENID
    const isAdmin = project.members && project.members.some(
      m => m.userId === OPENID && m.role === 'admin'
    )
    if (!isOwner && !isAdmin) {
      return { code: 2001, message: '无权限修改该记录', data: null, timestamp: Date.now() }
    }

    const now = new Date()
    const updateData = { updateTime: now }

    if (type !== undefined) {
      if (!['income', 'expense', 'receivable', 'payable'].includes(type)) {
        return { code: 1001, message: 'type参数无效', data: null, timestamp: Date.now() }
      }
      updateData.type = type
    }
    if (amount !== undefined) {
      if (typeof amount !== 'number' || amount <= 0 || !isFinite(amount)) {
        return { code: 1001, message: 'amount参数无效', data: null, timestamp: Date.now() }
      }
      // 更新项目已支出预算
      if (record.type === 'expense') {
        const diff = amount - record.amount
        await db.collection('project_books').doc(record.projectId).update({
          data: { spentBudget: _.inc(Math.round(diff * 100) / 100) }
        })
      }
      updateData.amount = Math.round(amount * 100) / 100
    }
    if (categoryId !== undefined) {
      updateData.categoryId = categoryId
    }
    if (isPaid !== undefined) {
      updateData.isPaid = !!isPaid
    }
    if (note !== undefined) {
      updateData.note = String(note).trim().substring(0, 500)
    }

    await db.collection('project_records').doc(recordId).update({ data: updateData })

    return {
      code: 0,
      message: 'success',
      data: { recordId, updatedFields: Object.keys(updateData).filter(k => k !== 'updateTime') },
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '记录不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '更新项目记录失败', data: null, timestamp: Date.now() }
  }
}
