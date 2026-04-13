const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { settlementId, itemIndex } = event

  if (!settlementId) {
    return { code: 1001, message: 'settlementId不能为空', data: null, timestamp: Date.now() }
  }
  if (typeof itemIndex !== 'number' || itemIndex < 0) {
    return { code: 1001, message: 'itemIndex参数无效', data: null, timestamp: Date.now() }
  }

  try {
    const { data: settlement } = await db.collection('settlements').doc(settlementId).get()

    if (!settlement.items || itemIndex >= settlement.items.length) {
      return { code: 1001, message: 'itemIndex超出范围', data: null, timestamp: Date.now() }
    }

    // 验证操作者是付款方或收款方
    const item = settlement.items[itemIndex]
    if (item.from !== OPENID && item.to !== OPENID) {
      return { code: 2001, message: '无权限操作，仅当事人可标记', data: null, timestamp: Date.now() }
    }

    if (item.status === 'paid') {
      return { code: 3001, message: '该结算项已标记为已支付', data: null, timestamp: Date.now() }
    }

    const now = new Date()

    // 更新对应item的status
    settlement.items[itemIndex].status = 'paid'
    settlement.items[itemIndex].paidTime = now
    settlement.items[itemIndex].paidBy = OPENID

    // 检查是否所有item都已支付
    const allPaid = settlement.items.every(i => i.status === 'paid')
    const newStatus = allPaid ? 'completed' : settlement.status

    await db.collection('settlements').doc(settlementId).update({
      data: {
        items: settlement.items,
        status: newStatus,
        updateTime: now,
      }
    })

    return {
      code: 0,
      message: 'success',
      data: {
        settlementId,
        itemIndex,
        itemStatus: 'paid',
        settlementStatus: newStatus,
      },
      timestamp: Date.now(),
    }
  } catch (e) {
    if (e.errCode === -1) {
      return { code: 2002, message: '结算记录不存在', data: null, timestamp: Date.now() }
    }
    return { code: 5001, message: '标记支付状态失败', data: null, timestamp: Date.now() }
  }
}
