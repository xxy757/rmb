export interface ICategoryConfig {
  id: string
  name: string
  icon: string
  type: 'income' | 'expense'
  scope: 'personal' | 'share' | 'project'
  isDefault: boolean
  sortOrder: number
}

export const DEFAULT_EXPENSE_CATEGORIES: ICategoryConfig[] = [
  { id: 'food', name: '餐饮', icon: 'food', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 1 },
  { id: 'transport', name: '交通', icon: 'transport', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 2 },
  { id: 'shopping', name: '购物', icon: 'shopping', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 3 },
  { id: 'entertainment', name: '娱乐', icon: 'entertainment', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 4 },
  { id: 'housing', name: '住房', icon: 'housing', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 5 },
  { id: 'medical', name: '医疗', icon: 'medical', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 6 },
  { id: 'education', name: '教育', icon: 'education', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 7 },
  { id: 'communication', name: '通讯', icon: 'communication', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 8 },
  { id: 'clothing', name: '服饰', icon: 'clothing', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 9 },
  { id: 'pet', name: '宠物', icon: 'pet', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 10 },
  { id: 'social', name: '社交', icon: 'social', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 11 },
  { id: 'other_expense', name: '其他', icon: 'other', type: 'expense', scope: 'personal', isDefault: true, sortOrder: 99 },
]

export const DEFAULT_INCOME_CATEGORIES: ICategoryConfig[] = [
  { id: 'salary', name: '工资', icon: 'salary', type: 'income', scope: 'personal', isDefault: true, sortOrder: 1 },
  { id: 'bonus', name: '奖金', icon: 'bonus', type: 'income', scope: 'personal', isDefault: true, sortOrder: 2 },
  { id: 'investment', name: '投资', icon: 'investment', type: 'income', scope: 'personal', isDefault: true, sortOrder: 3 },
  { id: 'parttime', name: '兼职', icon: 'parttime', type: 'income', scope: 'personal', isDefault: true, sortOrder: 4 },
  { id: 'gift', name: '红包', icon: 'gift', type: 'income', scope: 'personal', isDefault: true, sortOrder: 5 },
  { id: 'refund', name: '退款', icon: 'refund', type: 'income', scope: 'personal', isDefault: true, sortOrder: 6 },
  { id: 'other_income', name: '其他', icon: 'other', type: 'income', scope: 'personal', isDefault: true, sortOrder: 99 },
]

const ICON_EMOJI_MAP: Record<string, string> = {
  food: '🍜',
  transport: '🚗',
  shopping: '🛍️',
  entertainment: '🎮',
  housing: '🏠',
  medical: '💊',
  education: '📚',
  communication: '📱',
  clothing: '👕',
  pet: '🐾',
  social: '👥',
  salary: '💰',
  bonus: '🎁',
  investment: '📊',
  parttime: '💼',
  gift: '🧧',
  refund: '💳',
  materials: '🧱',
  labor: '👷',
  design: '🎨',
  furniture: '🛋️',
  venue: '🎪',
  photo: '📷',
  dress: '👗',
  banquet: '🍽️',
  dev: '💻',
  server: '🖥️',
  income: '💵',
  other: '📦',
}

export function resolveCategoryIcon(icon: string): string {
  if (!icon) return '📋'
  if (ICON_EMOJI_MAP[icon]) return ICON_EMOJI_MAP[icon]
  if (/[\u{1F000}-\u{1FFFF}]/u.test(icon)) return icon
  return '📋'
}

export const PROJECT_TYPE_TEMPLATES: Record<string, ICategoryConfig[]> = {
  renovation: [
    { id: 'materials', name: '材料费', icon: 'materials', type: 'expense', scope: 'project', isDefault: true, sortOrder: 1 },
    { id: 'labor', name: '人工费', icon: 'labor', type: 'expense', scope: 'project', isDefault: true, sortOrder: 2 },
    { id: 'design', name: '设计费', icon: 'design', type: 'expense', scope: 'project', isDefault: true, sortOrder: 3 },
    { id: 'furniture', name: '家具家电', icon: 'furniture', type: 'expense', scope: 'project', isDefault: true, sortOrder: 4 },
    { id: 'renovation_other', name: '其他费用', icon: 'other', type: 'expense', scope: 'project', isDefault: true, sortOrder: 99 },
  ],
  wedding: [
    { id: 'venue', name: '场地', icon: 'venue', type: 'expense', scope: 'project', isDefault: true, sortOrder: 1 },
    { id: 'photo', name: '婚纱摄影', icon: 'photo', type: 'expense', scope: 'project', isDefault: true, sortOrder: 2 },
    { id: 'dress', name: '婚庆礼服', icon: 'dress', type: 'expense', scope: 'project', isDefault: true, sortOrder: 3 },
    { id: 'banquet', name: '婚宴', icon: 'banquet', type: 'expense', scope: 'project', isDefault: true, sortOrder: 4 },
    { id: 'wedding_other', name: '其他费用', icon: 'other', type: 'expense', scope: 'project', isDefault: true, sortOrder: 99 },
  ],
  outsourcing: [
    { id: 'dev_cost', name: '开发成本', icon: 'dev', type: 'expense', scope: 'project', isDefault: true, sortOrder: 1 },
    { id: 'server_cost', name: '服务器费用', icon: 'server', type: 'expense', scope: 'project', isDefault: true, sortOrder: 2 },
    { id: 'outsource_income', name: '项目收入', icon: 'income', type: 'income', scope: 'project', isDefault: true, sortOrder: 1 },
    { id: 'outsource_other', name: '其他费用', icon: 'other', type: 'expense', scope: 'project', isDefault: true, sortOrder: 99 },
  ],
}
