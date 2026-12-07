// 광고 노출 규칙. 네이티브 호출과 분리해 두어 테스트로 고정한다.
// 이 계정은 무효 트래픽으로 한 번 정지된 적이 있어, 규칙을 느슨하게 바꿀 때는 신중해야 한다.

export const INTERSTITIAL_COOLDOWN_MS = 10 * 60 * 1000
export const INTERSTITIAL_DAILY_CAP = 3
// 길찾기로 넘어갔다가 이보다 빨리 돌아오면 길찾기를 실제로 쓴 것이 아니라고 본다.
export const MIN_AWAY_MS = 60 * 1000
// 불러온 전면 광고는 1시간 뒤 만료된다. 여유를 두고 50분까지만 쓴다.
export const AD_MAX_AGE_MS = 50 * 60 * 1000
export const AD_FREE_REWARD_MS = 24 * 60 * 60 * 1000
// 오클릭 방지 게이트: 손가락이 모두 떨어지고 이 시간만큼 조용해야 전면 광고를 띄운다.
// 탭 직후에 바로 띄우면 이어지는 탭이 광고에 꽂혀 무효 트래픽이 된다.
export const TOUCH_QUIET_MS = 800
// 이 시간 안에 조용해지지 않으면 그 기회는 버린다. 한참 뒤에 불쑥 띄우지 않기 위해서다.
export const TOUCH_QUIET_MAX_WAIT_MS = 4000

// 조용해질 때까지 남은 시간(ms). 0 이면 지금 띄워도 된다. 손가락이 닿아 있으면 Infinity.
export const touchQuietRemaining = ({ now, activeTouches, lastActivityAt }) => {
  if (activeTouches > 0) return Infinity
  return Math.max(0, lastActivityAt + TOUCH_QUIET_MS - now)
}

export const dayKey = (now) => {
  const date = new Date(now)
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

// 설치 후 첫 실행, 보상으로 얻은 광고 없는 시간, 쿨다운, 하루 한도를 모두 통과해야 한다.
export const interstitialAllowed = ({
  now,
  launchCount,
  lastShownAt = 0,
  shownDay = '',
  shownCount = 0,
  adFreeUntil = 0,
}) => (
  launchCount > 1
  && now >= adFreeUntil
  && now - lastShownAt >= INTERSTITIAL_COOLDOWN_MS
  && (shownDay !== dayKey(now) || shownCount < INTERSTITIAL_DAILY_CAP)
)

export const adIsFresh = ({ now, loadedAt }) => loadedAt > 0 && now - loadedAt < AD_MAX_AGE_MS

// 길찾기를 누른 뒤 앱이 실제로 가려졌고, 충분히 오래 떠나 있다가 돌아온 경우만 참이다.
export const returnedFromDirections = ({ now, launchedAt, hiddenAt }) => (
  launchedAt > 0 && hiddenAt >= launchedAt && now - hiddenAt >= MIN_AWAY_MS
)
