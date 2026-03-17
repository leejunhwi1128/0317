// [페이지 초기화] 상세 페이지로 넘어왔을 때, 이전 스크롤 위치를 기억하지 않고 항상 맨 위에서부터 보여주도록 강제 설정
window.scrollTo(0, 0);

// [카카오 API 고화질 썸네일 추출 유틸리티] (메인 페이지와 동일한 로직)
function getHighResImageUrl(thumbnailUrl) {
  if (!thumbnailUrl) return "";
  try {
    const urlObj = new URL(thumbnailUrl);
    // 'fname' 파라미터가 원본 고화질 이미지 주소를 담고 있습니다.
    if (urlObj.searchParams.has("fname")) {
      return urlObj.searchParams.get("fname");
    }
  } catch (error) {
    console.error("URL 파싱 에러:", error);
  }
  return thumbnailUrl.replace("R120x174", "R500x500");
}

// ==========================================
// 1. 선택된 책 정보 로드 및 상세 화면 렌더링
// ==========================================

// 메인 페이지(index)에서 클릭할 때 브라우저 저장소(localStorage)에 담아둔 책 정보를 꺼내옵니다.
const storedBookStr = localStorage.getItem("selectedBook");

// 만약 주소창에 직접 detail.html을 쳐서 들어오는 등 저장된 데이터가 없는 비정상적 접근일 경우
if (!storedBookStr) {
  alert("잘못된 접근입니다. 메인 페이지로 이동합니다.");
  location.href = "index.html"; // 다시 메인으로 쫓아냅니다.
} else {
  // 저장되어 있던 문자열(JSON) 형태의 데이터를 자바스크립트 객체로 변환합니다.
  const book = JSON.parse(storedBookStr);
  const container = document.getElementById("detail-content");

  // 화면에 예쁘게 찍어주기 위해 데이터를 가공합니다.
  // 저자가 여러 명일 경우 쉼표(,)로 이어 붙이고, 가격이나 출판사가 없으면 대체 텍스트를 준비합니다.
  const authorText = Array.isArray(book.authors)
    ? book.authors.join(", ")
    : book.authors;
  const priceText =
    book.sale_price > 0
      ? book.sale_price.toLocaleString() + "원"
      : "가격 정보 없음"; // toLocaleString()은 숫자에 천 단위 콤마를 찍어줍니다.
  const publisher = book.publisher || "출판사 정보 없음";
  // 날짜 데이터가 "2023-10-15T00:00:00.000+09:00" 형식으로 오기 때문에 앞의 10자리(년-월-일)만 잘라냅니다.
  const pubDate = book.datetime ? book.datetime.substring(0, 10) : "";

  // [상세 내용 출력] 자바스크립트 내에서 HTML 뼈대를 만들어 화면에 꽂아 넣습니다. (템플릿 리터럴 활용)
  container.innerHTML = `
    <div class="detail-top">
      <div class="detail-img"><img src="${book.highResThumbnail}" alt="${book.title}"></div>
      <div class="detail-info">
        <span class="badge">도서 상세</span>
        <h1 class="title">${book.title}</h1>
        <p class="authors">${authorText} 지음</p>
        <div class="info-row"><span class="label">출판사</span><span class="value">${publisher}</span></div>
        <div class="info-row"><span class="label">출간일</span><span class="value">${pubDate}</span></div>
        <div class="info-row"><span class="label">판매가</span><span class="value price-value">${priceText}</span></div>
        <div class="btn-wrap">
          <button class="btn-cart" onclick="alert('장바구니에 담겼습니다!')">장바구니 담기</button>
          <button class="btn-buy" onclick="alert('결제 페이지로 이동합니다.')">바로 구매</button>
        </div>
      </div>
    </div>
    
    <div class="detail-bottom">
      <h2 class="section-title">책 소개</h2>
      <div class="content-box">
        ${book.contents ? book.contents + "..." : "<div class='empty-notice'>제공된 상세 소개가 없습니다.</div>"}
      </div>

      <div class="review-section">
        <h2 class="section-title">독자 리뷰</h2>
        <div class="review-list">
          <div class="review-item">
            <div class="review-header">
              <div class="review-author-wrap">
                <span class="review-author">김**</span>
                <span class="review-stars">★★★★★</span>
              </div>
              <span class="review-date">2026.03.12</span>
            </div>
            <p class="review-text">정말 시간 가는 줄 모르고 읽었습니다. 기대 이상으로 내용이 알차고 배울 점이 많아서 주변에도 적극 추천하고 싶어요!</p>
          </div>
          <div class="review-item">
            <div class="review-header">
              <div class="review-author-wrap">
                <span class="review-author">이**</span>
                <span class="review-stars">★★★★☆</span>
              </div>
              <span class="review-date">2026.02.28</span>
            </div>
            <p class="review-text">전반적으로 흥미로운 주제를 다루고 있어서 좋았습니다. 약간 아쉬운 부분도 있지만 충분히 소장할 만한 가치가 있는 책이네요.</p>
          </div>
        </div>
      </div>
    </div>
  `;

  // [추천 도서 섹션 타이틀 설정]
  // 메인 페이지에서 어떤 탭을 눌러서 들어왔는지 기억해 두었다가, 그에 맞춰 추천 도서 섹션의 제목을 바꿔줍니다.
  const currentCategory = book.searchCategory || "한국문학";
  if (currentCategory === "한강") {
    document.getElementById("related-title").innerText =
      `📖 '한강' 작가의 다른 추천 도서`;
  } else {
    // 내부적으로 사용하는 검색어(인공지능)를 화면에 보여줄 예쁜 이름(AI)으로 바꿉니다.
    let displayCategoryName = currentCategory;
    if (currentCategory === "인공지능") displayCategoryName = "AI";
    if (currentCategory === "힐링 에세이") displayCategoryName = "쉼";
    document.getElementById("related-title").innerText =
      `'${displayCategoryName}' 관련 추천 도서`;
  }

  // 화면 그리기가 끝났으니, 이제 하단에 붙일 추천 도서 데이터를 카카오 API에 요청합니다.
  fetchRelatedBooks(currentCategory, book.isbn, book.title);
}

// ==========================================
// 2. 연관(추천) 도서 호출 및 렌더링
// ==========================================

// [연관 도서 데이터 호출 함수]
async function fetchRelatedBooks(query, currentIsbn, currentTitle) {
  try {
    // 넘어온 카테고리가 '한강'이면 작가 이름으로 검색하고, 아니면 제목 키워드로 검색합니다.
    const targetType = query === "한강" ? "person" : "title";
    // 필터링 과정에서 책이 부족해질 수 있으므로, 넉넉하게 데이터를 가져옵니다. (한강은 15권, 일반은 8권)
    const fetchSize = query === "한강" ? 15 : 8;

    // 카카오 API 통신 세팅
    const params = new URLSearchParams({
      target: targetType,
      query: query,
      size: fetchSize,
    });
    const res = await fetch(`https://dapi.kakao.com/v3/search/book?${params}`, {
      headers: { Authorization: "KakaoAK c8ffc3ab6fd3e90abbd76c604e685526" },
    });

    if (!res.ok) throw new Error("API 연동 에러");
    const data = await res.json();
    const docs = data.documents || [];

    // [중복 제거 필터링 로직]
    // 현재 내가 상세 페이지에서 보고 있는 바로 그 책이 추천 도서에 또 뜨면 어색하겠죠?
    // 고유번호(isbn)와 제목(title)을 비교해서 현재 책과 다른 책들만 남겨둡니다.
    const filteredBooks = docs.filter(
      (b) => b.isbn !== currentIsbn && b.title !== currentTitle,
    );

    // [랜덤 셔플 로직]
    // 들어올 때마다 똑같은 추천 도서만 보이지 않도록 배열의 순서를 무작위로 섞어줍니다.
    filteredBooks.sort(() => Math.random() - 0.5);

    // 무작위로 섞인 목록 중에서 맨 앞에서부터 딱 4권만 잘라냅니다. (화면에 4칸이니까요)
    const finalBooks = filteredBooks.slice(0, 4);

    // 걸러낸 4권의 책 데이터를 화면에 그리는 함수로 넘깁니다.
    renderRelatedCards("related-container", finalBooks, query);
  } catch (error) {
    console.log("추천 도서 로드 에러:", error);
  }
}

// [추천 도서 화면 렌더링 함수] (메인 페이지의 책 카드 그리는 함수와 원리가 거의 같습니다.)
function renderRelatedCards(containerId, books, query) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  books.forEach((b) => {
    const highResThumbnail = getHighResImageUrl(b.thumbnail);
    const div = document.createElement("div");
    div.className = "box";
    div.innerHTML = `
      <img src="${highResThumbnail}" alt="${b.title}" class="book-cover" style="cursor: pointer;">
      <h3>${b.title}</h3>
      <h6>${Array.isArray(b.authors) ? b.authors.join(", ") : b.authors}</h6>
      <p>${b.contents}</p>
      <button type="button" class="detail-btn">자세히 보기</button>
    `;

    // [추천 도서 클릭 시 동작]
    // 현재 보고 있는 상세 페이지 안에서 또 다른 상세 페이지로 이동하는 것이므로,
    // 새 책 정보를 다시 localStorage에 덮어씌우고 현재 페이지(detail.html)를 새로고침(이동) 해버립니다.
    const goToDetail = () => {
      b.highResThumbnail = highResThumbnail;
      b.searchCategory = query;
      localStorage.setItem("selectedBook", JSON.stringify(b));
      location.href = "detail.html";
    };

    // 이미지와 버튼 모두에 이벤트 리스너(클릭 감지기)를 달아줍니다.
    div.querySelector(".book-cover").addEventListener("click", goToDetail);
    div.querySelector(".detail-btn").addEventListener("click", goToDetail);

    container.appendChild(div);
  });
}

// ==========================================
// 3. 상세 페이지 전용 검색 기능
// ==========================================

const detailSearchInput = document.getElementById("myInput");
const detailSearchBtn = document.getElementById("searchBtn");

// [상세 페이지 내 검색 창 기능 로직]
function executeDetailSearch() {
  const keyword = detailSearchInput.value.trim(); // 양끝 띄어쓰기 제거
  if (!keyword) {
    alert("검색어를 입력해주세요!");
    return;
  }

  // 상세 페이지에는 도서 리스트가 없으므로 검색 결과를 바로 보여줄 수 없습니다.
  // 따라서 입력한 검색어를 달고 메인 페이지(index.html)로 강제 이동시킵니다.
  // encodeURIComponent는 한글 등 특수문자가 URL에서 깨지지 않도록 안전하게 변환해 주는 함수입니다.
  // 예: '파이썬' 검색 -> index.html?search=%ED%8C%8C%EC%9D%B4%EC%8D%AC
  location.href = `index.html?search=${encodeURIComponent(keyword)}`;
}

// 돋보기 버튼 클릭이나 엔터키를 눌렀을 때 작동하도록 연결합니다.
detailSearchBtn.addEventListener("click", executeDetailSearch);
detailSearchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") executeDetailSearch();
});
