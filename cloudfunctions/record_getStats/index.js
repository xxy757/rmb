const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { startDate, endDate, groupBy = 'month' } = event

  const now = new Date()
  let sDate, eDate

  if (startDate && endDate) {
    sDate = startDate
    eDate = endDate
  } else {
    sDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    eDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${lastDay}`
  }

  const where = {
    userId: OPENID,
    date: _.gte(sDate).and(_.lte(eDate)),
  }

  try {
    const MAX_LIMIT = 100
    const allRecords = []
    let batch = 0
    let hasMore = true

    while (hasMore) {
      const { data } = await db.collection('personal_records')
        .where(where)
        .skip(batch * MAX_LIMIT)
        .limit(MAX_LIMIT)
        .get()
      allRecords.push(...data)
      hasMore = data.length === MAX_LIMIT
      batch++
    }

    let totalIncome = 0
    let totalExpense = 0
    const categoryMap = {}
    const dailyMap = {}
    const accountMap = {}

    const ACCOUNT_LABELS = {
      wechat: '微信',
      alipay: '支付宝',
      cash: '现金',
      bank_card: '银行卡',
      other: '其他',
    }

    for (const record of allRecords) {
      const amt = record.amount || 0
      if (record.type === 'income') totalIncome += amt
      else totalExpense += amt

      if (!categoryMap[record.categoryId]) {
        categoryMap[record.categoryId] = {
          categoryId: record.categoryId,
          categoryName: record.categoryName || '',
          categoryIcon: record.categoryIcon || '',
          type: record.type || 'expense',
          amount: 0,
          count: 0,
        }
      }
      categoryMap[record.categoryId].amount += amt
      categoryMap[record.categoryId].count += 1

      if (!dailyMap[record.date]) {
        dailyMap[record.date] = { date: record.date, income: 0, expense: 0 }
      }
      if (record.type === 'income') dailyMap[record.date].income += amt
      else dailyMap[record.date].expense += amt

      // 按支付方式聚合
      const accountKey = record.account || 'cash'
      if (!accountMap[accountKey]) {
        accountMap[accountKey] = {
          account: accountKey,
          accountLabel: ACCOUNT_LABELS[accountKey] || accountKey,
          amount: 0,
          count: 0,
        }
      }
      accountMap[accountKey].amount += amt
      accountMap[accountKey].count += 1
    }

    const categoryBreakdown = Object.values(categoryMap).sort((a, b) => b.amount - a.amount)

    const expenseCategories = categoryBreakdown.filter(c => c.type === 'expense')
    const expenseTotal = expenseCategories.reduce((sum, c) => sum + c.amount, 0)
    expenseCategories.forEach(cat => {
      cat.percentage = expenseTotal > 0 ? Math.round((cat.amount / expenseTotal) * 10000) / 100 : 0
    })

    const incomeCategories = categoryBreakdown.filter(c => c.type === 'income')
    const incomeTotal = incomeCategories.reduce((sum, c) => sum + c.amount, 0)
    incomeCategories.forEach(cat => {
      cat.percentage = incomeTotal > 0 ? Math.round((cat.amount / incomeTotal) * 10000) / 100 : 0
    })

    const dailyBreakdown = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date))

    const accountBreakdown = Object.values(accountMap).sort((a, b) => b.amount - a.amount)
    const totalAll = totalIncome + totalExpense
    accountBreakdown.forEach(acc => {
      acc.amount = Math.round(acc.amount * 100) / 100
      acc.percentage = totalAll > 0 ? Math.round((acc.amount / totalAll) * 10000) / 100 : 0
    })

    return {
      code: 0,
      message: 'success',
      data: {
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalExpense: Math.round(totalExpense * 100) / 100,
        balance: Math.round((totalIncome - totalExpense) * 100) / 100,
        recordCount: allRecords.length,
        categoryBreakdown,
        dailyBreakdown,
        accountBreakdown,
      },
      timestamp: Date.now(),
    }
  } catch (e) {
    return { code: 5001, message: '统计失败', data: null, timestamp: Date.now() }
  }
}
