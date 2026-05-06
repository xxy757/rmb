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

    const MAX_LIMIT = 100
    let allRecords = []
    let offset = 0

    while (true) {
      const { data } = await db.collection('project_records')
        .where({ projectId })
        .skip(offset)
        .limit(MAX_LIMIT)
        .orderBy('createTime', 'desc')
        .get()
      allRecords = allRecords.concat(data)
      if (data.length < MAX_LIMIT) break
      offset += MAX_LIMIT
    }

    let totalIncome = 0
    let totalExpense = 0
    let totalReceivable = 0
    let totalPayable = 0

    allRecords.forEach(record => {
      switch (record.type) {
        case 'income': totalIncome += record.amount; break
        case 'expense': totalExpense += record.amount; break
        case 'receivable': totalReceivable += record.amount; break
        case 'payable': totalPayable += record.amount; break
      }
    })

    const round = v => Math.round(v * 100) / 100
    const totalBudget = project.totalBudget || 0
    const spentBudget = project.spentBudget || 0

    return {
      code: 0,
      message: 'success',
      data: {
        project,
        stats: {
          totalIncome: round(totalIncome),
          totalExpense: round(totalExpense),
          totalReceivable: round(totalReceivable),
          totalPayable: round(totalPayable),
          netAmount: round(totalIncome - totalExpense),
          recordCount: allRecords.length,
          totalBudget,
          spentBudget: round(spentBudget),
          budgetPercent: totalBudget > 0 ? Math.round(spentBudget / totalBudget * 100) : 0,
        },
        recentRecords: allRecords.slice(0, 10),
      },
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '项目不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '加载仪表盘失败', data: null, timestamp: Date.now() }
  }
}
