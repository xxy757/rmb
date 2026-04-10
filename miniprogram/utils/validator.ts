export interface IValidationRule {
  field: string
  required?: boolean
  type?: 'string' | 'number' | 'boolean' | 'array' | 'object'
  min?: number
  max?: number
  minLength?: number
  maxLength?: number
  pattern?: RegExp
  message?: string
}

export interface IValidationResult {
  valid: boolean
  errors: { field: string; message: string }[]
}

export function validate(data: Record<string, any>, rules: IValidationRule[]): IValidationResult {
  const errors: { field: string; message: string }[] = []

  for (const rule of rules) {
    const value = data[rule.field]

    if (rule.required && (value === undefined || value === null || value === '')) {
      errors.push({
        field: rule.field,
        message: rule.message || `${rule.field}不能为空`,
      })
      continue
    }

    if (value === undefined || value === null) continue

    if (rule.type) {
      const actualType = Array.isArray(value) ? 'array' : typeof value
      if (actualType !== rule.type) {
        errors.push({
          field: rule.field,
          message: rule.message || `${rule.field}类型错误，期望${rule.type}`,
        })
        continue
      }
    }

    if (rule.type === 'number' || typeof value === 'number') {
      if (rule.min !== undefined && value < rule.min) {
        errors.push({
          field: rule.field,
          message: rule.message || `${rule.field}不能小于${rule.min}`,
        })
      }
      if (rule.max !== undefined && value > rule.max) {
        errors.push({
          field: rule.field,
          message: rule.message || `${rule.field}不能大于${rule.max}`,
        })
      }
    }

    if (typeof value === 'string' || Array.isArray(value)) {
      if (rule.minLength !== undefined && value.length < rule.minLength) {
        errors.push({
          field: rule.field,
          message: rule.message || `${rule.field}长度不能小于${rule.minLength}`,
        })
      }
      if (rule.maxLength !== undefined && value.length > rule.maxLength) {
        errors.push({
          field: rule.field,
          message: rule.message || `${rule.field}长度不能大于${rule.maxLength}`,
        })
      }
    }

    if (rule.pattern && typeof value === 'string' && !rule.pattern.test(value)) {
      errors.push({
        field: rule.field,
        message: rule.message || `${rule.field}格式不正确`,
      })
    }
  }

  return { valid: errors.length === 0, errors }
}

export function isValidAmount(amount: any): boolean {
  return typeof amount === 'number' && !isNaN(amount) && amount > 0 && isFinite(amount)
}

export function isValidDate(dateStr: string): boolean {
  if (!dateStr) return false
  const regex = /^\d{4}-\d{2}-\d{2}$/
  if (!regex.test(dateStr)) return false
  const date = new Date(dateStr)
  return date instanceof Date && !isNaN(date.getTime())
}

export function isValidRecordType(type: any): boolean {
  return type === 'income' || type === 'expense'
}

export function isValidAccountType(account: any): boolean {
  return ['wechat', 'alipay', 'cash', 'bank_card', 'other'].includes(account)
}

export function sanitizeString(str: string, maxLength: number = 500): string {
  if (typeof str !== 'string') return ''
  return str.trim().substring(0, maxLength)
}
