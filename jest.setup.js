const mockCommand = {
  eq: jest.fn((val) => ({ _eq: val })),
  neq: jest.fn((val) => ({ _neq: val })),
  gt: jest.fn((val) => ({ _gt: val })),
  gte: jest.fn((val) => ({ _gte: val })),
  lt: jest.fn((val) => ({ _lt: val })),
  lte: jest.fn((val) => ({ _lte: val })),
  and: jest.fn((...args) => ({ _and: args })),
  or: jest.fn((...args) => ({ _or: args })),
  in: jest.fn((val) => ({ _in: val })),
  nin: jest.fn((val) => ({ _nin: val })),
  RegExp: jest.fn((options) => ({ _regexp: options })),
}

function createMockCollection(data) {
  data = data || []
  const collection = {
    doc: jest.fn((id) => ({
      get: jest.fn(() => Promise.resolve({ data: data.find(d => d._id === id) || {} })),
      update: jest.fn(({ data: updateData }) => Promise.resolve({ stats: { updated: 1 } })),
      remove: jest.fn(() => Promise.resolve({ stats: { removed: 1 } })),
    })),
    add: jest.fn(({ data: addData }) => {
      const id = `mock_id_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
      data.push({ _id: id, ...addData })
      return Promise.resolve({ _id: id })
    }),
    where: jest.fn(() => collection),
    orderBy: jest.fn(() => collection),
    skip: jest.fn(() => collection),
    limit: jest.fn(() => collection),
    get: jest.fn(() => Promise.resolve({ data })),
    count: jest.fn(() => Promise.resolve({ total: data.length })),
  }
  return collection
}

function createMockDb() {
  const collections = {}

  return {
    collection: jest.fn((name) => {
      if (!collections[name]) {
        collections[name] = createMockCollection([])
      }
      return collections[name]
    }),
    command: mockCommand,
    getCollections: () => collections,
    startTransaction: jest.fn(() => ({
      collection: jest.fn(() => createMockCollection([])),
      commit: jest.fn(() => Promise.resolve()),
      rollback: jest.fn(() => Promise.resolve()),
    })),
  }
}

const mockDb = createMockDb()

const mockWx = {
  cloud: {
    database: jest.fn(() => mockDb),
    callFunction: jest.fn(() => Promise.resolve({ result: {} })),
  },
  request: jest.fn(() => Promise.resolve({ data: {} })),
  getStorageSync: jest.fn(() => ''),
  setStorageSync: jest.fn(),
  removeStorageSync: jest.fn(),
  showToast: jest.fn(),
  showLoading: jest.fn(),
  hideLoading: jest.fn(),
  showModal: jest.fn(() => Promise.resolve({ confirm: false })),
  navigateTo: jest.fn(),
  redirectTo: jest.fn(),
  switchTab: jest.fn(),
  navigateBack: jest.fn(),
}

global.wx = mockWx

module.exports = { mockWx, mockDb, mockCommand, createMockCollection, createMockDb }
