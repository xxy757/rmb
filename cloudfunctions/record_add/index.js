const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { type, amount, categoryId, categoryName, categoryIcon, account, date, note, tags } = event

  if (!type || !['income', 'expense'].includes(type)) {
    return { code: 1001, message: 'type参数无效', data: null, timestamp: Date.now() }
  }
  if (typeof amount !== 'number' || amount <= 0 || !isFinite(amount)) {
    return { code: 1001, message: 'amount参数无效', data: null, timestamp: Date.now() }
  }
  if (!categoryId) {
    return { code: 1001, message: 'categoryId不能为空', data: null, timestamp: Date.now() }
  }

  const now = new Date()
  const record = {
    userId: OPENID,
    type,
    amount: Math.round(amount * 100) / 100,
    categoryId,
    categoryName: categoryName || '',
    categoryIcon: categoryIcon || '',
    account: account || 'cash',
    date: date || now.toISOString().split('T')[0],
    note: (note || '').trim().substring(0, 500),
    tags: tags || [],
    createTime: now,
    updateTime: now,
  }

  try {
    const { _id } = await db.collection('personal_records').add({ data: record })

    let budgetAlert = null
    if (type === 'expense' && categoryId) {
      budgetAlert = await checkBudgetAlert(OPENID, categoryId, categoryName, amount, record.date)
    }

    return { code: 0, message: 'success', data: { _id, ...record }, budgetAlert, timestamp: Date.now() }
  } catch (e) {
    return { code: 5001, message: '添加记录失败', data: null, timestamp: Date.now() }
  }
}

async function checkBudgetAlert(userId, categoryId, categoryName, newAmount, dateStr) {
  try {
    const { data: budgets } = await db.collection('budgets')
      .where({ userId, categoryId })
      .limit(1)
      .get()

    if (!budgets || budgets.length === 0) return null

    const budget = budgets[0]
    const budgetAmount = budget.amount || 0
    if (budgetAmount <= 0) return null

    const yearMonth = dateStr ? dateStr.substring(0, 7) : new Date().toISOString().substring(0, 7)
    const startDate = `${yearMonth}-01`
    const lastDay = new Date(parseInt(yearMonth.substring(0, 4)), parseInt(yearMonth.substring(5, 7)), 0).getDate()
    const endDate = `${yearMonth}-${lastDay}`

    const allRecords = []
    let batch = 0
    let hasMore = true
    while (hasMore) {
      const { data } = await db.collection('personal_records')
        .where({
          userId,
          type: 'expense',
          categoryId,
          date: _.gte(startDate).and(_.lte(endDate)),
        })
        .skip(batch * 100)
        .limit(100)
        .get()
      allRecords.push(...data)
      hasMore = data.length === 100
      batch++
    }

    const totalSpent = allRecords.reduce((sum, r) => sum + (r.amount || 0), 0)
    const percent = Math.round((totalSpent / budgetAmount) * 100)

    if (percent >= 80) {
      return {
        categoryName: categoryName || budget.categoryName || '该分类',
        budgetAmount,
        totalSpent: Math.round(totalSpent * 100) / 100,
        percent,
        isOver: totalSpent > budgetAmount,
        overAmount: totalSpent > budgetAmount ? Math.round((totalSpent - budgetAmount) * 100) / 100 : 0,
      }
    }
    return null
  } catch (e) {
    console.error('预算检查失败', e)
    return null
  }
}
