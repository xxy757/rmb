const SHARE_COVER_IMAGE = '/assets/share-cover.png'

export function getDefaultShareMessage() {
  return {
    title: '家庭记账本 — 轻松记录每一笔收支',
    path: '/pages/record/add/add',
    imageUrl: SHARE_COVER_IMAGE,
  }
}

export function getShareCoverImage() {
  return SHARE_COVER_IMAGE
}
