import { Capacitor } from '@capacitor/core'
import {
  AdMob,
  AdmobConsentStatus,
  InterstitialAdPluginEvents,
  MaxAdContentRating,
  RewardAdPluginEvents,
} from '@capacitor-community/admob'
import {
  AD_FREE_REWARD_MS,
  TOUCH_QUIET_MAX_WAIT_MS,
  touchQuietRemaining,
  adIsFresh,
  dayKey,
  interstitialAllowed,
  returnedFromDirections,
} from '@/utils/adPolicy.js'

// 광고 구성 (2026-12-07 개편): 하단 상시 배너를 없앴다.
// 배너가 시트 손잡이·목록·길찾기 버튼과 같은 엄지 영역에 붙어 있어 오탭(무효 트래픽) 위험이 컸다.
// 지금은 사용자의 작업이 끝난 시점에만, 드물게 전면 광고를 띄운다.
//  1) 음수대 등록 완료 직후
//  2) 길찾기로 나갔다가 돌아온 직후 (기본 꺼짐, 아래 RETURN_AD_ENABLED 참고)
//  3) 사용자가 직접 고른 보상형 광고 → 24시간 전면 광고 없음
const TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712'
const TEST_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917'
// 운영 단위 ID. .env 의 VITE_ADMOB_INTERSTITIAL_ID / VITE_ADMOB_REWARDED_ID 로 덮어쓸 수 있다.
const PRODUCTION_INTERSTITIAL_ID = 'ca-app-pub-9017259597860535/5484541095'
const PRODUCTION_REWARDED_ID = 'ca-app-pub-9017259597860535/9671198110'

const isAndroidApp = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
const liveAdsEnabled = import.meta.env.VITE_ADMOB_LIVE !== 'false'
const testAdsEnabled = import.meta.env.DEV || import.meta.env.VITE_ADMOB_TEST === 'true'

const pickAdId = (configured, production, test) => {
  if (testAdsEnabled) return test
  return liveAdsEnabled ? (configured?.trim() || production) : ''
}
const interstitialId = pickAdId(
  import.meta.env.VITE_ADMOB_INTERSTITIAL_ID, PRODUCTION_INTERSTITIAL_ID, TEST_INTERSTITIAL_ID,
)
const rewardedId = pickAdId(
  import.meta.env.VITE_ADMOB_REWARDED_ID, PRODUCTION_REWARDED_ID, TEST_REWARDED_ID,
)

// 앱이 다시 앞으로 올 때 띄우는 광고는 AdMob 에서 "앱 오프닝" 형식이 정석이고,
// 일반 전면 광고로 띄우면 "예상치 못한 전면 광고"로 해석될 여지가 있다.
// 이 플러그인(6.x)은 앱 오프닝 형식이 없어서, 정책을 확인하고 직접 켜기 전까지는 꺼 둔다.
const RETURN_AD_ENABLED = testAdsEnabled || import.meta.env.VITE_ADMOB_RETURN_AD === 'true'

// 광고 재개 (2026-12-04). 2026-11-03 ~ 12-04 동안 AdMob 계정이 무효 트래픽으로 정지돼
// 광고 요청 자체를 끊어 뒀다. 12-04 에 AdSense 폴리시 센터가 "No current issues" 로 바뀌고
// AdMob 콘솔도 리다이렉트 없이 열리는 것을 확인한 뒤 되살렸다(UMP 동의 메시지 1건 활성 확인).
// ⚠️ 추가 위반이면 영구 정지다. 실광고 빌드에서 광고를 절대 탭하지 말 것 — 테스터에게도 같은 안내가 필요하다.
// 이 앱은 프로덕션 전용이라 실 ID 를 쓴다. 테스트 트랙 앱은 광고를 아예 띄우지 않는 것이 규칙이다.
// 이 앱의 OTA 번들은 Cloudflare Pages(share-water-ota.pages.dev)에 있다. 배포는
// .github/workflows/deploy-ota.yml 이 main 푸시마다 대신 해준다(CLOUDFLARE_API_TOKEN
// 시크릿 사용). 로컬에서 `npm run ota:deploy` 를 돌릴 필요는 없다.
const ADS_ENABLED = true
const adsEnabled = ADS_ENABLED && Boolean(interstitialId || rewardedId)

const LAST_INTERSTITIAL_KEY = 'share-water-last-interstitial-at'
const INTERSTITIAL_DAY_KEY = 'share-water-interstitial-day'
const LAUNCH_COUNT_KEY = 'share-water-launch-count'
const AD_FREE_UNTIL_KEY = 'share-water-ad-free-until'

const readNumber = (key) => Number(localStorage.getItem(key)) || 0
const readShownDay = () => {
  const [shownDay = '', count] = (localStorage.getItem(INTERSTITIAL_DAY_KEY) || '').split(':')
  return { shownDay, shownCount: Number(count) || 0 }
}

const launchCount = readNumber(LAUNCH_COUNT_KEY) + 1
if (isAndroidApp) localStorage.setItem(LAUNCH_COUNT_KEY, String(launchCount))

let initializing = null
let adsReady = false
let interstitialLoadedAt = 0
let interstitialLoading = false
let interstitialShowing = false
let directionsLaunchedAt = 0
let hiddenAt = 0
let rewardBusy = false
let rewardEarned = false
let settleReward = null

const interstitialEligible = () => (
  Boolean(interstitialId) && adsReady && !interstitialShowing && !rewardBusy
  && interstitialAllowed({
    now: Date.now(),
    launchCount,
    lastShownAt: readNumber(LAST_INTERSTITIAL_KEY),
    adFreeUntil: readNumber(AD_FREE_UNTIL_KEY),
    ...readShownDay(),
  })
)

const interstitialIsFresh = () => adIsFresh({ now: Date.now(), loadedAt: interstitialLoadedAt })

// 띄울 가능성이 생긴 시점(등록 창을 열 때, 길찾기를 누를 때)에만 미리 불러 둔다.
// 실패해도 바로 다시 요청하지 않는다. 다음 기회에 한 번 더 시도할 뿐이다.
export const preloadInterstitial = async () => {
  if (!interstitialEligible() || interstitialLoading || interstitialIsFresh()) return
  interstitialLoading = true
  try {
    await AdMob.prepareInterstitial({ adId: interstitialId, isTesting: testAdsEnabled })
    interstitialLoadedAt = Date.now()
  } catch {
    interstitialLoadedAt = 0
  } finally {
    interstitialLoading = false
  }
}

// 오클릭 방지 게이트용 입력 추적. 화면에 닿아 있는 손가락 수와 마지막 입력 시각을 기록한다.
let activeTouches = 0
let lastActivityAt = 0
if (isAndroidApp) {
  const onTouch = (event) => {
    activeTouches = event.touches.length
    lastActivityAt = Date.now()
  }
  const onActivity = () => { lastActivityAt = Date.now() }
  const options = { capture: true, passive: true }
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    window.addEventListener(type, onTouch, options)
  }
  window.addEventListener('keydown', onActivity, options)
  // 앱으로 막 돌아온 순간도 입력으로 본다. 앱 전환 직후의 탭이 광고에 꽂히지 않게 한다.
  document.addEventListener('visibilitychange', () => {
    activeTouches = 0
    onActivity()
  })
}

// 손가락이 모두 떨어지고 800ms 조용해지면 true. 제한 시간 안에 조용해지지 않으면 false.
const waitForTouchQuiet = async () => {
  const deadline = Date.now() + TOUCH_QUIET_MAX_WAIT_MS
  for (;;) {
    const now = Date.now()
    const remaining = touchQuietRemaining({ now, activeTouches, lastActivityAt })
    if (remaining === 0) return true
    if (now >= deadline) return false
    await new Promise((resolve) => setTimeout(resolve, Math.min(remaining, 100, deadline - now) || 1))
  }
}

let interstitialQueued = false

// 전면 광고는 반드시 이 함수로만 띄운다. 탭 핸들러에서 곧바로 띄우지 않고,
// 게이트를 통과한 뒤 조건을 다시 확인한다(기다리는 사이 앱이 가려졌을 수 있다).
const showInterstitial = async () => {
  if (interstitialQueued || !interstitialEligible() || !interstitialIsFresh()) return false
  interstitialQueued = true
  try {
    if (!(await waitForTouchQuiet())) return false
  } finally {
    interstitialQueued = false
  }
  if (document.hidden || !interstitialEligible() || !interstitialIsFresh()) return false

  const now = Date.now()
  const { shownDay, shownCount } = readShownDay()
  const today = dayKey(now)
  interstitialLoadedAt = 0
  interstitialShowing = true
  localStorage.setItem(LAST_INTERSTITIAL_KEY, String(now))
  localStorage.setItem(INTERSTITIAL_DAY_KEY, `${today}:${shownDay === today ? shownCount + 1 : 1}`)
  try {
    await AdMob.showInterstitial()
    return true
  } catch {
    interstitialShowing = false
    return false
  }
}

// 음수대 등록이 끝나 결과 화면으로 넘어가는 순간에 호출한다.
export const showInterstitialAfterWaterAdded = () => showInterstitial()

// 길찾기 버튼으로 외부 지도 앱을 열기 직전에 호출한다.
export const noteDirectionsLaunched = () => {
  if (!RETURN_AD_ENABLED) return
  directionsLaunchedAt = Date.now()
  void preloadInterstitial()
}

const watchDirectionsReturn = () => {
  document.addEventListener('visibilitychange', () => {
    const now = Date.now()
    if (document.hidden) {
      hiddenAt = now
      return
    }
    const launchedAt = directionsLaunchedAt
    directionsLaunchedAt = 0
    if (returnedFromDirections({ now, launchedAt, hiddenAt })) void showInterstitial()
  })
}

export const adFreeUntil = () => readNumber(AD_FREE_UNTIL_KEY)

const grantAdFree = () => {
  localStorage.setItem(AD_FREE_UNTIL_KEY, String(Date.now() + AD_FREE_REWARD_MS))
}

// 사용자가 직접 고른 보상형 광고. 끝까지 보면 24시간 동안 전면 광고를 띄우지 않는다.
// 결과: 'rewarded'(끝까지 봄) · 'gifted'(광고를 못 불러와 그냥 지급) · 'dismissed'(중간에 닫음) · 'unavailable'
// 시청 보상은 Rewarded 콜백에서만 지급한다. 광고를 불러오지 못한 것은 사용자 잘못이 아니므로
// 다시 누르게 만들지 않고 보상을 그냥 준다.
export const watchRewardedForAdFree = async () => {
  if (!rewardedId || !adsReady || rewardBusy || interstitialShowing) return 'unavailable'
  rewardBusy = true
  rewardEarned = false
  try {
    try {
      await AdMob.prepareRewardVideoAd({ adId: rewardedId, isTesting: testAdsEnabled })
    } catch {
      grantAdFree()
      return 'gifted'
    }
    // showRewardVideoAd 의 Promise 는 보상 없이 닫으면 끝나지 않을 수 있어 이벤트로 결과를 받는다.
    const closed = new Promise((resolve) => { settleReward = resolve })
    AdMob.showRewardVideoAd().catch(() => settleReward?.('failed'))
    const outcome = await closed
    if (outcome === 'failed') {
      grantAdFree()
      return 'gifted'
    }
    return outcome
  } catch {
    return 'unavailable'
  } finally {
    settleReward = null
    rewardBusy = false
  }
}

const setUp = async () => {
  await AdMob.initialize({
    initializeForTesting: testAdsEnabled,
    maxAdContentRating: MaxAdContentRating.General,
  })

  // 동의 메시지가 설정되지 않은 계정에서는 requestConsentInfo()가 예외를 던진다.
  // 동의 조회 실패가 광고 요청 자체를 막지 않도록 분리해서 처리한다.
  let consentInfo = null
  try {
    consentInfo = await AdMob.requestConsentInfo()
    if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
      consentInfo = await AdMob.showConsentForm()
    }
  } catch (error) {
    console.warn('[admob] 동의 정보 조회 실패, 광고 요청은 계속합니다:', error)
  }
  if (consentInfo && consentInfo.status === AdmobConsentStatus.REQUIRED) return

  await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => { interstitialShowing = false })
  await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => { interstitialShowing = false })
  await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
    rewardEarned = true
    grantAdFree()
  })
  await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => settleReward?.(rewardEarned ? 'rewarded' : 'dismissed'))
  await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => settleReward?.('failed'))

  if (RETURN_AD_ENABLED) watchDirectionsReturn()
  adsReady = true
}

// 보상형 광고 버튼을 보여 줄 수 있는지를 돌려준다.
// 전면 광고가 없는 구성에서는 "전면 광고 끄기" 보상이 의미가 없으므로 버튼도 숨긴다.
export const initializeAdMob = async () => {
  if (!isAndroidApp || !adsEnabled) return { rewardedOffer: false }

  initializing ||= setUp().catch(() => {})
  await initializing
  return { rewardedOffer: adsReady && Boolean(rewardedId && interstitialId) }
}
