const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

const collections = [
  'users',
  'personal_records',
  'categories',
  'share_books',
  'share_records',
  'settlements',
  'project_books',
  'project_records',
  'voice_templates',
]

exports.main = async (event, context) => {
  const results = []
  for (const name of collections) {
    try {
      await db.createCollection(name)
      results.push({ name, status: 'created' })
    } catch (e) {
      if (e.message && e.message.includes('already exists')) {
        results.push({ name, status: 'already_exists' })
      } else {
        results.push({ name, status: 'error', message: e.message })
      }
    }
  }
  return { code: 0, data: results }
}
