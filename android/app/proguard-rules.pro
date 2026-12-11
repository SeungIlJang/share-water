# ============================================================================
# 모두의 음수대 — R8 keep 규칙
#
# 2026-12-11 작성. Play 가 번들 14 에 "DEX code optimization is below our
# threshold · Obfuscation 0% · Fix by Feb 2027" 를 걸어서 release 에
# minifyEnabled 를 켰다(android/app/build.gradle).
#
# 기준은 모두의 화장실 android/app/proguard-rules.pro 다. 화장실은 2026-10-08 에
# 같은 세트로 번들 18 을 출시했고, 그 번들에는 이 경고가 없다(2026-12-11 Play 확인).
# 아래 §2 capgo 블록만 화장실에 없는 추가분이다.
#
# ⚠️ 이 앱의 자바 코드는 MainActivity 한 개뿐이고 로직은 전부 웹(JS)이다.
#    그래서 R8 이 깨뜨릴 수 있는 건 사실상 "리플렉션으로 도달하는 Capacitor
#    플러그인" 하나뿐이다. 그리고 그건 컴파일이 아니라 런타임에만 드러난다.
#    릴리스 빌드를 실기기에 깔아 아래를 반드시 확인할 것:
#      ① 앱 시작(흰 화면 아님)  ② 위치 권한 요청 → 현재 위치
#      ③ 지도·주변 검색  ④ 공유  ⑤ 전면/보상형 광고  ⑥ capgo OTA 수신
# ============================================================================


# ----------------------------------------------------------------------------
# §1 Capacitor — 플러그인과 브리지 메서드를 런타임에 찾는다
#
# ⚠️ -keepattributes 줄을 지우면 안 된다. 화장실에서 이것 때문에 사고가 났다
#    (커밋 6a55e8a "fix: preserve Capacitor permissions under R8").
#    @CapacitorPlugin(permissions = ...) 의 어노테이션 '값'이 R8 에 날아가서
#    권한 요청이 동작하지 않았다. 음수대는 위치 권한이 핵심 기능이라 더 치명적이다.
#    tests/proguard-rules.test.mjs 가 이 두 줄을 지키고 있다.
# ----------------------------------------------------------------------------
-keepattributes RuntimeVisibleAnnotations,RuntimeInvisibleAnnotations,AnnotationDefault
-keep @interface com.getcapacitor.annotation.**
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keep @com.getcapacitor.annotation.NativePlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
}

# WebView 에 노출되는 JS 브리지 인터페이스.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}


# ----------------------------------------------------------------------------
# §2 @capgo/capacitor-updater (OTA) — 플러그인이 규칙을 주는데 연결이 안 돼 있다
#
# 이 플러그인은 android/proguard-rules.pro 를 갖고 있지만 그걸
# consumerProguardFiles 로 노출하지 않는다. android/build.gradle:33 의
# proguardFiles 는 '라이브러리 자체를 minify 할 때' 쓰이는 설정이라 앱 빌드에는
# 적용되지 않는다. (비교: @capacitor/android 는
# capacitor/build.gradle:51 에 consumerProguardFiles 가 있어 자동 적용된다.)
# 그래서 플러그인 저장소의 규칙을 여기 복사해 둔다.
#
# 출처: node_modules/@capgo/capacitor-updater/android/proguard-rules.pro
# 플러그인 버전을 올릴 때 원본이 바뀌었는지 비교할 것.
#
# 화장실에는 이 블록이 없다 — autoUpdate:false 라 지금은 안 터진 것으로 보이고,
# 운에 맡기는 상태다. 여기서는 넣는다(추가 keep 은 기능상 안전한 방향이고,
# 클래스 수십 개라 난독화율에 사실상 영향이 없다).
# ----------------------------------------------------------------------------
-keep class ee.forgr.capacitor_updater.** { *; }
-keep class com.getcapacitor.Bridge {
    com.getcapacitor.MessageHandler msgHandler;
}
-keep class com.getcapacitor.MessageHandler { *; }
-keep class com.getcapacitor.PluginCall {
    <init>(com.getcapacitor.MessageHandler, java.lang.String, java.lang.String, java.lang.String, com.getcapacitor.JSObject);
}
-keep class * implements com.getcapacitor.PluginHandle {
    public void invoke(java.lang.String, com.getcapacitor.PluginCall);
}


# ----------------------------------------------------------------------------
# §3 Google Mobile Ads / UMP
#
# SDK 가 자체 consumer 규칙을 제공하므로 클래스 keep 은 불필요하다.
# 플러그인이 리플렉션으로 건드릴 수 있는 Parcelable CREATOR 와 enum API 만 남긴다.
# ----------------------------------------------------------------------------
-keepclassmembers class * implements android.os.Parcelable {
    public static final ** CREATOR;
}
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}


# ----------------------------------------------------------------------------
# §4 크래시 스택 가독성
#
# 줄 번호를 남겨 둬야 난독화된 스택 트레이스를 읽을 수 있다. 클래스·메서드 이름은
# 그대로 난독화되므로 Play 의 난독화율에는 영향이 없다.
# 매핑 파일: android/app/build/outputs/mapping/release/mapping.txt
# → AAB 업로드 시 Play 가 자동으로 함께 올린다. 수동 업로드가 필요하면
#   Play Console → 해당 번들 → Downloads → "Upload deobfuscation file".
# ----------------------------------------------------------------------------
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
