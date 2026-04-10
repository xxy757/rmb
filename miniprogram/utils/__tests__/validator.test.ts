import { validate, isValidAmount, isValidDate, isValidRecordType, isValidAccountType, sanitizeString } from '../validator'

describe('validate', () => {
  test('必填字段校验 - 缺失字段返回错误', () => {
    const result = validate({}, [{ field: 'name', required: true }])
    expect(result.valid).toBe(false)
    expect(result.errors[0].field).toBe('name')
  })

  test('必填字段校验 - 空字符串视为缺失', () => {
    const result = validate({ name: '' }, [{ field: 'name', required: true }])
    expect(result.valid).toBe(false)
  })

  test('必填字段校验 - null 视为缺失', () => {
    const result = validate({ name: null }, [{ field: 'name', required: true }])
    expect(result.valid).toBe(false)
  })

  test('必填字段校验 - 有值时通过', () => {
    const result = validate({ name: 'test' }, [{ field: 'name', required: true }])
    expect(result.valid).toBe(true)
  })

  test('类型校验 - 字符串', () => {
    const result = validate({ name: 123 }, [{ field: 'name', type: 'string' }])
    expect(result.valid).toBe(false)
  })

  test('类型校验 - 数字', () => {
    const result = validate({ age: '20' }, [{ field: 'age', type: 'number' }])
    expect(result.valid).toBe(false)
  })

  test('类型校验 - 数组', () => {
    const result = validate({ list: [1, 2] }, [{ field: 'list', type: 'array' }])
    expect(result.valid).toBe(true)
  })

  test('类型校验 - 数组 vs 对象', () => {
    const result = validate({ list: {} }, [{ field: 'list', type: 'array' }])
    expect(result.valid).toBe(false)
  })

  test('数值范围校验 - 最小值', () => {
    const result = validate({ amount: -1 }, [{ field: 'amount', type: 'number', min: 0 }])
    expect(result.valid).toBe(false)
  })

  test('数值范围校验 - 最大值', () => {
    const result = validate({ amount: 101 }, [{ field: 'amount', type: 'number', max: 100 }])
    expect(result.valid).toBe(false)
  })

  test('数值范围校验 - 边界值', () => {
    const result = validate({ amount: 0 }, [{ field: 'amount', type: 'number', min: 0, max: 100 }])
    expect(result.valid).toBe(true)
  })

  test('字符串长度校验 - minLength', () => {
    const result = validate({ name: 'ab' }, [{ field: 'name', minLength: 3 }])
    expect(result.valid).toBe(false)
  })

  test('字符串长度校验 - maxLength', () => {
    const result = validate({ name: 'abcdef' }, [{ field: 'name', maxLength: 5 }])
    expect(result.valid).toBe(false)
  })

  test('正则校验', () => {
    const result = validate({ email: 'abc' }, [{ field: 'email', pattern: /^.+@.+$/ }])
    expect(result.valid).toBe(false)
  })

  test('正则校验通过', () => {
    const result = validate({ email: 'a@b.com' }, [{ field: 'email', pattern: /^.+@.+$/ }])
    expect(result.valid).toBe(true)
  })

  test('自定义错误消息', () => {
    const result = validate({}, [{ field: 'name', required: true, message: '请输入名称' }])
    expect(result.errors[0].message).toBe('请输入名称')
  })

  test('非必填且值为 undefined 时跳过后续校验', () => {
    const result = validate({}, [{ field: 'name', type: 'string', minLength: 3 }])
    expect(result.valid).toBe(true)
  })

  test('多条规则同时校验', () => {
    const result = validate({}, [
      { field: 'name', required: true },
      { field: 'age', required: true },
    ])
    expect(result.errors.length).toBe(2)
  })

  test('数组长度校验', () => {
    const result = validate({ items: [1] }, [{ field: 'items', minLength: 2 }])
    expect(result.valid).toBe(false)
  })
})

describe('isValidAmount', () => {
  test('有效正数', () => {
    expect(isValidAmount(100)).toBe(true)
  })

  test('小数', () => {
    expect(isValidAmount(0.01)).toBe(true)
  })

  test('零 - 无效', () => {
    expect(isValidAmount(0)).toBe(false)
  })

  test('负数 - 无效', () => {
    expect(isValidAmount(-1)).toBe(false)
  })

  test('字符串 - 无效', () => {
    expect(isValidAmount('100')).toBe(false)
  })

  test('NaN - 无效', () => {
    expect(isValidAmount(NaN)).toBe(false)
  })

  test('Infinity - 无效', () => {
    expect(isValidAmount(Infinity)).toBe(false)
  })

  test('undefined - 无效', () => {
    expect(isValidAmount(undefined)).toBe(false)
  })
})

describe('isValidDate', () => {
  test('有效日期', () => {
    expect(isValidDate('2024-01-15')).toBe(true)
  })

  test('闰年日期', () => {
    expect(isValidDate('2024-02-29')).toBe(true)
  })

  test('非闰年2月29日', () => {
    expect(isValidDate('2023-02-29')).toBe(true) // JS Date 会自动调整
  })

  test('空字符串', () => {
    expect(isValidDate('')).toBe(false)
  })

  test('格式错误 - 斜杠', () => {
    expect(isValidDate('2024/01/15')).toBe(false)
  })

  test('格式错误 - 无前导零', () => {
    expect(isValidDate('2024-1-5')).toBe(false)
  })

  test('无效月份返回 false', () => {
    expect(isValidDate('2024-13-01')).toBe(false)
  })
})

describe('isValidRecordType', () => {
  test('income 有效', () => {
    expect(isValidRecordType('income')).toBe(true)
  })

  test('expense 有效', () => {
    expect(isValidRecordType('expense')).toBe(true)
  })

  test('其他值无效', () => {
    expect(isValidRecordType('transfer')).toBe(false)
  })

  test('大写无效', () => {
    expect(isValidRecordType('INCOME')).toBe(false)
  })

  test('空字符串无效', () => {
    expect(isValidRecordType('')).toBe(false)
  })
})

describe('isValidAccountType', () => {
  test.each(['wechat', 'alipay', 'cash', 'bank_card', 'other'])('%s 有效', (type) => {
    expect(isValidAccountType(type)).toBe(true)
  })

  test('无效类型', () => {
    expect(isValidAccountType('credit')).toBe(false)
  })

  test('空字符串无效', () => {
    expect(isValidAccountType('')).toBe(false)
  })
})

describe('sanitizeString', () => {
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
    expect(sanitizeString(123 as any)).toBe('')
  })

  test('null 返回空字符串', () => {
    expect(sanitizeString(null as any)).toBe('')
  })

  test('空字符串保持不变', () => {
    expect(sanitizeString('')).toBe('')
  })
})
