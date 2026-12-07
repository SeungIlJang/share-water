import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AD_MAX_AGE_MS,
  INTERSTITIAL_COOLDOWN_MS,
  INTERSTITIAL_DAILY_CAP,
  MIN_AWAY_MS,
  TOUCH_QUIET_MS,
  touchQuietRemaining,
  adIsFresh,
  dayKey,
  interstitialAllowed,
  returnedFromDirections,
} from '../src/utils/adPolicy.js'

const now = new Date(2026, 11, 7, 12, 0, 0).getTime()
const base = { now, launchCount: 2, lastShownAt: 0, shownDay: '', shownCount: 0, adFreeUntil: 0 }

test('설치 후 첫 실행에서는 전면 광고를 띄우지 않는다', () => {
  assert.equal(interstitialAllowed({ ...base, launchCount: 1 }), false)
  assert.equal(interstitialAllowed(base), true)
})

test('쿨다운이 지나기 전에는 다시 띄우지 않는다', () => {
  assert.equal(interstitialAllowed({ ...base, lastShownAt: now - INTERSTITIAL_COOLDOWN_MS + 1 }), false)
  assert.equal(interstitialAllowed({ ...base, lastShownAt: now - INTERSTITIAL_COOLDOWN_MS }), true)
})

test('하루 한도를 채우면 다음 날까지 띄우지 않는다', () => {
  const capped = { ...base, shownDay: dayKey(now), shownCount: INTERSTITIAL_DAILY_CAP }
  assert.equal(interstitialAllowed(capped), false)
  assert.equal(interstitialAllowed({ ...capped, shownCount: INTERSTITIAL_DAILY_CAP - 1 }), true)
  assert.equal(interstitialAllowed({ ...capped, now: now + 24 * 60 * 60 * 1000 }), true)
})

test('보상으로 얻은 광고 없는 시간 동안에는 띄우지 않는다', () => {
  assert.equal(interstitialAllowed({ ...base, adFreeUntil: now + 1 }), false)
  assert.equal(interstitialAllowed({ ...base, adFreeUntil: now }), true)
})

test('불러온 광고는 만료 전까지만 쓴다', () => {
  assert.equal(adIsFresh({ now, loadedAt: 0 }), false)
  assert.equal(adIsFresh({ now, loadedAt: now - AD_MAX_AGE_MS + 1 }), true)
  assert.equal(adIsFresh({ now, loadedAt: now - AD_MAX_AGE_MS }), false)
})

test('손가락이 떨어지고 800ms 조용해야 전면 광고를 띄운다', () => {
  assert.equal(touchQuietRemaining({ now, activeTouches: 1, lastActivityAt: 0 }), Infinity)
  assert.equal(touchQuietRemaining({ now, activeTouches: 0, lastActivityAt: now }), TOUCH_QUIET_MS)
  assert.equal(touchQuietRemaining({ now, activeTouches: 0, lastActivityAt: now - TOUCH_QUIET_MS + 1 }), 1)
  assert.equal(touchQuietRemaining({ now, activeTouches: 0, lastActivityAt: now - TOUCH_QUIET_MS }), 0)
})

test('길찾기 복귀는 실제로 떠나 있었을 때만 인정한다', () => {
  const launchedAt = now - 5 * 60 * 1000
  const hiddenAt = launchedAt + 500
  assert.equal(returnedFromDirections({ now, launchedAt, hiddenAt }), true)
  assert.equal(returnedFromDirections({ now, launchedAt: 0, hiddenAt }), false)
  assert.equal(returnedFromDirections({ now, launchedAt, hiddenAt: launchedAt - 1 }), false)
  assert.equal(returnedFromDirections({ now, launchedAt, hiddenAt: now - MIN_AWAY_MS + 1 }), false)
})
