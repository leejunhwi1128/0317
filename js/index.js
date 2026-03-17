// ==========================================
// 1. UI 및 유틸리티 기능
// ==========================================

// [메인 배너 슬라이더 자동 전환 로직]
const slides = document.querySelectorAll(".slide"); // 모든 슬라이드 요소를 가져옴
let currentSlide = 0; // 현재 보여지는 슬라이드 번호 기억

function nextSlide() {
  // 현재 슬라이드의 active 클래스를 제거하여 숨김 처리
  slides[currentSlide].classList.remove("active");
  // 다음 슬라이드 번호 계산 (마지막 슬라이드면 다시 0번으로 돌아감)
  currentSlide = (currentSlide + 1) % slides.length;
  // 새로운 슬라이드에 active 클래스를 추가하여 나타나게 함
  slides[currentSlide].classList.add("active");
}
// 5000밀리초(5초)마다 nextSlide 함수를 무한 반복 실행
setInterval(nextSlide, 5000);

// [카카오 API 고화질 썸네일 추출 유틸리티]
function getHighResImageUrl(thumbnailUrl) {
  if (!thumbnailUrl) return ""; // 이미지가 없으면 빈 문자열 반환
  try {
    const urlObj = new URL(thumbnailUrl);
    // URL에 'fname' 이라는 파라미터가 있다면(이게 원본 고화질 주소임) 추출해서 리턴
    if (urlObj.searchParams.has("fname")) {
      return urlObj.searchParams.get("fname");
    }
  } catch (error) {
    console.error("URL 파싱 에러:", error);
  }
  // fname이 없다면 기존 URL에서 사이즈 숫자만 강제로 큰 값으로 교체 (꼼수 방법)
  return thumbnailUrl.replace("R120x174", "R500x500");
}

// ==========================================
// 2. 카카오 도서 API 통신 및 화면 그리기
// ==========================================

// [서버에서 책 데이터 가져오기 (비동기 함수)]
async function fetchBooks(query, size = 8) {
  // API 요청에 보낼 파라미터(검색어, 검색 대상, 가져올 개수) 조립
  const params = new URLSearchParams({ target: "title", query, size });

  // 카카오 서버에 데이터 요청 (await을 사용하여 응답이 올 때까지 기다림)
  const res = await fetch(`https://dapi.kakao.com/v3/search/book?${params}`, {
    // API 사용을 위한 인증키(비밀번호 같은 개념)를 헤더에 담아 전송
    headers: { Authorization: "KakaoAK c8ffc3ab6fd3e90abbd76c604e685526" },
  });

  // 통신에 실패했다면 에러 발생
  if (!res.ok) throw new Error(`HTTP 오류! 상태 코드: ${res.status}`);

  // 응답받은 데이터를 자바스크립트가 이해할 수 있는 JSON 객체로 변환
  const data = await res.json();
  return data.documents || []; // 책 목록(배열)만 반환
}

// [책 데이터 1개를 받아 HTML 카드 형태로 만드는 함수]
function BookCard(book, query) {
  // 데이터가 없을 때를 대비해 기본값 설정 (구조 분해 할당)
  const {
    thumbnail = "",
    title = "제목 없음",
    authors = [],
    contents = "",
  } = book || {};
  const highResThumbnail = getHighResImageUrl(thumbnail);

  // 빈 div 요소를 하나 메모리상에 생성
  const div = document.createElement("div");
  div.className = "box";
  // 백틱(`)을 사용해 문자열 안에 변수 값 삽입 (템플릿 리터럴)
  div.innerHTML = `
    <img src="${highResThumbnail}" alt="${title}" class="book-cover" style="cursor: pointer;">
    <h3>${title}</h3>
    <h6>${Array.isArray(authors) ? authors.join(", ") : authors}</h6>
    <p>${contents}</p>
    <button type="button" class="detail-btn">자세히 보기</button>
  `;

  // [클릭 이벤트 로직] 이미지나 버튼을 눌렀을 때 실행될 함수
  const goToDetail = () => {
    // 1. 가져갈 데이터에 고화질 이미지와 현재 검색어 정보를 슬쩍 끼워 넣음
    book.highResThumbnail = highResThumbnail;
    book.searchCategory = query;
    // 2. 브라우저의 저장소(localStorage)에 책 정보를 문자열(JSON)로 변환하여 저장
    localStorage.setItem("selectedBook", JSON.stringify(book));
    // 3. 상세 페이지로 화면 이동
    location.href = "detail.html";
  };

  // 방금 만든 카드 안의 표지 이미지와 버튼에 클릭 이벤트 등록
  div.querySelector(".book-cover").addEventListener("click", goToDetail);
  div.querySelector(".detail-btn").addEventListener("click", goToDetail);

  return div; // 완성된 카드 요소를 리턴
}

// [생성된 여러 개의 카드를 화면 특정 영역에 꽂아 넣는 함수]
function renderCards(containerId, books, query) {
  const container = document.getElementById(containerId);
  container.innerHTML = ""; // 이전 검색 결과가 남아있지 않도록 싹 비워줌

  // 받아온 책 배열을 반복 돌면서 카드(BookCard)를 만들고 부모 영역에 이어 붙임(appendChild)
  books.forEach((b) => container.appendChild(BookCard(b, query)));
}

// ==========================================
// 3. 사용자 이벤트 제어 (검색창, 탭 클릭 등)
// ==========================================

// [돋보기 버튼 및 엔터키 검색 기능 설정]
function setupApiSearch() {
  const input = document.getElementById("myInput");
  const searchBtn = document.getElementById("searchBtn");

  const executeSearch = async () => {
    const keyword = input.value.trim(); // 양끝 공백 제거
    if (!keyword) return alert("검색어를 입력해주세요!");

    try {
      // 1. 검색어로 API 통신
      const books = await fetchBooks(keyword, 8);
      if (books.length === 0) return alert("검색 결과가 없습니다.");

      // 2. 화면에 그리기
      renderCards("card-container", books, keyword);
      // 3. 직접 검색했을 때는 카테고리 탭(한국문학 등)의 파란색 활성화 불빛을 꺼줌
      document
        .querySelectorAll(".tab-btn")
        .forEach((btn) => btn.classList.remove("active"));
    } catch (error) {
      console.log("검색 에러:", error);
    }
  };

  searchBtn.addEventListener("click", executeSearch); // 버튼 클릭 시
  input.addEventListener("keypress", (e) => {
    if (e.key === "Enter") executeSearch(); // 인풋 창에서 엔터키 눌렀을 시
  });
}

// [카테고리 탭 (한국문학, AI, 쉼) 클릭 동작 설정]
function setupTabs() {
  // 상단 네비게이션(GNB)과 중간 탭 버튼들을 모두 선택
  const allTabs = document.querySelectorAll(".tab-btn, .gnb-tab");

  allTabs.forEach((tab) => {
    tab.addEventListener("click", async (e) => {
      e.preventDefault(); // a 태그의 기본 동작(스크롤이 위로 튀는 현상 등) 방지
      const query = e.currentTarget.getAttribute("data-query"); // 누른 버튼의 검색어 추출
      if (!query) return;

      // 시각적 효과: 모든 중앙 탭의 파란 불을 끄고, 클릭한 것과 매칭되는 것만 파란 불을 켬
      const middleTabs = document.querySelectorAll(".tab-btn");
      middleTabs.forEach((t) => t.classList.remove("active"));
      const matchingTab = document.querySelector(
        `.tab-btn[data-query="${query}"]`,
      );
      if (matchingTab) matchingTab.classList.add("active");

      try {
        // 해당 탭 검색어로 데이터 불러와서 화면에 그리기
        const books = await fetchBooks(query, 8);
        renderCards("card-container", books, query);

        // 탭을 눌러 이동했으니 기존에 입력되어 있던 텍스트 검색창은 비워줌
        document.getElementById("myInput").value = "";
      } catch (error) {
        console.log("에러발생", error);
      }
    });
  });
}

// [하단 '한강' 작가 섹션 전용 로딩 로직]
async function loadHanKangBooks() {
  try {
    // 제목(title)이 아닌 인물(person) 속성으로 검색
    const params = new URLSearchParams({
      target: "person",
      query: "한강",
      size: 12,
    });
    const res = await fetch(`https://dapi.kakao.com/v3/search/book?${params}`, {
      headers: { Authorization: "KakaoAK c8ffc3ab6fd3e90abbd76c604e685526" },
    });
    if (!res.ok) throw new Error("API 연동 에러");
    const data = await res.json();

    // 한강 전용 컨테이너(han-kang-container)에 데이터 삽입
    renderCards("han-kang-container", data.documents || [], "한강");
  } catch (error) {
    console.log("한강 작가 도서 로드 에러:", error);
  }
}

// ==========================================
// 4. 앱 초기화 (최초 실행 지점)
// ==========================================

async function init() {
  try {
    // 상세 페이지에서 검색창을 이용해 이 메인 페이지로 넘어온 경우인지 확인 (예: index.html?search=파이썬)
    const urlParams = new URLSearchParams(window.location.search);
    const searchKeyword = urlParams.get("search");
    let initialQuery;

    if (searchKeyword) {
      // url에 검색어가 있으면, 그 검색어를 초기 검색어로 설정하고 검색창에 텍스트 채워넣음
      initialQuery = searchKeyword;
      document
        .querySelectorAll(".tab-btn")
        .forEach((btn) => btn.classList.remove("active"));
      document.getElementById("myInput").value = searchKeyword;
    } else {
      // 일반적인 접속이면 현재 파란 불이 들어와 있는 기본 탭(한국문학)의 검색어를 가져옴
      initialQuery = document
        .querySelector(".tab-btn.active")
        .getAttribute("data-query");
    }

    // 1. 최초 데이터 로딩
    const books = await fetchBooks(initialQuery, 8);
    renderCards("card-container", books, initialQuery);

    // 2. 각종 클릭 이벤트(검색, 탭) 감지기 부착
    setupApiSearch();
    setupTabs();

    // 3. 하단 한강 작가 섹션 로딩
    loadHanKangBooks();
  } catch (e) {
    console.log("에러발생", e);
  }
}

// 모든 준비가 끝나면 초기화 함수를 호출하여 페이지 동작 시작
init();
