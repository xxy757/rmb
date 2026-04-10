import { AppError, ErrorCode, createSuccessResponse, createErrorResponse } from '../errors'

describe('AppError', () => {
  test('创建带默认 code 的错误', () => {
    const err = new AppError('测试错误')
    expect(err.message).toBe('测试错误')
    expect(err.code).toBe(5001)
    expect(err.name).toBe('AppError')
    expect(err instanceof Error).toBe(true)
  })

  test('创建带自定义 code 的错误', () => {
    const err = new AppError('参数错误', 1001)
    expect(err.code).toBe(1001)
  })

  test('继承 Error', () => {
    const err = new AppError('test')
    expect(err).toBeInstanceOf(Error)
    expect(err).toBeInstanceOf(AppError)
  })
})

describe('ErrorCode', () => {
  test('包含所有错误码', () => {
    expect(ErrorCode.SUCCESS).toBe(0)
    expect(ErrorCode.PARAM_INVALID).toBe(1001)
    expect(ErrorCode.NOT_LOGIN).toBe(1002)
    expect(ErrorCode.NO_PERMISSION).toBe(2001)
    expect(ErrorCode.NOT_FOUND).toBe(2002)
    expect(ErrorCode.INVITE_INVALID).toBe(2003)
    expect(ErrorCode.STATUS_CONFLICT).toBe(3001)
    expect(ErrorCode.SETTLEMENT_ERROR).toBe(3002)
    expect(ErrorCode.VOICE_PARSE_FAIL).toBe(4001)
    expect(ErrorCode.SERVER_ERROR).toBe(5001)
  })
})

describe('createSuccessResponse', () => {
  test('返回成功响应格式', () => {
    const res = createSuccessResponse({ id: '123' })
    expect(res.code).toBe(0)
    expect(res.message).toBe('success')
    expect(res.data).toEqual({ id: '123' })
    expect(res.timestamp).toBeLessThanOrEqual(Date.now())
  })

  test('data 为 null', () => {
    const res = createSuccessResponse(null)
    expect(res.data).toBeNull()
  })

  test('data 为数组', () => {
    const res = createSuccessResponse([1, 2, 3])
    expect(res.data).toEqual([1, 2, 3])
  })

  test('data 为字符串', () => {
    const res = createSuccessResponse('ok')
    expect(res.data).toBe('ok')
  })
})

describe('createErrorResponse', () => {
  test('返回错误响应格式', () => {
    const res = createErrorResponse(1001, '参数无效')
    expect(res.code).toBe(1001)
    expect(res.message).toBe('参数无效')
    expect(res.data).toBeNull()
    expect(res.timestamp).toBeLessThanOrEqual(Date.now())
  })

  test('code 为 5001', () => {
    const res = createErrorResponse(5001, '服务器错误')
    expect(res.code).toBe(5001)
  })
})
