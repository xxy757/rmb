const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

// 生成6位邀请码（大写字母+数字，排除易混淆字符 0/O/1/I/L）
function generateInviteCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

// 确保邀请码唯一
async function getUniqueInviteCode() {
  let code = generateInviteCode()
  let exists = true
  let attempts = 0
  while (exists && attempts < 10) {
    const { data } = await db.collection('share_books')
      .where({ inviteCode: code })
      .limit(1)
      .get()
    if (data.length === 0) {
      exists = false
    } else {
      code = generateInviteCode()
      attempts++
    }
  }
  return code
}

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { name, cover, settleCycle } = event

  if (!name || typeof name !== 'string' || !name.trim()) {
    return { code: 1001, message: '账本名称不能为空', data: null, timestamp: Date.now() }
  }

  if (name.trim().length > 30) {
    return { code: 1001, message: '账本名称不能超过30个字符', data: null, timestamp: Date.now() }
  }

  try {
    const inviteCode = await getUniqueInviteCode()
    const now = new Date()

    const book = {
      name: name.trim(),
      cover: cover || '',
      settleCycle: settleCycle || 'monthly',
      inviteCode,
      status: 'active',
      creatorId: OPENID,
      members: [{
        userId: OPENID,
        role: 'admin',
        joinTime: now,
        nickname: '',
        avatarUrl: '',
      }],
      memberCount: 1,
      createTime: now,
      updateTime: now,
    }

    const { _id } = await db.collection('share_books').add({ data: book })

    return {
      code: 0,
      message: 'success',
      data: { _id, inviteCode, ...book },
      timestamp: Date.now(),
    }
  } catch (e) {
    return { code: 5001, message: '创建共享账本失败', data: null, timestamp: Date.now() }
  }
}
