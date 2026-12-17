// 대시보드 공통09 구성원 선택·공통10 근무지 선택 Modal. 배정·이동·템플릿 배정에서 같이 쓴다.
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // 데모 데이터: 근무지 주소, 관리자·리더 구분, 로그인 계정의 고정 근무지
  const ADDRESS = { 강남점: "서울특별시 강남구 테헤란로 129", 판교점: "경기도 성남시 분당구 판교역로 235", 본사: "서울특별시 중구 을지로 100", 역삼점: "서울특별시 강남구 역삼로 180" };
  const ROLE = { 박지훈: "리더", 정우성: "관리자" };
  const MY_FIXED = "본사";
  const color = name => { let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 55% 58%)`; };
  // 네 진입 경로가 같은 구성원 목록을 사용한다. 기존 샘플의 이름은 유일할 때만 ID로 변환한다.
  const members = [
    {userId: "staff-01", name: "김민수", team: "개발팀", empNo: "2021001", phone: "010-2001-1234"},
    {userId: "staff-02", name: "이서연", team: "디자인팀", empNo: "2021015", phone: "010-3412-5678"},
    {userId: "staff-03", name: "박지훈", team: "영업팀", empNo: "2020032", phone: "010-8823-9910"},
    {userId: "staff-04", name: "정우성", team: "CS팀", empNo: "2022041", phone: "010-5567-2231"},
    {userId: "staff-05", name: "김철수", team: "운영팀", empNo: "2019008", phone: "010-9012-4456"},
    {userId: "staff-06", name: "최유진", team: "개발팀", empNo: "2023019", phone: "010-6634-8821"},
    {userId: "staff-07", name: "한소희", team: "디자인팀", empNo: "2022055", phone: "010-4478-2093"},
    {userId: "staff-08", name: "장민호", team: "국내영업", empNo: "2020018", phone: "010-2345-6712", account: "미가입"},
    {userId: "staff-09", name: "오세훈", team: "운영팀", empNo: "2018014", phone: "010-7712-3345"},
    {userId: "staff-10", name: "배수지", team: "CS팀", empNo: "2021028", phone: "010-3356-7789"},
    {userId: "staff-11", name: "윤재현", team: "해외영업", empNo: "2019033", phone: "010-4467-8890"},
    {userId: "staff-12", name: "임하늘", team: "개발팀", empNo: "2022009", phone: "010-5578-9901", account: "계정 탈퇴"},
    {userId: "staff-13", name: "장민지", team: "국내영업", empNo: "SP-101", phone: "010-0000-1000"},
    {userId: "staff-14", name: "김다은", team: "개발팀", empNo: "SP-102", phone: "010-0000-1001"},
    {userId: "staff-15", name: "김다은", team: "디자인팀", empNo: "SP-103", phone: "010-0000-1002"},
    {userId: "staff-16", name: "강주원", team: "영업팀", empNo: "SP-104", phone: "010-0000-1003"},
    {userId: "staff-17", name: "박나래", team: "운영팀", empNo: "SP-105", phone: "010-0000-1004"},
    {userId: "staff-18", name: "나예은", team: "국내영업", empNo: "SP-106", phone: "010-0000-1005"},
    {userId: "staff-19", name: "윤예은", team: "개발팀", empNo: "SP-107", phone: "010-0000-1006"},
    {userId: "staff-20", name: "이석준", team: "디자인팀", empNo: "SP-108", phone: "010-0000-1007"},
    {userId: "staff-21", name: "유지훈", team: "영업팀", empNo: "SP-109", phone: "010-0000-1008"},
    {userId: "staff-22", name: "황도윤", team: "운영팀", empNo: "SP-110", phone: "010-0000-1009"},
    {userId: "staff-23", name: "정지우", team: "국내영업", empNo: "SP-111", phone: "010-0000-1010"},
    {userId: "staff-24", name: "임지민", team: "개발팀", empNo: "SP-112", phone: "010-0000-1011"},
    {userId: "staff-25", name: "차태현", team: "디자인팀", empNo: "SP-113", phone: "010-0000-1012"},
    {userId: "staff-26", name: "강주희", team: "영업팀", empNo: "SP-114", phone: "010-0000-1013"},
    {userId: "staff-27", name: "김혜원", team: "운영팀", empNo: "SP-115", phone: "010-0000-1014"},
    {userId: "staff-28", name: "조서영", team: "국내영업", empNo: "SP-116", phone: "010-0000-1015"},
    {userId: "staff-29", name: "윤기현", team: "개발팀", empNo: "SP-117", phone: "010-0000-1016"},
    {userId: "staff-30", name: "이영수", team: "디자인팀", empNo: "SP-118", phone: "010-0000-1017"},
    {userId: "staff-31", name: "박현아", team: "영업팀", empNo: "SP-119", phone: "010-0000-1018"},
    {userId: "staff-32", name: "이성준", team: "운영팀", empNo: "SP-120", phone: "010-0000-1019"},
    {userId: "staff-33", name: "최지수", team: "국내영업", empNo: "SP-121", phone: "010-0000-1020"},
    {userId: "staff-34", name: "오민정", team: "개발팀", empNo: "SP-122", phone: "010-0000-1021"},
    {userId: "staff-35", name: "황아람", team: "디자인팀", empNo: "SP-123", phone: "010-0000-1022"},
    {userId: "staff-36", name: "허지은", team: "영업팀", empNo: "SP-124", phone: "010-0000-1023"},
    {userId: "staff-37", name: "한민석", team: "운영팀", empNo: "SP-125", phone: "010-0000-1024"},
    {userId: "staff-38", name: "최지아", team: "국내영업", empNo: "SP-126", phone: "010-0000-1025"},
    {userId: "staff-39", name: "조윤희", team: "개발팀", empNo: "SP-127", phone: "010-0000-1026"},
    {userId: "staff-40", name: "진성훈", team: "디자인팀", empNo: "SP-128", phone: "010-0000-1027"},
    {userId: "staff-41", name: "성지은", team: "영업팀", empNo: "SP-129", phone: "010-0000-1028"},
    {userId: "staff-42", name: "김준우", team: "운영팀", empNo: "SP-130", phone: "010-0000-1029"},
    {userId: "staff-43", name: "유도연", team: "국내영업", empNo: "SP-131", phone: "010-0000-1030"},
    {userId: "staff-44", name: "조유빈", team: "개발팀", empNo: "SP-132", phone: "010-0000-1031"},
    {userId: "staff-45", name: "문지후", team: "디자인팀", empNo: "SP-133", phone: "010-0000-1032"},
  ];
  const byId = new Map(members.map(m => [m.userId, m]));
  const idFor = (name, id) => {
    if (id) return id;
    if (!name) return null;
    const same = members.filter(m => m.name === name);
    return same.length === 1 ? same[0].userId : null;
  };
  const eligible = m => {
    const statuses = window.DATA.targetStatuses?.employee || {};
    const scope = window.DATA.memberScopeIds;
    return !!m && (!scope || scope.includes(m.userId)) &&
      !["retired", "resigned", "inactive"].includes(statuses[m.userId] ?? statuses[m.name]);
  };
  const available = (name, id) => eligible(byId.get(idFor(name, id)));
  const pageSize = 20;

  function openMember({ initial, initialId, exclude, excludeId, onApply, z = 350 }) {
    const excluded = idFor(exclude, excludeId);
    const original = idFor(initial, initialId);
    let picked = original, query = "", limit = pageSize, scenario = "";
    const back = document.createElement("div");
    back.className = "modal-back";
    back.style.zIndex = z;
    back.innerHTML = `<div class="modal tp-picker tp-member" role="dialog" aria-modal="true" aria-label="구성원 선택">
      <h3>구성원 선택</h3>
      <div class="tp-search">
        <button type="button" data-search-go aria-label="검색"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8.5" cy="8.5" r="6.5"/><path d="M13.5 13.5L18 18"/></svg></button>
        <input class="picker-search" type="text" placeholder="이름/사번/휴대폰번호" aria-label="이름/사번/휴대폰번호">
        <button type="button" data-search-clear aria-label="검색어 지우기" hidden>×</button>
      </div>
      <div data-list role="radiogroup" aria-label="구성원 목록"></div>
      <div class="foot"><button class="btn" data-close>취소</button><button class="btn primary" data-ok disabled>적용</button></div>
      <div class="member-profile-card" popover="auto"></div>
    </div>`;
    document.body.appendChild(back);
    const get = selector => back.querySelector(selector);
    const list = get("[data-list]"), ok = get("[data-ok]"), input = get(".picker-search");
    const clear = get("[data-search-clear]"), profile = get("[popover]");
    const allowed = m => eligible(m) && m.userId !== excluded && scenario !== "none" &&
      (scenario !== "accounts" || m.account) && (scenario !== "scope" || m.team === "개발팀");
    const avatar = m => {
      const photo = window.DATA.historyProfiles?.[m.name]?.photo;
      return photo ? `<span class="picker-avatar tp-photo"><img src="${esc(photo)}" alt=""></span>` :
        window.pickerAvatarHtml(m.name, color(m.name), ROLE[m.name]);
    };
    function showProfile(btn, m) {
      if (profile.matches(":popover-open") && profile.dataset.id === m.userId) return profile.hidePopover();
      profile.dataset.id = m.userId;
      profile.innerHTML = `<strong>${esc(m.name)}</strong><div>${esc(m.team)} · ${esc(ROLE[m.name] || "직원")}</div><div>${esc(m.empNo)}</div>`;
      profile.showPopover();
      const r = btn.getBoundingClientRect();
      profile.style.left = Math.min(r.right + 8, innerWidth - profile.offsetWidth - 8) + "px";
      profile.style.top = Math.min(r.top, innerHeight - profile.offsetHeight - 8) + "px";
    }
    function draw() {
      profile.hidePopover();
      if (!allowed(byId.get(picked))) picked = null;
      ok.disabled = !picked;
      const rows = members.filter(m => allowed(m) &&
        [m.name, m.empNo, m.phone].some(v => v.toLowerCase().includes(query)))
        .sort((a,b) => a.name.localeCompare(b.name, "ko"));
      list.innerHTML = rows.slice(0,limit).map(m => `<div class="picker-member-row" data-user="${esc(m.userId)}">
        <input type="radio" name="tp-pick" aria-label="${esc(m.name)} ${esc(m.team)}" value="${esc(m.userId)}"${m.userId === picked ? " checked" : ""}>
        <button type="button" class="member-profile-trigger" aria-label="${esc(m.name)} 프로필">${avatar(m)}</button>
        <span class="picker-member-info"><b>${esc(m.name)}</b><span>${esc(m.team)}</span></span>
      </div>`).join("") || '<div class="tp-empty"><img src="images/member-no-result.svg" alt="">표시할 목록이 없습니다.</div>';
      list.onscroll = () => {
        if (limit < rows.length && list.scrollTop + list.clientHeight >= list.scrollHeight - 2) {
          limit += pageSize;
          draw();
        }
      };
    }
    function search(text) {
      input.value = text;
      clear.hidden = !text;
      query = text.trim().toLowerCase();
      limit = pageSize;
      list.scrollTop = 0;
      draw();
    }
    input.oninput = () => { clear.hidden = !input.value; };
    input.onkeydown = e => { if (e.key === "Enter" && !e.isComposing) search(input.value); };
    get("[data-search-go]").onclick = () => search(input.value);
    clear.onclick = () => { search(""); input.focus(); };
    list.onchange = e => {
      if (!allowed(byId.get(e.target.value))) return draw();
      picked = e.target.value;
      ok.disabled = false;
    };
    list.onclick = e => {
      const row = e.target.closest("[data-user]");
      if (!row) return;
      const m = byId.get(row.dataset.user);
      if (!allowed(m)) return draw();
      const btn = e.target.closest(".member-profile-trigger");
      if (btn) return showProfile(btn, m);
      if (e.target.tagName !== "INPUT") row.querySelector("input").click();
    };
    get("[data-close]").onclick = () => back.remove();
    ok.onclick = () => {
      const m = byId.get(picked);
      if (!allowed(m)) return draw();
      back.remove();
      onApply(m.name, m.userId);
    };
    draw();
    window.DashboardCases?.attach(back, {
      reference:"Web 공통09", handlesSearch:true, resetBeforeCase:true,
      reset:() => { scenario = ""; picked = original; search(""); },
      cases:[
        ["pick-none","선택 없음","2·4번",() => { picked = null; draw(); }],
        ["search-hit","일부 검색 결과","1번",() => search("김")],
        ["search-clear","검색어 없음","1번",() => search("")],
        ["search-empty","검색 결과 없음 · 선택 유지","1·4번 / Case 2-3",() => {
          picked = list.querySelector("input")?.value; search("검색 결과 없음");
        }],
        ["candidates-none","선택 가능한 대상 없음","Case 2-2",() => { scenario = "none"; draw(); }],
        ["member-scope","리더 조회 범위 예시 · 개발팀","Case 2-1",() => { scenario = "scope"; draw(); }],
        ["member-account","미가입 장민호 · 계정 탈퇴 임하늘","Case 2-1",() => { scenario = "accounts"; draw(); }],
        ["member-twins","동명이인","Case 2-1",() => search("김다은")],
        ["member-more","목록 하단 · 20명 추가","2번",() => { list.scrollTop = list.scrollHeight; }]
      ]
    });
    input.focus();
  }

  // 기존 배정 샘플에는 이름만 저장돼 있다. 코드 표시 설정이 바뀌어도 같은 ID로 비교한다.
  const siteIds = { 본사: "site-01", 강남점: "site-02", 역삼점: "site-03", 판교점: "site-04" };
  const worksiteIdFor = (name, id) => id || siteIds[name] || (name ? "site:" + name : null);
  // 긴 목록 예시에서 실제 적용한 항목만 현재 페이지의 선택 후보로 유지한다.
  const pickedSamples = new Map();
  function worksiteAvailable(name, id, worksites) {
    const actor = window.AssetPrototypeActor || {};
    const statuses = window.DATA.targetStatuses?.worksite || {};
    const key = worksiteIdFor(name, id);
    if (worksites && !Object.hasOwn(worksites, name) && !pickedSamples.has(key)) return false;
    return !!key && statuses[key] !== "inactive" && statuses[name] !== "inactive" &&
      (actor.role === "admin" || !actor.viewableWorksites || actor.viewableWorksites.includes(name));
  }

  function openWorksite({ worksites = {}, initial, initialId, exclude, excludeId, onApply, z = 350 }) {
    const sites = Object.entries(worksites).map(([name, code]) => ({
      id: worksiteIdFor(name), name, code, address: ADDRESS[name], detail: name === "본사" ? "기획동 3층" : ""
    }));
    const baseCount = sites.length;
    for (const sample of pickedSamples.values()) {
      if (!Object.hasOwn(worksites, sample.name)) sites.push(sample);
    }
    const excluded = worksiteIdFor(exclude, excludeId);
    const original = worksiteIdFor(initial, initialId);
    let applied = original, picked = original, query = "", limit = pageSize, timer;
    let scenario = "", source = sites;
    const back = document.createElement("div");
    back.className = "modal-back";
    back.style.zIndex = z;
    back.innerHTML = `<div class="modal tp-picker tp-worksite" role="dialog" aria-modal="true" aria-label="근무지 선택">
      <h3>근무지 선택</h3>
      <div class="tp-search">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8.5" cy="8.5" r="6.5"/><path d="M13.5 13.5L18 18"/></svg>
        <input class="picker-search" type="text" placeholder="근무지명/코드/주소" aria-label="근무지명/코드/주소">
        <button type="button" data-search-clear aria-label="검색어 지우기" hidden>×</button>
      </div>
      <div data-list role="radiogroup" aria-label="근무지 목록"></div>
      <div class="foot"><button class="btn" data-close>취소</button><button class="btn primary" data-ok disabled>적용</button></div>
    </div>`;
    document.body.appendChild(back);
    const get = selector => back.querySelector(selector);
    const list = get("[data-list]"), ok = get("[data-ok]"), input = get(".picker-search");
    const clear = get("[data-search-clear]"), bar = get(".tp-search");
    const allowed = s => s.id !== excluded && worksiteAvailable(s.name, s.id, s.sample ? null : worksites) &&
      (scenario !== "scope" || ["강남점","역삼점"].includes(s.name));
    const isFixed = s => scenario !== "no-fixed" && s.name === MY_FIXED;
    const byId = id => source.find(s => s.id === id && allowed(s));
    const row = s => `<label class="picker-member-row" data-worksite="${esc(s.id)}">
      <input type="radio" name="tp-pick" value="${esc(s.id)}"${s.id === picked ? " checked" : ""}>
      <span class="picker-member-info">
        <b><strong>${esc(s.name)}</strong>${s.code ? `<span>(${esc(s.code)})</span>` : ""}${isFixed(s) ? '<span class="tp-fixed">내 고정 근무지</span>' : ""}</b>
        ${s.address ? `<span>${esc(s.address)}</span>` : ""}
      </span>
    </label>`;

    function draw() {
      const all = source.filter(allowed);
      if (!byId(picked)) picked = null;
      ok.disabled = !picked || picked === applied;
      bar.hidden = !all.length;
      const matches = all.filter(s => !query || [s.name, s.code, s.address, s.detail]
        .some(v => v && v.toLowerCase().includes(query)))
        .sort((a, b) => Number(isFixed(b)) - Number(isFixed(a)) || a.name.localeCompare(b.name, "ko"));
      list.innerHTML = matches.slice(0, limit).map(row).join("") || (all.length
        ? '<div class="tp-empty"><img src="images/member-no-result.svg" alt="">표시할 목록이 없습니다.</div>'
        : '<div class="tp-empty"><img src="images/worksite-empty.svg" alt="">선택할 수 있는 근무지가 없습니다.</div>');
      list.onscroll = () => {
        if (limit < matches.length && list.scrollTop + list.clientHeight >= list.scrollHeight - 2) {
          limit += pageSize;
          draw();
        }
      };
    }
    function search(value) {
      clearTimeout(timer);
      input.value = value;
      clear.hidden = !value;
      query = value.trim().toLowerCase();
      limit = pageSize;
      list.scrollTop = 0;
      draw();
    }
    function scheduleSearch(e) {
      clearTimeout(timer);
      clear.hidden = !input.value;
      if (!e.isComposing) timer = setTimeout(() => search(input.value), 300);
    }
    input.oncompositionstart = () => clearTimeout(timer);
    input.oncompositionend = input.oninput = scheduleSearch;
    clear.onclick = () => { search(""); input.focus(); };
    list.onchange = e => {
      if (!byId(e.target.value)) return draw();
      picked = e.target.value;
      ok.disabled = picked === applied;
    };
    function close() { clearTimeout(timer); back.remove(); }
    get("[data-close]").onclick = close;
    ok.onclick = () => {
      const selected = byId(picked);
      if (!selected || picked === applied) return draw();
      close();
      if (selected.sample) pickedSamples.set(selected.id, selected);
      onApply(selected.name, selected.id, selected.code);
    };
    draw();
    window.DashboardCases?.attach(back, {
      reference:"Web 공통10", handlesSearch:true, resetBeforeCase:true,
      reset:() => { source = sites; scenario = ""; picked = applied = original; search(""); },
      cases:[
        ["pick-none","선택 없음","2·4번",() => { picked = null; draw(); }],
        ["worksite-applied","기존 선택값 · 적용 비활성","4번",() => { picked = applied = sites.find(allowed)?.id; draw(); }],
        ["search-hit","주소 검색","1번",() => search("서울")],
        ["search-clear","검색어 없음","1번",() => search("")],
        ["search-empty","검색 결과 없음 · 선택 유지","Case 2-3 / 4번",() => {
          picked = sites.find(s => allowed(s) && s.id !== applied)?.id; search("부산점");
        }],
        ["candidates-none","선택 가능한 근무지 없음","Case 2-2",() => { source = []; draw(); }],
        ["worksite-scope","리더 조회 범위 예시 · 강남점과 역삼점","Case 2-1",() => { scenario = "scope"; draw(); }],
        ["worksite-no-fixed","내 고정 근무지 없음","2번",() => { scenario = "no-fixed"; draw(); }],
        ["worksite-code","코드 정보 사용 OFF · 코드 유무","2번",() => {
          source = sites.map(s => s.name === "역삼점" ? {...s, code:""} : s); draw();
        }],
        ["worksite-more","목록 하단 · 20곳 추가","2번",() => {
          source = sites.slice(0, baseCount).concat(Array.from({length:41}, (_, i) => {
            const name = "테스트 지점 " + String(i + 1).padStart(2, "0");
            return {sample:true, id:worksiteIdFor(name), name, code:"T-" + (101+i), address:"서울특별시 중구 을지로 " + (101+i)};
          }));
          draw(); list.scrollTop = list.scrollHeight;
        }]
      ]
    });
    if (!bar.hidden) input.focus();
  }

  function open(options) {
    if (options.kind === "employee") return openMember(options);
    return openWorksite(options);
  }
  window.TargetPicker = { open, idFor, available, getMember: id => byId.get(id), listMembers: () => members.map(m => ({...m})), worksiteIdFor, worksiteAvailable };
})();
