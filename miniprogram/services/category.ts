import { categoryDAO, ICategory } from '../dao/category-dao'

export class CategoryService {
  async getCategories(userId: string, type?: 'income' | 'expense', scope?: string): Promise<ICategory[]> {
    return categoryDAO.listByUser(userId, type, scope)
  }

  async addCategory(userId: string, data: {
    name: string
    icon: string
    type: 'income' | 'expense'
    scope: 'personal' | 'share' | 'project'
  }): Promise<string> {
    const category: Omit<ICategory, '_id'> = {
      userId,
      name: data.name,
      icon: data.icon,
      type: data.type,
      scope: data.scope,
      isDefault: false,
      sortOrder: 100,
      createTime: new Date(),
      updateTime: new Date(),
    }

    return categoryDAO.add(category)
  }

  async updateCategory(userId: string, categoryId: string, data: Partial<ICategory>): Promise<boolean> {
    const existing = await categoryDAO.findById(categoryId)
    if (!existing) throw new Error('分类不存在')
    if (existing.isDefault) throw new Error('默认分类不可修改')
    if (existing.userId !== userId) throw new Error('无权修改此分类')

    return categoryDAO.update(categoryId, data)
  }

  async deleteCategory(userId: string, categoryId: string): Promise<boolean> {
    const existing = await categoryDAO.findById(categoryId)
    if (!existing) throw new Error('分类不存在')
    if (existing.isDefault) throw new Error('默认分类不可删除')
    if (existing.userId !== userId) throw new Error('无权删除此分类')

    return categoryDAO.remove(categoryId)
  }

  async updateSortOrder(userId: string, categoryIds: string[]): Promise<void> {
    return categoryDAO.updateSortOrder(userId, categoryIds)
  }

  async initDefaultCategories(userId: string): Promise<void> {
    return categoryDAO.initDefaultCategories(userId)
  }
}

export const categoryService = new CategoryService()
