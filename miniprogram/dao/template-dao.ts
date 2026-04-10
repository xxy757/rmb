import { BaseDAO } from './base'
import { IVoiceTemplate } from '../types/voice'
import { CollectionName, DEFAULT_PAGE_SIZE } from '../constants/enum'

export class TemplateDAO extends BaseDAO<IVoiceTemplate> {
  constructor() {
    super(CollectionName.VOICE_TEMPLATES)
  }

  async listByUser(userId: string, page: number = 1, pageSize: number = DEFAULT_PAGE_SIZE): Promise<{
    list: IVoiceTemplate[]
    total: number
  }> {
    return this.list({
      where: { userId },
      page,
      pageSize,
      orderBy: 'useCount',
      order: 'desc',
    })
  }

  async findByPhrase(userId: string, phrase: string): Promise<IVoiceTemplate | null> {
    const { data } = await this.collection
      .where({ userId, phrase })
      .limit(1)
      .get()
    return data.length > 0 ? (data[0] as IVoiceTemplate) : null
  }

  async incrementUseCount(templateId: string): Promise<void> {
    const template = await this.findById(templateId)
    if (template) {
      await this.update(templateId, {
        useCount: (template.useCount || 0) + 1,
      } as Partial<IVoiceTemplate>)
    }
  }
}

export const templateDAO = new TemplateDAO()
