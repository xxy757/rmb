import { IParseResult, IVoiceTemplate } from '../types/voice'
import { templateDAO } from '../dao/template-dao'
import { parseInput } from '../utils/nlp-parser'

export class VoiceService {
  parseText(text: string): IParseResult {
    return parseInput(text)
  }

  async saveTemplate(userId: string, phrase: string, parsed: IParseResult): Promise<string> {
    const existing = await templateDAO.findByPhrase(userId, phrase)
    if (existing) {
      await templateDAO.incrementUseCount(existing._id)
      return existing._id
    }

    const template: Omit<IVoiceTemplate, '_id'> = {
      userId,
      phrase,
      parsed,
      useCount: 1,
      updateTime: new Date(),
    }

    return templateDAO.add(template)
  }

  async getTemplates(userId: string, page: number = 1, pageSize: number = 20): Promise<{
    list: IVoiceTemplate[]
    total: number
  }> {
    return templateDAO.listByUser(userId, page, pageSize)
  }

  async deleteTemplate(userId: string, templateId: string): Promise<boolean> {
    const template = await templateDAO.findById(templateId)
    if (!template) throw new Error('模板不存在')
    if (template.userId !== userId) throw new Error('无权删除此模板')
    return templateDAO.remove(templateId)
  }
}

export const voiceService = new VoiceService()
