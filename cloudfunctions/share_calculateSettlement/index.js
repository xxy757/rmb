const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

/**
 * 贪心算法计算结算方案
 * @param {Object} balances - { userId: netBalance } 正数表示应收，负数表示应付
 * @returns {Array} 结算项列表 [{ from, to, amount }]
 */
function greedySettle(balances) {
  const items = []
  const debtors = []  // 应付的人（余额为负）
  const creditors = [] // 应收的人（余额为正）

  for (const [userId, balance] of Object.entries(balances)) {
    const rounded = Math.round(balance * 100) / 100
    if (rounded > 0.01) {
      creditors.push({ userId, amount: rounded })
    } else if (rounded < -0.01) {
      debtors.push({ userId, amount: -rounded })
    }
  }

  // 按金额降序排列
  debtors.sort((a, b) => b.amount - a.amount)
  creditors.sort((a, b) => b.amount - a.amount)

  let i = 0, j = 0
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount)
    if (pay > 0.01) {
      items.push({
        from: debtors[i].userId,
        to: creditors[j].userId,
        amount: Math.round(pay * 100) / 100,
        status: 'unpaid',
      })
    }
    debtors[i].amount -= pay
    creditors[j].amount -= pay
    if (debtors[i].amount < 0.01) i++
    if (creditors[j].amount < 0.01) j++
  }

  return items
}

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { bookId, period } = event

  if (!bookId) {
    return { code: 1001, message: 'bookId不能为空', data: null, timestamp: Date.now() }
  }
  if (!period || !/^\d{4}-\d{2}$/.test(period)) {
    return { code: 1001, message: 'period格式无效，应为YYYY-MM', data: null, timestamp: Date.now() }
  }

  try {
    // 验证账本存在且用户是成员
    const { data: book } = await db.collection('share_books').doc(bookId).get()
    const isMember = book.members.some(m => m.userId === OPENID)
    if (!isMember) {
      return { code: 2001, message: '你不是该账本成员', data: null, timestamp: Date.now() }
    }

    // 获取该月已确认的公共记录
    const startDate = `${period}-01`
    const [year, month] = period.split('-').map(Number)
    const endDate = month === 12
      ? `${year + 1}-01-01`
      : `${year}-${String(month + 1).padStart(2, '0')}-01`

    const { data: records } = await db.collection('share_records')
      .where({
        bookId,
        status: 'confirmed',
        isCommon: true,
        date: _.gte(startDate).and(_.lt(endDate)),
      })
      .get()

    if (records.length === 0) {
      return {
        code: 0,
        message: 'success',
        data: { period, totalAmount: 0, balances: {}, items: [] },
        timestamp: Date.now(),
      }
    }

    // 计算每人的净余额
    const memberCount = book.members.length
    const balances = {}
    book.members.forEach(m => { balances[m.userId] = 0 })

    records.forEach(record => {
      const { userId, amount, type, shareMode, shareDetails } = record

      if (type === 'expense') {
        // 支出者余额增加（别人欠他的）
        balances[userId] = (balances[userId] || 0) + amount
        // 分摊到每个成员
        if (shareMode === 'fixed' && shareDetails && shareDetails.length > 0) {
          // 固定金额分摊
          shareDetails.forEach(detail => {
            balances[detail.userId] = (balances[detail.userId] || 0) - detail.amount
          })
        } else if (shareMode === 'ratio' && shareDetails && shareDetails.length > 0) {
          // 比例分摊
          const totalRatio = shareDetails.reduce((sum, d) => sum + (d.ratio || 0), 0)
          if (totalRatio > 0) {
            shareDetails.forEach(detail => {
              const shareAmount = Math.round(amount * (detail.ratio / totalRatio) * 100) / 100
              balances[detail.userId] = (balances[detail.userId] || 0) - shareAmount
            })
            // 修正尾差
            const totalShared = shareDetails.reduce((sum, d) => {
              return sum + Math.round(amount * ((d.ratio || 0) / totalRatio) * 100) / 100
            }, 0)
            const diff = Math.round((amount - totalShared) * 100) / 100
            if (Math.abs(diff) > 0.001 && shareDetails.length > 0) {
              balances[shareDetails[0].userId] = Math.round((balances[shareDetails[0].userId] - diff) * 100) / 100
            }
          }
        } else {
          // 平均分摊（默认）
          const share = Math.round(amount / memberCount * 100) / 100
          book.members.forEach(m => {
            balances[m.userId] = (balances[m.userId] || 0) - share
          })
          // 修正尾差给付款者
          const diff = Math.round((amount - share * memberCount) * 100) / 100
          balances[userId] = Math.round((balances[userId] + diff) * 100) / 100
        }
      } else {
        // 收入：记录者余额减少，其他成员分摊收益
        balances[userId] = (balances[userId] || 0) - amount
        const share = Math.round(amount / memberCount * 100) / 100
        book.members.forEach(m => {
          balances[m.userId] = (balances[m.userId] || 0) + share
        })
      }
    })

    // 生成结算方案
    const items = greedySettle(balances)
    const totalAmount = records.reduce((sum, r) => sum + r.amount, 0)

    const now = new Date()
    const settlement = {
      bookId,
      period,
      totalAmount: Math.round(totalAmount * 100) / 100,
      recordCount: records.length,
      balances,
      items,
      status: 'pending',
      creatorId: OPENID,
      createTime: now,
      updateTime: now,
    }

    // 检查是否已有该周期的结算
    const { data: existing } = await db.collection('settlements')
      .where({ bookId, period })
      .limit(1)
      .get()

    if (existing.length > 0) {
      // 更新已有结算
      await db.collection('settlements').doc(existing[0]._id).update({
        data: {
          totalAmount: settlement.totalAmount,
          recordCount: settlement.recordCount,
          balances,
          items,
          status: 'pending',
          updateTime: now,
        }
      })
      settlement._id = existing[0]._id
    } else {
      const { _id } = await db.collection('settlements').add({ data: settlement })
      settlement._id = _id
    }

    return {
      code: 0,
      message: 'success',
      data: settlement,
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '账本不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '计算结算方案失败', data: null, timestamp: Date.now() }
  }
}
