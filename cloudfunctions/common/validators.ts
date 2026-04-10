export function validateRequired(data: Record<string, any>, fields: string[]): void {
  for (const field of fields) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      throw Object.assign(new Error(`${field}不能为空`), { code: 1001 })
    }
  }
}

export function validateAmount(amount: any): void {
  if (typeof amount !== 'number' || isNaN(amount) || amount <= 0 || !isFinite(amount)) {
    throw Object.assign(new Error('金额无效'), { code: 1001 })
  }
}

export function validateEnum(value: any, enumValues: string[], fieldName: string): void {
  if (!enumValues.includes(value)) {
    throw Object.assign(new Error(`${fieldName}值无效`), { code: 1001 })
  }
}

export function validateDateString(dateStr: any, fieldName: string = 'date'): void {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw Object.assign(new Error(`${fieldName}格式无效，应为YYYY-MM-DD`), { code: 1001 })
  }
}

export function validatePagination(page?: number, pageSize?: number): { page: number; pageSize: number } {
  const p = Math.max(1, page || 1)
  const size = Math.min(100, Math.max(1, pageSize || 20))
  return { page: p, pageSize: size }
}

export function sanitizeString(str: any, maxLength: number = 500): string {
  if (typeof str !== 'string') return ''
  return str.trim().substring(0, maxLength)
}
