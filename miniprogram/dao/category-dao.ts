import { BaseDAO } from './base'
import { CollectionName } from '../constants/enum'
import { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES, ICategoryConfig } from '../constants/category'

export interface ICategory {
  _id: string
  userId: string
  name: string
  icon: string
  type: 'income' | 'expense'
  scope: 'personal' | 'share' | 'project'
  isDefault: boolean
  sortOrder: number
  createTime: Date
  updateTime: Date
}

export class CategoryDAO extends BaseDAO<ICategory> {
  constructor() {
    super(CollectionName.CATEGORIES)
  }

  async listByUser(userId: string, type?: 'income' | 'expense', scope?: string): Promise<ICategory[]> {
    const where: Record<string, any> = {
      userId: this.db.command.in([userId, 'system']),
    }

    if (type) {
      where.type = type
    }

    if (scope) {
      where.scope = scope
    }

    const { data } = await this.collection
      .where(where)
      .orderBy('sortOrder', 'asc')
      .get()

    return data as ICategory[]
  }

  async initDefaultCategories(userId: string): Promise<void> {
    const allCategories: ICategoryConfig[] = [...DEFAULT_EXPENSE_CATEGORIES, ...DEFAULT_INCOME_CATEGORIES]

    for (const cat of allCategories) {
      await this.add({
        userId,
        name: cat.name,
        icon: cat.icon,
        type: cat.type,
        scope: cat.scope,
        isDefault: true,
        sortOrder: cat.sortOrder,
      } as Omit<ICategory, '_id'>)
    }
  }

  async updateSortOrder(userId: string, categoryIds: string[]): Promise<void> {
    for (let i = 0; i < categoryIds.length; i++) {
      await this.update(categoryIds[i], { sortOrder: i } as Partial<ICategory>)
    }
  }
}

export const categoryDAO = new CategoryDAO()
