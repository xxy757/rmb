export enum ErrorCode {
  SUCCESS = 0,
  PARAM_INVALID = 1001,
  NOT_LOGIN = 1002,
  NO_PERMISSION = 2001,
  NOT_FOUND = 2002,
  INVITE_INVALID = 2003,
  STATUS_CONFLICT = 3001,
  SETTLEMENT_ERROR = 3002,
  VOICE_PARSE_FAIL = 4001,
  SERVER_ERROR = 5001,
}

export enum CollectionName {
  USERS = 'users',
  PERSONAL_RECORDS = 'personal_records',
  CATEGORIES = 'categories',
  SHARE_BOOKS = 'share_books',
  SHARE_RECORDS = 'share_records',
  SETTLEMENTS = 'settlements',
  PROJECT_BOOKS = 'project_books',
  PROJECT_RECORDS = 'project_records',
  VOICE_TEMPLATES = 'voice_templates',
}

export enum RecordType {
  INCOME = 'income',
  EXPENSE = 'expense',
}

export enum AccountType {
  WECHAT = 'wechat',
  ALIPAY = 'alipay',
  CASH = 'cash',
  BANK_CARD = 'bank_card',
  OTHER = 'other',
}

export enum ShareMode {
  AVERAGE = 'average',
  RATIO = 'ratio',
  FIXED = 'fixed',
}

export enum ProjectStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  ARCHIVED = 'archived',
}

export enum RecordStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  DISPUTED = 'disputed',
}

export enum SettlementStatus {
  PENDING = 'pending',
  PARTIALLY_PAID = 'partially_paid',
  PAID = 'paid',
}

export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100
export const AUTO_CONFIRM_HOURS = 24
export const SETTLEMENT_SCAN_INTERVAL_MINUTES = 30
