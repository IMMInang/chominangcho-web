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

let mouseTimer;
document.body.style.cursor = "default";

document.addEventListener("mousemove", () => {
  clearTimeout(mouseTimer);
  document.body.style.cursor = "default";
  mouseTimer = setTimeout(() => {
    document.body.style.cursor = "none";
  }, 2000); // 2초 동안 마우스 움직임 없으면 커서 숨김
});

function updateSelectionVisibility() {
  const viewportHeight = window.innerHeight;
  const threshold = viewportHeight * 0.8;

  document.querySelectorAll('.stone').forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top > threshold) {
      el.classList.add('no-selection');
    } else {
      el.classList.remove('no-selection');
    }
  });
}

function selectAllText() {
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(document.body);
  selection.removeAllRanges();
  selection.addRange(range);
}

window.addEventListener('load', () => {
  let scrollSpeed   = 1;
  const typingDelay = 30;   // 글자 하나당 ms
  const bgFactor    = 0.3;
  const stoneFactor = 0.5;  // stone이 천천히 따라오게 조절* 여기 수정하기~~!!
  const catchUpSpeed = 8;   // 타이핑 끝난 뒤 따라잡는 스크롤 속도(px/프레임)
  const holdMs       = 2000; // 화면이 꽉 찬 뒤 리셋 전까지 보여주는 시간

  setTimeout(selectAllText, 100);

  const bg = document.querySelector('.background-text');
  const paragraph = bg?.querySelector('p');
  if (!paragraph) {
    console.error("`.background-text p`를 찾을 수 없습니다.");
    return;
  }

  const chars = wrapCharacters(paragraph);
  const lastChar = chars[chars.length - 1];

  // 글자 표시: 타이머 6만 개 대신 animate 안에서 시간 기준으로 한 번에 처리
  let revealed = 0;
  const startTime = performance.now();
  function revealUpTo(now) {
    const target = Math.min(chars.length, Math.floor((now - startTime) / typingDelay));
    while (revealed < target) {
      chars[revealed].classList.add('visible');
      revealed++;
    }
  }

  let bgOffset = 0;
  let stoneOffset = 0;

  document.querySelectorAll('*').forEach(el => {
    el.style.userSelect = 'text';
  });

  bg.style.willChange = 'transform';
  const stones = document.querySelectorAll('.stone');
  stones.forEach(el => el.style.willChange = 'transform');

  let prevY = window.scrollY;
  let endAt = null; // 화면이 꽉 찬 시점

  function animate(now) {
    revealUpTo(now);
    const typingDone = revealed >= chars.length;

    // 1) 기본 스크롤
    window.scrollBy(0, scrollSpeed);

    // 2) 오프셋 누적
    bgOffset    += scrollSpeed * bgFactor;
    stoneOffset += scrollSpeed * stoneFactor;

    // 3) 배경 텍스트 패럴랙스
    bg.style.transform = `translateY(${bgOffset}px)`;

    // 4) stone bobbing
    const cycle = stoneOffset % 11;
    const bob   = cycle < 7 ? -cycle : cycle - 6;
    stones.forEach(el => {
      el.style.transform = `translateY(${stoneOffset + bob}px)`;
    });

    updateSelectionVisibility();

    if (!typingDone) {
      // 5) 타이핑 중: 마지막 글자를 화면 1/3 지점에 유지
      if (revealed > 0) {
        const top  = chars[revealed - 1].getBoundingClientRect().top;
        const diff = top - window.innerHeight / 3;
        window.scrollBy(0, Math.max(-scrollSpeed, Math.min(10, diff * 0.2)));
      }
    } else if (endAt === null) {
      // 6) 타이핑 끝: 마지막 글자가 화면 바닥에 닿을 때까지 빠르게 내림
      window.scrollBy(0, catchUpSpeed);

      const lastBottom = lastChar.getBoundingClientRect().bottom;
      const filled   = lastBottom <= window.innerHeight;               // 마지막 글자가 화면 안에 들어옴
      const stuck    = Math.abs(window.scrollY - prevY) < 0.5;         // 더 못 내려가는 경우 안전장치
      if (filled || stuck) endAt = now;
    } else if (now - endAt > holdMs) {
      // 7) 잠깐 보여준 뒤 리셋
      location.reload();
      return;
    }

    prevY = window.scrollY;
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
});
