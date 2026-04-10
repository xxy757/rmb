export class AppError extends Error {
  code: number

  constructor(message: string, code: number = 5001) {
    super(message)
    this.code = code
    this.name = 'AppError'
  }
}

export const ErrorCode = {
  SUCCESS: 0,
  PARAM_INVALID: 1001,
  NOT_LOGIN: 1002,
  NO_PERMISSION: 2001,
  NOT_FOUND: 2002,
  INVITE_INVALID: 2003,
  STATUS_CONFLICT: 3001,
  SETTLEMENT_ERROR: 3002,
  VOICE_PARSE_FAIL: 4001,
  SERVER_ERROR: 5001,
} as const

export function createSuccessResponse<T>(data: T): {
  code: number
  message: string
  data: T
  timestamp: number
} {
  return {
    code: ErrorCode.SUCCESS,
    message: 'success',
    data,
    timestamp: Date.now(),
  }
}

export function createErrorResponse(code: number, message: string): {
  code: number
  message: string
  data: null
  timestamp: number
} {
  return {
    code,
    message,
    data: null,
    timestamp: Date.now(),
  }
}
