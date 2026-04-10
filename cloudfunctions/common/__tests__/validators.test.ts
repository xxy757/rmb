import { validateRequired, validateAmount, validateEnum, validateDateString, validatePagination, sanitizeString } from '../validators'

describe('validateRequired', () => {
  test('所有字段都有值时不抛出异常', () => {
    expect(() => validateRequired({ name: 'test', age: 20 }, ['name', 'age'])).not.toThrow()
  })

  test('缺少必填字段时抛出异常', () => {
    expect(() => validateRequired({ name: 'test' }, ['name', 'age'])).toThrow('age不能为空')
  })

  test('空字符串视为缺失', () => {
    expect(() => validateRequired({ name: '' }, ['name'])).toThrow('name不能为空')
  })

  test('null 视为缺失', () => {
    expect(() => validateRequired({ name: null }, ['name'])).toThrow('name不能为空')
  })

  test('undefined 视为缺失', () => {
    expect(() => validateRequired({ name: undefined }, ['name'])).toThrow('name不能为空')
  })

  test('0 不是缺失', () => {
    expect(() => validateRequired({ count: 0 }, ['count'])).not.toThrow()
  })

  test('false 不是缺失', () => {
    expect(() => validateRequired({ flag: false }, ['flag'])).not.toThrow()
  })

  test('异常带 code 1001', () => {
    try {
      validateRequired({}, ['name'])
    } catch (e: any) {
      expect(e.code).toBe(1001)
    }
  })
})

describe('validateAmount', () => {
  test('有效金额不抛出异常', () => {
    expect(() => validateAmount(100)).not.toThrow()
    expect(() => validateAmount(0.01)).not.toThrow()
    expect(() => validateAmount(999999.99)).not.toThrow()
  })

  test('非数字抛出异常', () => {
    expect(() => validateAmount('100')).toThrow('金额无效')
  })

  test('NaN 抛出异常', () => {
    expect(() => validateAmount(NaN)).toThrow('金额无效')
  })

  test('零抛出异常', () => {
    expect(() => validateAmount(0)).toThrow('金额无效')
  })

  test('负数抛出异常', () => {
    expect(() => validateAmount(-1)).toThrow('金额无效')
  })

  test('Infinity 抛出异常', () => {
    expect(() => validateAmount(Infinity)).toThrow('金额无效')
  })

  test('异常带 code 1001', () => {
    try {
      validateAmount(-1)
    } catch (e: any) {
      expect(e.code).toBe(1001)
    }
  })
})

describe('validateEnum', () => {
  test('有效值不抛出异常', () => {
    expect(() => validateEnum('income', ['income', 'expense'], 'type')).not.toThrow()
  })

  test('无效值抛出异常', () => {
    expect(() => validateEnum('transfer', ['income', 'expense'], 'type')).toThrow('type值无效')
  })

  test('空字符串在枚举中时不抛出', () => {
    expect(() => validateEnum('', ['income', 'expense', ''], 'type')).not.toThrow()
  })

  test('异常带 code 1001', () => {
    try {
      validateEnum('x', ['a', 'b'], 'field')
    } catch (e: any) {
      expect(e.code).toBe(1001)
    }
  })
})

describe('validateDateString', () => {
  test('有效日期不抛出异常', () => {
    expect(() => validateDateString('2024-01-15')).not.toThrow()
  })

  test('非字符串抛出异常', () => {
    expect(() => validateDateString(20240115)).toThrow('date格式无效')
  })

  test('格式错误抛出异常', () => {
    expect(() => validateDateString('2024/01/15')).toThrow('date格式无效')
  })

  test('缺少前导零抛出异常', () => {
    expect(() => validateDateString('2024-1-5')).toThrow('date格式无效')
  })

  test('自定义字段名', () => {
    expect(() => validateDateString('abc', 'startDate')).toThrow('startDate格式无效')
  })

  test('空字符串抛出异常', () => {
    expect(() => validateDateString('')).toThrow('date格式无效')
  })
})

describe('validatePagination', () => {
  test('默认值 page=1, pageSize=20', () => {
    const result = validatePagination()
    expect(result).toEqual({ page: 1, pageSize: 20 })
  })

  test('自定义分页参数', () => {
    const result = validatePagination(3, 50)
    expect(result).toEqual({ page: 3, pageSize: 50 })
  })

  test('page 最小为 1', () => {
    const result = validatePagination(-1, 20)
    expect(result.page).toBe(1)
  })

  test('pageSize 为 0 时使用默认值', () => {
    const result = validatePagination(1, 0)
    expect(result.pageSize).toBe(20)
  })

  test('pageSize 最大为 100', () => {
    const result = validatePagination(1, 200)
    expect(result.pageSize).toBe(100)
  })

  test('undefined 参数使用默认值', () => {
    const result = validatePagination(undefined, undefined)
    expect(result).toEqual({ page: 1, pageSize: 20 })
  })
})

describe('sanitizeString', () => {
  test('正常字符串保持不变', () => {
    expect(sanitizeString('hello')).toBe('hello')
  })

  test('去除首尾空格', () => {
    expect(sanitizeString('  hello  ')).toBe('hello')
  })

  test('截断超长字符串', () => {
    const long = 'a'.repeat(600)
    expect(sanitizeString(long).length).toBe(500)
  })

  test('自定义最大长度', () => {
    expect(sanitizeString('abcde', 3)).toBe('abc')
  })

  test('非字符串返回空字符串', () => {
    expect(sanitizeString(123)).toBe('')
    expect(sanitizeString(null)).toBe('')
    expect(sanitizeString(undefined)).toBe('')
  })
})
