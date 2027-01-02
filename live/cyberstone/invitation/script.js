// ✅ 전역 상태 변수
let typingStarted = false;
let typingDone = false;
let stoneSelected = false;
let initialized = false; // ✅ 중복 실행 방지 플래그

// ✅ 모바일 환경 감지
const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

// 텍스트의 각 문자를 span 태그로 감싸는 함수
function wrapCharacters(element) {
  const originalHTML = element.innerHTML;
  let newHTML = '';
  let charIndex = 0;
  const regex = /(<[^>]*>)|([^<]+)/g;
  let match;

  while ((match = regex.exec(originalHTML)) !== null) {
    if (match[1]) {
      newHTML += match[1];
    } else {
      [...match[2]].forEach(ch => {
        if (ch.trim() === '' && ch !== '\n') {
          newHTML += ch;
        } else {
          newHTML += `<span class="char" data-index="${charIndex}">${ch}</span>`;
          charIndex++;
        }
      });
    }
  }

  element.innerHTML = newHTML;
  return element.querySelectorAll('.char');
}

// ✅✅ 개선된 stone 선택 함수
function selectStoneText() {
  console.log('⚡ selectStoneText 함수 실행');
  const stoneElements = document.querySelectorAll('.stone');
  if (stoneElements.length === 0) {
    console.warn('선택할 stone 요소가 없습니다');
    return;
  }
  
  console.log(`${stoneElements.length}개의 stone 요소 발견`);
  
  // 모든 stone 요소에 대해 처리
  stoneElements.forEach(stone => {
    // 직접적인 스타일 적용으로 확실하게 선택 가능하게 함
    stone.style.userSelect = 'text';
    stone.style.webkitUserSelect = 'text';
    stone.style.MozUserSelect = 'text';
    stone.style.msUserSelect = 'text';
    stone.style.cursor = 'text';
    
    // 시각적 하이라이트 추가
    stone.style.backgroundColor = 'rgba(100, 100, 255, 0.2)';
    
    try {
      // 즉시 실행과 지연 실행 모두 시도 (안정성 향상)
      applySelection(stone);
      
      // 약간 지연 후 다시 시도 (안정성 향상)
      setTimeout(() => {
        applySelection(stone);
      }, 300);
    } catch (e) {
      console.warn('Stone 선택 실패:', e);
    }
  });
  
  // 실제 선택 적용 함수
  function applySelection(stone) {
    // 요소가 보이는지 확인
    if (isElementVisible(stone)) {
      try {
        // 기존 선택 제거
        const selection = window.getSelection();
        selection.removeAllRanges();
        
        // 새 범위 생성 및 적용
        const range = document.createRange();
        range.selectNodeContents(stone);
        selection.addRange(range);
        
        // 선택 유지를 위한 속성 설정
        document.body.classList.add('selection-in-progress');
        
        console.log('stone 선택 성공:', stone.textContent);
      } catch (e) {
        console.warn('Stone 선택 실패:', e);
      }
    }
  }
  
  // 요소 가시성 확인 함수
  function isElementVisible(el) {
    const rect = el.getBoundingClientRect();
    return (
      rect.width > 0 &&
      rect.height > 0 &&
      rect.top < window.innerHeight &&
      rect.left < window.innerWidth &&
      getComputedStyle(el).visibility !== 'hidden' &&
      getComputedStyle(el).display !== 'none'
    );
  }
}

// 문자를 순차적으로 보이게 하여 타이핑 효과 생성
function revealCharacters(chars, delayPerChar = 90, onComplete) {
  typingStarted = true; // 타이핑 시작 플래그 설정

  const stoneBg = document.getElementById('stoneBg');
  if (stoneBg) stoneBg.classList.add('visible'); // 배경 요소 가시성 설정

  chars.forEach((char, i) => {
    setTimeout(() => {
      char.classList.add('visible'); // 문자를 보이게 함

      if ("stone".includes(char.textContent)) {
        char.classList.add('stone-highlight');
      }
      // stoneSelected 플래그가 아직 false이고 현재 문자가 'r'인 경우
      // 다음에 오는 형제 요소가 'A' 태그이면서 'stone' 클래스를 가지고 있는지 확인
      if (!stoneSelected && char.textContent === 'r') {
        const next = char.nextElementSibling;
  if (next && next.tagName === 'A' && next.classList.contains('stone')) {
    stoneSelected = true;


    // ✅ stone을 이제 보이게 한다
    next.style.visibility = 'visible';

    // ✅ 자연스럽게 선택하는 기능 추가 (원래 있던 selectStoneText 호출)
    setTimeout(() => {
      selectStoneText();
    }, 200); // 자연스러운 딜레이
    
      } 
    }

      // 마지막 문자가 처리되면 onComplete 콜백 함수 실행
      if (i === chars.length - 1 && typeof onComplete === 'function') {
        onComplete();
      }
    }, delayPerChar * i); // 각 문자별 지연 시간 계산
  });
}

// ✅✅ Stone 애니메이션 종료 및 클릭/터치 이벤트 추가 함수
function returnStoneToOriginal() {
  console.log('🌀 returnStoneToOriginal 호출됨');
  typingDone = true; // 타이핑 완료 플래그 설정

  // additional-text 컨테이너를 숨김
  const container = document.getElementById('additional-text');
  if (container) container.style.display = 'none';

  // 모든 stone 요소에 대해 처리
  document.querySelectorAll('.stone').forEach(el => {
    // 애니메이션 설정 (원래 위치로 부드럽게 이동)
    el.style.transition = 'transform 1.5s ease-out';
    // ✅ 돌아오는 위치를 변경합니다.
    el.style.transform = 'translateY(0)';
    el.classList.add('masked'); // 추가 클래스 (필요하다면)
    
    // ✅✅ 드래그 가능함을 시각적으로 표시
    el.title = "touch me!"; // 드래그 가능함을 시각적으로 표시
    
    // 드래그 기능 추가
    el.setAttribute('draggable', 'true');
    
    // CSS 속성 명시적으로 설정
    el.style.userSelect = 'text';
    el.style.webkitUserSelect = 'text';
    el.style.MozUserSelect = 'text';
    el.style.msUserSelect = 'text';
    el.style.cursor = 'text';

    // ✅✅ Stone 클릭/터치 이벤트 핸들러 추가
    el.addEventListener('click', (e) => { // 클릭 이벤트
      e.stopPropagation(); // 이벤트 전파 중지
      handleStoneInteractionLogic(el, e.type); // 핵심 로직 호출
    }, { once: true }); // 한 번만 실행

    el.addEventListener('touchend', (e) => { // 터치 종료 이벤트
      e.preventDefault(); // 기본 동작 방지 (스크롤 등)
      e.stopPropagation(); // 이벤트 전파 중지
      handleStoneInteractionLogic(el, e.type); // 핵심 로직 호출
    }, { once: true }); // 한 번만 실행
  });

  // 페이지를 맨 위로 스크롤 (선택 사항)
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ✅✅ Stone 클릭/터치 상호작용의 핵심 로직 함수
function handleStoneInteractionLogic(el, eventType) {
  console.log(`✅ stone ${eventType}ed`); // 이벤트 타입 로깅

  // 이미 클릭/터치된 상태면 중복 실행 방지
  // { once: true } 옵션을 사용했으므로 이 플래그는 주로 로직 실행 중 중복 방지용
  if (el.dataset.clicked) return;
  el.dataset.clicked = 'true'; // 처리 시작 표시

  // 컨텐츠 요소 찾기 (숨겨진 텍스트가 있는 곳)
  const contentElement = document.getElementById('additional-text-content');
  // 텍스트를 표시할 컨테이너 요소 찾기
  const container = document.getElementById('additional-text');

  if (!contentElement || !container) {
    console.error('필요한 요소를 찾을 수 없습니다: #additional-text-content 또는 #additional-text');
    // 처리 상태 해제 (다시 클릭/터치 가능하도록)
    delete el.dataset.clicked;
    return;
  }

  // 컨텐츠 추출
  const content = contentElement.textContent;
  console.log(`컨텐츠 길이: ${content.length} 글자`);

  // 컨테이너 표시 설정
  container.style.display = 'block';
  container.innerHTML = ''; // 컨테이너 내용을 비움 (이전 내용 제거)
  container.style.maxHeight = '40vh'; // 컨테이너 최대 높이 설정
  container.style.overflow = 'auto'; // 내용이 넘칠 경우 스크롤바 표시
  container.style.position = 'relative'; // 포지션 설정
  container.style.top = '-70px'; // additional-text 컨테이너 위치를 70px 위로 올림

  // 커스텀 선택 스타일 추가 (CSS) - 중복 추가 방지 로직 추가
  const dynamicStyleId = 'dynamic-app-styles'; // 스타일 ID
if (!document.getElementById(dynamicStyleId)) {
  const customStyle = document.createElement('style');
  customStyle.id = dynamicStyleId;
  customStyle.textContent = `
    /* Stone 요소 자체의 선택 스타일 */
    .stone { 
      user-select: text !important; 
      -webkit-user-select: text !important; 
      -moz-user-select: text !important; 
      -ms-user-select: text !important; 
      cursor: text !important;
      background-color: rgba(100, 100, 255, 0.1);
      padding: 0 3px;
      border-radius: 2px;
    }

    .stone::selection { 
      background: rgba(100, 100, 255, 0.3) !important; 
      color: white !important; 
    }

    /* 추가 텍스트 컨테이너 내부 텍스트의 선택 스타일 */
    #additional-text::selection { 
      background-color: rgba(100, 100, 255, 0.3); 
      color: white; 
    }

    /* ✅ 모바일 기기에서 커서 숨김 방지 */
    .mobile-device { 
      cursor: auto !important; 
    }
  `;
  document.head.appendChild(customStyle);
  console.log('동적 스타일 태그 추가됨');
}


  // 텍스트를 담을 <p> 요소 생성
  const p = document.createElement('p');
  // 스타일 설정
  p.style.fontSize = '11px';
  p.style.lineHeight = '1.4';
  p.style.whiteSpace = 'pre-wrap'; // 줄바꿈 및 공백 유지
  p.style.margin = '0';
  p.style.padding = '0';
  p.style.outline = 'none'; // 포커스 시 나타나는 테두리 제거

  // ✅✅ 모바일/데스크톱 공통: 텍스트 선택을 허용
  // 드래그 효과를 위해 user-select는 text로 설정
  p.style.userSelect = 'text';
  p.style.webkitUserSelect = 'text';
  p.style.MozUserSelect = 'text';
  p.style.msUserSelect = 'text';

  // ✅✅ 모바일/데스크톱 공통: contenteditable="true" 설정
  // 모바일에서 가상 키보드가 나타날 수 있지만, 드래그 효과를 위해 시도합니다.
  p.setAttribute('contenteditable', 'true'); // <-- 모든 환경에서 contenteditable 활성화
  p.setAttribute('spellcheck', 'false');
  p.setAttribute('autocorrect', 'off');
  console.log(`${isMobile ? '모바일' : '데스크톱'} 환경: contenteditable 활성화`);

  // 사용자가 텍스트를 편집하지 못하도록 이벤트 방지 (contenteditable true 상태에서 필요)
  p.addEventListener('keydown', (e) => { e.preventDefault(); }); // 키 입력 방지
  p.addEventListener('paste', (e) => { e.preventDefault(); }); // 붙여넣기 방지
  p.addEventListener('cut', (e) => { e.preventDefault(); }); // 잘라내기 방지

  // <p> 요소를 컨테이너에 추가
  container.appendChild(p);

  // 스크롤 마커 추가
  const scrollMarker = document.createElement('div');
  scrollMarker.style.height = '1px'; // 높이는 작게
  scrollMarker.style.width = '100%';
  container.appendChild(scrollMarker); // <p> 요소 다음에 추가

  // 개선된 스크롤 함수 (모바일/데스크톱 공통)
  const scrollToActive = () => {
    // 마커 요소가 보이도록 스크롤 (컨테이너의 center에 오도록)
    container.scrollTop = container.scrollHeight; // only inside the invitation, not the page around it
  };

  // 현재까지 처리된 글자 수 추적 변수 (모바일/데스크톱 공통)
  let processedChars = 0;

  // 선택 범위 변수 (모바일/데스크톱 공통)
  let selectionStart = 0;
  let selectionEnd = 0;

  // ✅✅ 선택을 적용하는 함수 (모바일/데스크톱 공통)
  // window.getSelection API는 모바일에서도 동작해야 합니다.
  const performSelect = (start, end) => {
    try {
      const selection = window.getSelection(); // 현재 선택 객체 가져오기
      const range = document.createRange(); // 새로운 범위 생성

      // p 요소에 텍스트 노드가 없을 경우 대비
      // 첫 번째 자식이 텍스트 노드임을 가정
      if (!p.firstChild) {
        console.warn('performSelect: p 요소에 텍스트 노드가 없습니다.');
        return;
      }

      // 범위 시작과 끝 설정 (텍스트 노드 기준 오프셋)
      // 모바일에서 start/end 계산이 데스크톱과 미묘하게 다를 수 있으나,
      // 현재 로직은 텍스트 길이를 기반으로 하므로 일관적일 가능성이 높습니다.
      range.setStart(p.firstChild, start);
      range.setEnd(p.firstChild, end);

      // 기존 선택을 모두 제거하고 새 범위 적용
      selection.removeAllRanges(); // 중요: 이전 선택 제거
      selection.addRange(range); // 새 범위 적용

    } catch (err) {
      console.warn('선택 업데이트 실패:', err);
    }
  };

  // ✅✅ 글자별로 텍스트를 추가하고 애니메이션/선택을 처리하는 함수 (모바일/데스크톱 공통)
  const addNextChar = () => {
    // 모든 글자를 다 처리했으면 종료
    if (processedChars >= content.length) {
      // 애니메이션 완료 후 dataset.clicked 해제 (다시 클릭 가능하게)
      delete el.dataset.clicked;
      return;
    }

    // 현재 글자를 텍스트 노드에 추가
    p.textContent = content.substring(0, processedChars + 1);

    // 선택 범위 업데이트 (최대 100자 선택)
    const selectionLength = Math.min(100, processedChars + 1);
    selectionStart = Math.max(0, processedChars + 1 - selectionLength);
    selectionEnd = processedChars + 1;

    // 스크롤 업데이트 (일정 간격 또는 마지막 글자에서)
    // 2글자마다 스크롤되도록 수정
    if (processedChars % 2 === 0 || processedChars === content.length - 1) {
      scrollToActive();
    }

    // ✅ 선택 실행 (모바일/데스크톱 공통)
    performSelect(selectionStart, selectionEnd);

    // 다음 글자 처리를 위해 processedChars 증가 후 재귀 호출
    processedChars++;
    setTimeout(addNextChar, 70); // 70ms 간격으로 다음 글자 추가 애니메이션
  };

  // 요소에 포커스를 줘서 텍스트 선택이 보이도록 함
  setTimeout(() => {
    p.focus({ preventScroll: true }); // <p> 요소에 포커스 설정 (텍스트 선택 기능 사용 시 필요)
    // 첫 글자 시작
    addNextChar();
  }, 100); // 컨테이너 및 <p> 요소가 DOM에 추가된 후 약간의 지연
}

// 선택 상태를 유지하기 위한 이벤트 핸들러 추가 (body에 설정)
document.addEventListener('mousedown', function(e) {
  // 컨테이너 표시 중인지 확인
  const container = document.getElementById('additional-text');
  if (container && container.style.display === 'block') {
    // 컨테이너 내부 클릭이면 그대로 두고, 외부 클릭이면 이벤트 기본 동작 유지
    if (!container.contains(e.target) && !e.target.closest('.stone')) {
      // 일반 선택 유지 시나리오
    }
  }
  
  // selection-in-progress 클래스가 있으면 선택 유지 처리
  if (document.body.classList.contains('selection-in-progress')) {
    // 클릭된 요소가 stone 요소 또는 그 자식 요소를 포함하는지 확인
    if (e.target.closest('.stone')) {
      // stone 내부 클릭은 이벤트 전파 중지 (선택 유지)
      e.stopPropagation();
    } else {
      // stone 외부 클릭 시 선택 상태 해제 (body 클래스 제거)
      setTimeout(() => {
        window.getSelection().removeAllRanges();
        document.body.classList.remove('selection-in-progress');
        console.log('stone 외부 클릭: selection-in-progress 클래스 제거');
      }, 10);
    }
  }
}, true);

// 초기화 함수 정의 (모바일 감지 및 설정 로직 추가됨)
function initPage() {
  // 이미 초기화되었으면 함수 실행 중지
  if (initialized) return;
  initialized = true; // 초기화 플래그 설정

  // ✅✅ stone 요소에 대한 기본 스타일 설정
  document.querySelectorAll('.stone').forEach(el => {
    el.style.userSelect = 'text';
    el.style.webkitUserSelect = 'text';
    el.style.MozUserSelect = 'text';
    el.style.msUserSelect = 'text';
    el.style.cursor = 'text';
    
    // 드래그 가능함을 시각적으로 표시
    el.title = "touch me!";

    //selectStoneText(); // stone 텍스트 자동 선택 함수 호출
  });

  // ✅✅ 모바일 환경 감지 및 설정 추가
  if (isMobile) {
    console.log('모바일 환경 감지됨: body에 mobile-device 클래스 추가');
    // body 요소에 클래스 추가 (CSS에서 활용)
    document.body.classList.add('mobile-device');
    document.body.style.cursor = 'auto'; // 모바일에서는 커서 자동으로 설정
  }

  // 필요한 요소들을 찾음
  const video = document.getElementById('introVideo');
  const bg = document.querySelector('.background-text');
  const paragraph = bg?.querySelector('p'); // background-text 내의 <p> 요소

  // <p> 요소를 찾지 못했으면 초기화 중지
  if (!paragraph) {
    console.error('초기화 실패: .background-text 내 <p> 요소를 찾을 수 없습니다.');
    // 초기화 실패 시 모바일 클래스 제거 (필요하다면)
    if (isMobile) {
      document.body.classList.remove('mobile-device');
    }
    return;
  }

  // 타이핑 시작 함수 정의 (비디오 재생 후 또는 즉시 실행)
  const startTyping = () => {
    console.log('📝 타이핑 시작 함수 실행');
    // 비디오 요소가 있으면 제거
    if (video && video.parentNode) video.remove();

    // <p> 요소의 문자를 span으로 감싸고 감싸진 문자 요소들을 가져옴
    const chars = wrapCharacters(paragraph);
    console.log(`타이핑할 문자 ${chars.length}개 감지됨`);

    // 타이핑 애니메이션 시작
    revealCharacters(chars, 90, returnStoneToOriginal); // 각 문자 90ms 지연, 완료 시 returnStoneToOriginal 호출

    // stone 요소에 transform 변경 감지 최적화 (성능)
    document.querySelectorAll('a.stone').forEach(el => {
      el.style.willChange = 'transform';
    });

    // stone 요소의 움직임 애니메이션 변수
    let stoneOffset = 0; // 수직 오프셋
    const animate = () => {
      // 애니메이션 루프 요청
      requestAnimationFrame(animate);

      // 타이핑 중이고 완료되지 않았을 때만 stone 애니메이션 적용
      if (typingStarted && !typingDone) {
        stoneOffset += 1.5; // 수직 오프셋 증가 속도
        const cycle = stoneOffset % 60; // 애니메이션 주기 계산
        const bobY = Math.sin(cycle * 0.1) * 6; // Y축 바운스 효과
        const bobX = Math.cos(cycle * 0.1) * 4; // X축 바운스 효과

        // 모든 stone 요소에 애니메이션 적용
        document.querySelectorAll('.stone').forEach(el => {
          // translate를 사용하여 위치 변경 (원래 transform 값 유지하며 추가 이동)
          el.style.transform = `translate(${bobX}px, ${-50 + stoneOffset + bobY}px)`;
        });
      }
    };

    // 애니메이션 루프 시작
    requestAnimationFrame(animate);
  };

  // 비디오 요소가 없는 경우 바로 타이핑 시작
  if (!video) {
    console.warn('비디오 요소(#introVideo)가 없습니다. 비디오 없이 바로 타이핑 시작합니다.');
    startTyping();
    return;
  }

  // 비디오 요소가 있는 경우 비디오 재생을 시도하고 이벤트 리스너 설정
  video.play().catch(err => {
    console.warn('비디오 자동 재생 실패:', err);
    // 자동 재생 실패 시 사용자 상호작용 필요 또는 바로 타이핑 시작 고려
    // 여기서는 실패 시 바로 타이핑 시작하도록 처리
    startTyping();
  });

  // 비디오 재생이 완료되면 타이핑 시작
  video.addEventListener('ended', () => {
    console.log('🎬 비디오 재생 완료 - 타이핑 시작');
    startTyping();
  });

  // 비디오 재생 중 에러 발생 시 타이핑 시작
  video.addEventListener('error', (err) => {
    console.error('비디오 재생 중 에러 발생:', err);
    startTyping(); // 에러 발생 시에도 타이핑 시작
  });
}

// 페이지의 모든 DOM 내용이 로드된 후 초기화 함수 실행
document.addEventListener('DOMContentLoaded', initPage);