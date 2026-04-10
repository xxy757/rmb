const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { action, type, scope, categoryData, categoryId, categoryIds } = event

  try {
    if (action === 'list') {
      const where = { userId: _.in([OPENID, 'system']) }
      if (type) where.type = type
      if (scope) where.scope = scope

      const { data } = await db.collection('categories')
        .where(where)
        .orderBy('sortOrder', 'asc')
        .get()
      return { code: 0, message: 'success', data, timestamp: Date.now() }
    }

    if (action === 'add') {
      if (!categoryData || !categoryData.name || !categoryData.type) {
        return { code: 1001, message: '分类数据不完整', data: null, timestamp: Date.now() }
      }
      const cat = {
        userId: OPENID,
        name: categoryData.name,
        icon: categoryData.icon || 'other',
        type: categoryData.type,
        scope: categoryData.scope || 'personal',
        isDefault: false,
        sortOrder: categoryData.sortOrder || 100,
        createTime: new Date(),
        updateTime: new Date(),
      }
      const { _id } = await db.collection('categories').add({ data: cat })
      return { code: 0, message: 'success', data: { _id, ...cat }, timestamp: Date.now() }
    }

    if (action === 'update') {
      if (!categoryId) {
        return { code: 1001, message: 'categoryId不能为空', data: null, timestamp: Date.now() }
      }
      const { data: cat } = await db.collection('categories').doc(categoryId).get()
      if (!cat || cat.userId !== OPENID) {
        return { code: 2001, message: '无权修改此分类', data: null, timestamp: Date.now() }
      }
      if (cat.isDefault) {
        return { code: 1001, message: '默认分类不可修改', data: null, timestamp: Date.now() }
      }
      const allowedFields = ['name', 'icon', 'type', 'sortOrder']
      const updateData = { updateTime: new Date() }
      for (const field of allowedFields) {
        if (categoryData[field] !== undefined) {
          updateData[field] = categoryData[field]
        }
      }
      await db.collection('categories').doc(categoryId).update({ data: updateData })
      return { code: 0, message: 'success', data: { categoryId }, timestamp: Date.now() }
    }

    if (action === 'delete') {
      if (!categoryId) {
        return { code: 1001, message: 'categoryId不能为空', data: null, timestamp: Date.now() }
      }
      const { data: cat } = await db.collection('categories').doc(categoryId).get()
      if (!cat || cat.userId !== OPENID) {
        return { code: 2001, message: '无权删除此分类', data: null, timestamp: Date.now() }
      }
      if (cat.isDefault) {
        return { code: 1001, message: '默认分类不可删除', data: null, timestamp: Date.now() }
      }
      await db.collection('categories').doc(categoryId).remove()
      return { code: 0, message: 'success', data: { categoryId }, timestamp: Date.now() }
    }

    if (action === 'sort') {
      if (!categoryIds || !Array.isArray(categoryIds)) {
        return { code: 1001, message: 'categoryIds参数无效', data: null, timestamp: Date.now() }
      }
      for (let i = 0; i < categoryIds.length; i++) {
        const { data: cat } = await db.collection('categories').doc(categoryIds[i]).get()
        if (!cat || cat.userId !== OPENID) {
          return { code: 2001, message: '无权排序此分类', data: null, timestamp: Date.now() }
        }
        await db.collection('categories').doc(categoryIds[i]).update({
          data: { sortOrder: i, updateTime: new Date() },
        })
      }
      return { code: 0, message: 'success', data: null, timestamp: Date.now() }
    }

    return { code: 1001, message: '未知操作', data: null, timestamp: Date.now() }
  } catch (e) {
    return { code: 5001, message: '操作失败', data: null, timestamp: Date.now() }
  }
}
