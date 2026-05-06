const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

const VALID_RECORD_TYPES = ['income', 'expense', 'receivable', 'payable']

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { projectId, type, amount, categoryId, categoryName, isPaid, attachment, date, note } = event

  // 参数校验
  if (!projectId) {
    return { code: 1001, message: 'projectId不能为空', data: null, timestamp: Date.now() }
  }
  if (!type || !VALID_RECORD_TYPES.includes(type)) {
    return { code: 1001, message: 'type参数无效', data: null, timestamp: Date.now() }
  }
  if (typeof amount !== 'number' || amount <= 0 || !isFinite(amount)) {
    return { code: 1001, message: 'amount参数无效', data: null, timestamp: Date.now() }
  }
  if (!categoryId) {
    return { code: 1001, message: 'categoryId不能为空', data: null, timestamp: Date.now() }
  }

  try {
    const { data: project } = await db.collection('project_books').doc(projectId).get()

    // 验证项目状态
    if (project.status === 'archived') {
      return { code: 3001, message: '项目已归档，无法添加记录', data: null, timestamp: Date.now() }
    }

    // 验证成员身份
    const isMember = project.members && project.members.some(m => m.userId === OPENID)
    if (!isMember) {
      return { code: 2001, message: '你不是该项目成员', data: null, timestamp: Date.now() }
    }

    const now = new Date()
    const record = {
      projectId,
      userId: OPENID,
      type,
      amount: Math.round(amount * 100) / 100,
      categoryId,
      categoryName: (categoryName || '').trim().substring(0, 50),
      isPaid: isPaid !== undefined ? !!isPaid : (type === 'income' || type === 'expense'),
      attachment: attachment || '',
      date: date || now.toISOString().split('T')[0],
      note: (note || '').trim().substring(0, 500),
      createTime: now,
      updateTime: now,
    }

    const { _id } = await db.collection('project_records').add({ data: record })

    // 更新项目已支出预算（仅 expense 类型）
    if (type === 'expense') {
      await db.collection('project_books').doc(projectId).update({
        data: {
          spentBudget: _.inc(record.amount),
          updateTime: now,
        }
      })
    }

    return {
      code: 0,
      message: 'success',
      data: { _id, ...record },
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '项目不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '添加项目记录失败', data: null, timestamp: Date.now() }
  }
}
