const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { phrase, parsed } = event

  if (!phrase || typeof phrase !== 'string' || !phrase.trim()) {
    return { code: 1001, message: 'phrase不能为空', data: null, timestamp: Date.now() }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { code: 1001, message: 'parsed参数无效', data: null, timestamp: Date.now() }
  }

  try {
    const trimmedPhrase = phrase.trim()

    // 查找是否已存在相同phrase
    const { data: existing } = await db.collection('voice_templates')
      .where({
        userId: OPENID,
        phrase: trimmedPhrase,
      })
      .limit(1)
      .get()

    if (existing.length > 0) {
      // 已存在，增加使用次数并更新解析结果
      const now = new Date()
      await db.collection('voice_templates').doc(existing[0]._id).update({
        data: {
          useCount: _.inc(1),
          parsed,
          lastUsedTime: now,
          updateTime: now,
        }
      })

      return {
        code: 0,
        message: 'success',
        data: { _id: existing[0]._id, useCount: existing[0].useCount + 1 },
        timestamp: Date.now(),
      }
    }

    // 新建模板
    const now = new Date()
    const template = {
      userId: OPENID,
      phrase: trimmedPhrase,
      parsed,
      useCount: 1,
      lastUsedTime: now,
      createTime: now,
      updateTime: now,
    }

    const { _id } = await db.collection('voice_templates').add({ data: template })

    return {
      code: 0,
      message: 'success',
      data: { _id, ...template },
      timestamp: Date.now(),
    }
  } catch (e) {
    return { code: 5001, message: '保存语音模板失败', data: null, timestamp: Date.now() }
  }
}
