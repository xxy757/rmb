const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { projectId, startDate, endDate } = event

  if (!projectId) {
    return { code: 1001, message: 'projectId不能为空', data: null, timestamp: Date.now() }
  }
  if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    return { code: 1001, message: 'startDate格式无效', data: null, timestamp: Date.now() }
  }
  if (!endDate || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    return { code: 1001, message: 'endDate格式无效', data: null, timestamp: Date.now() }
  }
  if (startDate > endDate) {
    return { code: 1001, message: 'startDate不能晚于endDate', data: null, timestamp: Date.now() }
  }

  try {
    const { data: project } = await db.collection('project_books').doc(projectId).get()

    // 验证成员身份
    const isMember = project.members && project.members.some(m => m.userId === OPENID)
    if (!isMember) {
      return { code: 2001, message: '你不是该项目成员', data: null, timestamp: Date.now() }
    }

    // 查询日期范围内的记录
    const MAX_LIMIT = 100
    let allRecords = []
    let offset = 0

    while (true) {
      const { data } = await db.collection('project_records')
        .where({
          projectId,
          date: _.gte(startDate).and(_.lte(endDate)),
        })
        .skip(offset)
        .limit(MAX_LIMIT)
        .orderBy('date', 'asc')
        .get()

      allRecords = allRecords.concat(data)
      if (data.length < MAX_LIMIT) break
      offset += MAX_LIMIT
    }

    // 汇总数据
    let totalIncome = 0
    let totalExpense = 0
    let totalReceivable = 0
    let totalPayable = 0
    const categorySummary = {}
    const dailySummary = {}

    allRecords.forEach(record => {
      const { type, amount, categoryId, date } = record

      switch (type) {
        case 'income':
          totalIncome += amount
          break
        case 'expense':
          totalExpense += amount
          break
        case 'receivable':
          totalReceivable += amount
          break
        case 'payable':
          totalPayable += amount
          break
      }

      // 按分类汇总
      if (!categorySummary[categoryId]) {
        categorySummary[categoryId] = { categoryId, expense: 0, income: 0, count: 0 }
      }
      categorySummary[categoryId].count++
      if (type === 'expense') {
        categorySummary[categoryId].expense += amount
      } else if (type === 'income') {
        categorySummary[categoryId].income += amount
      }

      // 按日汇总
      if (!dailySummary[date]) {
        dailySummary[date] = { date, expense: 0, income: 0, count: 0 }
      }
      dailySummary[date].count++
      if (type === 'expense') {
        dailySummary[date].expense += amount
      } else if (type === 'income') {
        dailySummary[date].income += amount
      }
    })

    // 四舍五入
    const round = v => Math.round(v * 100) / 100

    return {
      code: 0,
      message: 'success',
      data: {
        projectId,
        projectName: project.name,
        projectType: project.type,
        period: { startDate, endDate },
        totalBudget: project.totalBudget,
        summary: {
          totalIncome: round(totalIncome),
          totalExpense: round(totalExpense),
          totalReceivable: round(totalReceivable),
          totalPayable: round(totalPayable),
          netAmount: round(totalIncome - totalExpense),
          recordCount: allRecords.length,
        },
        categorySummary: Object.values(categorySummary).map(c => ({
          ...c,
          expense: round(c.expense),
          income: round(c.income),
        })),
        dailySummary: Object.values(dailySummary).map(d => ({
          ...d,
          expense: round(d.expense),
          income: round(d.income),
        })),
      },
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '项目不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '生成报表失败', data: null, timestamp: Date.now() }
  }
}
