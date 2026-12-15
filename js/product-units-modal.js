// Web 공통03. 현황과 소분류 상세에서 조회한 자산만 사용한다.
(() => {
  const esc = window.AssetExtra.esc;
  const states = {
    assigned: "배정 중", repair: "수리/점검 중", lost: "분실", disposed: "폐기", stock: "배정 가능"
  };
  const compareNo = (a, b) => String(a.assetNo || "").localeCompare(b.assetNo || "", "ko");

  // 두 진입 목록과 모달이 같은 자산의 대표 사진을 표시한다.
  function productThumbnail(items) {
    const asset = items.filter(a => window.assetPhotos(a).length).sort(compareNo)[0];
    const photos = asset ? window.assetPhotos(asset) : [];
    const photo = photos[asset?._primary ?? 0] || photos[0];
    if (!photo) return `<span class="thumb empty" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
        <path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>
      </svg></span>`;
    if (photo.src) return `<span class="thumb"><img class="areg-photo-preview" src="${esc(photo.src)}" alt=""></span>`;
    return `<span class="thumb" style="background:${esc(photo.color)}" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="m21 16-5-5-9 8"/></svg>
    </span>`;
  }
  window.assetProductThumbnail = productThumbnail;

  function unitNumber(asset) {
    const number = esc(asset.assetNo);
    if (!asset.id) return `<span class="cat-unit-no-row">${number}</span>`;
    return `<a class="cat-unit-no-row" href="asset-detail.html?id=${encodeURIComponent(asset.id)}" target="_blank" rel="noopener">${number}</a>`;
  }

  function statusList(items, labels) {
    if (!items.length) return '<p class="cat-unit-empty">등록된 자산이 없습니다.</p>';
    const columns = Object.keys(states).map(key => ({
      key, list: items.filter(a => a.status === key).sort(compareNo)
    }));
    const headers = columns.map(({key, list}) => `
      <p class="cat-unit-col-label product-status ${key}" id="units-${key}">
        <span>${esc(labels[key]).replaceAll("/", "/<wbr>")}&nbsp;<span class="${list.length ? "" : "zero"}">${list.length}</span></span>
      </p>`);
    const numbers = columns.map(({key, list}) => `
      <div class="cat-unit-col" role="group" aria-labelledby="units-${key}">
        ${list.length ? list.map(unitNumber).join("") : '<span class="cat-unit-dash">—</span>'}
      </div>`);
    return `<div class="cat-unit-list" role="region" aria-label="상태별 고유관리번호" tabindex="0">
      <div class="cat-unit-headings">${headers.join("")}</div>
      <div class="cat-unit-numbers">${numbers.join("")}</div>
    </div>`;
  }

  window.openProductUnitsModal = (product, items) => {
    const back = document.createElement("div");
    back.className = "modal-back";
    back.innerHTML = `<div class="modal units-modal" role="dialog" aria-labelledby="units-title" aria-modal="true">
      <div class="help-modal-head">
        <h3 id="units-title">자산 목록</h3>
        <button type="button" data-close aria-label="닫기">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4.5 4.5l15 15m0-15-15 15"/></svg>
        </button>
      </div>
      <div class="cat-unit-body"></div>
    </div>`;
    const body = back.querySelector(".cat-unit-body");
    function show(rows, labels = states, photoItems = rows) {
      body.innerHTML = `<div class="prodcell cat-unit-info">${productThumbnail(photoItems)}<span class="pname cat-unit-product">${esc(product)}</span></div>${statusList(rows, labels)}`;
    }
    const reset = () => show(items);
    reset();
    back.querySelector("[data-close]").onclick = () => back.remove();
    back.onclick = e => { if (e.target === back) back.remove(); };
    document.body.appendChild(back);

    if (!window.DashboardCases) return;
    // 검수용 번호는 실제 자산 상세에 연결하지 않는다. 원본 품목과 자산은 변경하지 않는다.
    const english = {assigned:"Assigned", repair:"Under repair/inspection", lost:"Lost", disposed:"Disposed", stock:"Available"};
    const example = (status, n) => ({status, assetNo: "IT-2024-" + String(n).padStart(4, "0")});
    const sample = Array.from({length: 11}, (_, i) => example(i < 6 ? "assigned" : i < 9 ? "stock" : i === 9 ? "repair" : "lost", i + 12));
    window.DashboardCases.attach(back, {
      reference: "Web 공통03", reset,
      summary: "선택한 품목의 원래 번호를 누르면 새 탭에서 상세를 엽니다. 가상 번호는 표시 확인용입니다.",
      cases: [
        ["units-original", "선택한 품목", "1·2번", reset],
        ["units-zero", "일부 상태 0건", "2번", () => show(sample, states, items)],
        ["units-empty", "등록 자산 0건", "1·2번", () => show([])],
        ["units-no-photo", "대표 사진 없음", "1번", () => show(items.length ? items : sample, states, [])],
        ["units-english", "다국어 상태명", "2번", () => show(sample, english, items)],
        ["units-long", "고유관리번호 30자", "2번", () => show([...sample, {status:"assigned", assetNo:"IT2026000000000000000000000123"}], states, items)],
        ["units-many", "다수 자산 · 통합 스크롤", "2번", () => show(
          Array.from({length: 200}, (_, i) => example(Object.keys(states)[i % 5], i + 1)), states, items
        )]
      ]
    });
  };
})();
