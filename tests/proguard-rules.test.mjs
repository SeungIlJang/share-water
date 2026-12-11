// R8 로 깨질 수 있는 설정을 지키는 회귀 테스트.
//
// 2026-12-11 추가. 모두의 화장실에서 R8 을 켠 직후 @CapacitorPlugin 의
// 어노테이션 값이 날아가 권한 요청이 동작하지 않는 사고가 있었다
// (share-toilet 커밋 6a55e8a "fix: preserve Capacitor permissions under R8").
// 음수대는 위치 권한이 핵심 기능이라 같은 사고가 더 치명적이다.
// 난독화 오류는 컴파일이 아니라 런타임에만 드러나므로 규칙 자체를 테스트로 묶는다.
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'

const rules = await readFile(new URL('../android/app/proguard-rules.pro', import.meta.url), 'utf8')
const gradle = await readFile(new URL('../android/app/build.gradle', import.meta.url), 'utf8')

test('R8 최적화 후에도 Capacitor 어노테이션 값을 보존한다', () => {
  assert.match(rules, /-keepattributes[^\n]*RuntimeVisibleAnnotations/)
  assert.match(rules, /-keepattributes[^\n]*RuntimeInvisibleAnnotations/)
  assert.match(rules, /-keepattributes[^\n]*AnnotationDefault/)
  assert.match(rules, /-keep @interface com\.getcapacitor\.annotation\.\*\*/)
})

test('Capacitor 플러그인과 브리지 메서드를 보존한다', () => {
  assert.match(rules, /-keep @com\.getcapacitor\.annotation\.CapacitorPlugin class \* \{ \*; \}/)
  assert.match(rules, /@com\.getcapacitor\.PluginMethod <methods>;/)
  assert.match(rules, /@android\.webkit\.JavascriptInterface <methods>;/)
})

// capgo 는 규칙 파일을 갖고 있지만 consumerProguardFiles 로 노출하지 않는다.
// 그래서 앱 쪽에 복사해 둔 것이고, 사라지면 OTA 가 조용히 깨질 수 있다.
test('capgo OTA 업데이터를 보존한다', () => {
  assert.match(rules, /-keep class ee\.forgr\.capacitor_updater\.\*\* \{ \*; \}/)
  assert.match(rules, /-keep class com\.getcapacitor\.MessageHandler \{ \*; \}/)
})

test('release 빌드에서 R8 이 켜져 있고 최적화 프리셋을 쓴다', () => {
  assert.match(gradle, /minifyEnabled true/)
  assert.match(gradle, /proguard-android-optimize\.txt/)
})

// Play 프로덕션 라이브가 번들 14 였다. 그 아래로 내려가면 업로드가 거부된다.
test('versionCode 가 Play 에 올라간 번들 번호보다 뒤처지지 않는다', () => {
  const found = gradle.match(/^\s*versionCode\s+(\d+)/m)
  assert.ok(found, 'build.gradle 에서 versionCode 를 찾지 못했다')
  assert.ok(Number(found[1]) >= 15, `versionCode 가 ${found[1]} 이다. Play 라이브가 14 이므로 15 이상이어야 한다`)
})
