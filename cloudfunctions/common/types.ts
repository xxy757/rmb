export interface IApiResponse<T = any> {
  code: number
  message: string
  data: T
  timestamp: number
}

export interface ICloudContext {
  OPENID: string
  APPID: string
  UNIONID: string
  ENV: string
}

export interface IPageParams {
  page?: number
  pageSize?: number
}

export interface IPageResult<T> {
  list: T[]
  total: number
}
