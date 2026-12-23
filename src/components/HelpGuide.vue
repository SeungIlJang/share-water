<script setup>
// 앱 안에서 보는 사용법. 내용은 저장소의 USER_GUIDE.md 를 줄인 것이므로,
// 기능이나 버튼 이름이 바뀌면 두 곳을 함께 고친다.
import { onMounted, ref } from 'vue';

const emit = defineEmits(['close']);
const closeButton = ref(null);

onMounted(() => closeButton.value?.focus());
</script>

<template>
  <div class="guide-backdrop" @click.self="emit('close')" @keydown.esc="emit('close')">
    <section class="guide" role="dialog" aria-modal="true" aria-labelledby="guide-title">
      <header class="guide-header">
        <h2 id="guide-title">💧 모두의 음수대 사용법</h2>
        <button ref="closeButton" class="guide-close" type="button" aria-label="사용법 닫기" @click="emit('close')">×</button>
      </header>

      <div class="guide-body">
        <p class="guide-lead">제목을 누르면 내용이 펼쳐집니다. 첫 번째 항목만 읽어도 바로 쓸 수 있어요.</p>

        <details open>
          <summary>1. 가까운 음수대 찾아가기</summary>
          <ol>
            <li><b>📍 내 주변</b>을 누릅니다. 목록 맨 위가 가장 가까운 음수대입니다.</li>
            <li>목록의 항목이나 지도의 💧 마커를 누르면 <b>말풍선</b>이 열립니다. 주소, 상세 위치, 거리와 도보 시간을 볼 수 있습니다.</li>
            <li>말풍선의 <b>🧭 길찾기</b>를 누르면 네이버 지도의 도보 길찾기가 열립니다.</li>
          </ol>
          <ul>
            <li>결과가 없으면 <b>반경</b>을 2km, 3km로 넓혀 보세요.</li>
            <li><b>📋 주소복사</b>로 주소만 복사할 수도 있습니다.</li>
            <li>말풍선은 지도의 빈 곳을 누르면 닫힙니다.</li>
          </ul>
        </details>

        <details>
          <summary>2. 화면 구성과 마커</summary>
          <ul>
            <li><b>💧 물방울 마커</b>: 음수대 한 곳입니다.</li>
            <li><b>🏞️ 주황 점선 마커</b>: 공원 안에 음수대가 있지만 정확한 좌표가 공개되지 않은 곳입니다. 공원 대표 위치에 찍혀 있으니 도착해서 안내판을 확인하세요.</li>
            <li><b>파란 점</b>: 내 현재 위치입니다.</li>
            <li><b>오른쪽 아래 동그란 버튼</b>: 지도를 내 위치로 옮깁니다.</li>
            <li><b>빨간 GPX 버튼</b>: 왕복 코스를 자동으로 만듭니다.</li>
          </ul>
        </details>

        <details>
          <summary>3. 다른 지역의 음수대 찾기</summary>
          <p><b>지도를 옮기기</b>: 지도를 끌어 옮기고 손을 떼면, 지도 한가운데를 기준으로 다시 검색합니다.</p>
          <p><b>이름으로 검색하기</b>: 검색창에 2글자 이상 입력합니다. 예) 수원, 한강공원, 망원동</p>
          <ul>
            <li><b>📍 장소 결과</b>를 누르면 그곳으로 이동해 주변 음수대를 보여 줍니다.</li>
            <li>아래 목록에는 이름·주소에 검색어가 들어간 음수대가 나옵니다.</li>
            <li>원래대로 돌아가려면 <b>📍 내 주변</b>을 누릅니다.</li>
          </ul>
        </details>

        <details>
          <summary>4. 검색·목록 패널 접고 펼치기</summary>
          <p>패널 맨 위의 <b>손잡이</b>(짧은 가로 막대)를 씁니다.</p>
          <ul>
            <li><b>누르기</b>: 목록을 크게 펼치거나 기본 높이로 되돌립니다.</li>
            <li><b>아래로 쓸기</b>: 패널을 접어 지도를 넓게 봅니다.</li>
            <li><b>위로 쓸기</b>: 접힌 패널을 다시 엽니다.</li>
          </ul>
        </details>

        <details>
          <summary>5. 여러 음수대를 잇는 경로 만들기</summary>
          <ol>
            <li>음수대 말풍선에서 <b>＋ 경로추가</b>를 누릅니다. 마커에 빨간 번호가 붙습니다.</li>
            <li>다음 음수대도 같은 방법으로 추가합니다. 최대 7곳까지 됩니다.</li>
            <li>말풍선을 닫으면 지도 위쪽에 경로 패널이 나타납니다.</li>
          </ol>
          <ul>
            <li><b>경로</b>: 실제 보행로를 따라 경로를 그리고 총 거리와 시간을 보여 줍니다.</li>
            <li><b>길찾기</b>: 고른 순서대로 들르는 길찾기를 네이버 지도에서 엽니다.</li>
            <li><b>GPX</b>: 경로를 GPX 파일로 저장하거나 공유합니다.</li>
            <li><b>초기화</b>: 고른 음수대와 경로를 모두 지웁니다.</li>
          </ul>
          <p class="guide-note">2곳 이상 담긴 상태에서는 말풍선의 길찾기도 경로 전체로 열립니다. 한 곳만 가려면 먼저 초기화를 누르세요.</p>
        </details>

        <details>
          <summary>6. 왕복 코스 자동으로 만들기</summary>
          <ol>
            <li>지도 왼쪽 위의 빨간 <b>GPX</b> 버튼을 누릅니다.</li>
            <li><b>출발점</b>을 고릅니다: 현재 위치 또는 지도 중심</li>
            <li><b>목표 거리</b>를 고릅니다: 3km, 5km, 10km</li>
            <li><b>코스 만들기</b>를 누르면 음수대를 들르는 왕복 코스가 빨간 선으로 그려집니다.</li>
          </ol>
          <ul>
            <li><b>GPX 저장</b>: 운동 시계나 달리기 앱에 불러올 파일로 저장·공유합니다.</li>
            <li><b>다시</b>: 다른 음수대를 들르는 새 코스를 만듭니다.</li>
          </ul>
          <p class="guide-note">실제 보행로를 따르기 때문에 완성 거리는 목표와 조금 다를 수 있습니다.</p>
        </details>

        <details>
          <summary>7. 음수대 직접 등록하기</summary>
          <ol>
            <li>지도를 확대해 음수대가 있는 자리를 찾습니다.</li>
            <li>지도의 <b>빈 곳을 길게 누릅니다</b>.</li>
            <li>이름(필수)과 위치 메모(선택)를 적고 <b>전체 공개로 추가</b>를 누릅니다.</li>
          </ol>
          <ul>
            <li>등록한 이름·위치·메모는 <b>모든 사용자에게 공개</b>됩니다. 개인정보는 적지 마세요.</li>
            <li>실제로 있는 음수대만 등록해 주세요.</li>
            <li>삭제는 목록의 <b>삭제</b> 버튼으로 하며, 등록한 기기에서만 할 수 있습니다.</li>
          </ul>
        </details>

        <details>
          <summary>8. 알아 두면 좋은 점</summary>
          <ul>
            <li>위치 권한을 허용하지 않아도 지도를 옮기거나 검색해서 쓸 수 있습니다.</li>
            <li>음수대 위치는 앱 안에 들어 있어 인터넷이 없어도 검색과 목록을 볼 수 있습니다. 지도 배경, 길찾기, 경로 계산, 등록은 인터넷이 필요합니다.</li>
            <li>현장 상황은 데이터와 다를 수 있습니다. 겨울철에는 동파 방지를 위해 잠가 두는 곳이 많습니다.</li>
            <li>이 앱은 서울·경기·인천의 음수대를 담고 있습니다.</li>
          </ul>
        </details>
      </div>

      <footer class="guide-footer">
        <button class="guide-done" type="button" @click="emit('close')">확인</button>
        <small>지도 오른쪽 위의 <b>사용법</b> 버튼으로 언제든 다시 볼 수 있습니다.</small>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.guide-backdrop { position: fixed; inset: 0; z-index: 9600; display: flex; align-items: center; justify-content: center; padding: max(14px, env(safe-area-inset-top)) 14px max(14px, env(safe-area-inset-bottom)); background: #16333d80; }
.guide { display: flex; flex-direction: column; width: min(460px, 100%); max-height: 100%; border-radius: 16px; background: white; color: #16333d; box-shadow: 0 5px 25px #16333d40; overflow: hidden; }
.guide-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 14px 10px 12px 18px; border-bottom: 1px solid #dcecee; }
.guide-header h2 { margin: 0; font-size: 18px; font-weight: 800; }
.guide-close { width: 44px; height: 44px; border: 0; background: transparent; color: #607b80; font-size: 28px; line-height: 1; }
.guide-body { flex: 1; min-height: 0; overflow-y: auto; padding: 12px 16px; overscroll-behavior: contain; }
.guide-lead { margin: 0 0 10px; color: #52777e; font-size: 13px; }
details { margin-bottom: 8px; border: 1px solid #cce8ed; border-radius: 10px; background: #f4fbfc; }
details[open] { background: white; }
summary { min-height: 44px; padding: 11px 12px; color: #173d44; font-size: 15px; font-weight: 800; cursor: pointer; }
details[open] summary { color: #087f8c; }
details > :not(summary) { margin: 0 12px 10px; }
ol, ul { display: block; padding-left: 20px; list-style: revert; }
li { margin: 5px 0; font-size: 14px; line-height: 1.55; }
p { font-size: 14px; line-height: 1.55; }
b { font-weight: 800; }
.guide-note { padding: 8px 10px; border-radius: 8px; background: #fff8ef; color: #8a4a12; font-size: 13px; }
.guide-footer { display: flex; flex-direction: column; gap: 7px; padding: 12px 16px 14px; border-top: 1px solid #dcecee; }
.guide-done { height: 46px; border: 0; border-radius: 10px; background: #087f8c; color: white; font-size: 15px; font-weight: 800; }
.guide-footer small { color: #607b80; font-size: 11px; text-align: center; }
</style>
