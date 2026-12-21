(function () {
  const KEYS = ["status", "expiry", "labels", "note"],
    STATUS = {
      stock: "배정 가능",
      assigned: "배정 중",
      lost: "분실",
      repair: "수리/점검 중",
      disposed: "폐기"
    },
    EXPIRY = {
      valid: "유효",
      soon: "만료 예정",
      over: "만료",
      none: "미설정"
    },
    TODAY = /* @__PURE__ */new Date("2026-09-04"),
    esc = value => String(value).replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[c]),
    svg = paths => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`,
    ICON = {
      all: svg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),
      status: svg('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'),
      expiry: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 11h18M9 16h6"/>'),
      labels: svg('<path d="M3 3h8l10 10-8 8L3 11Z"/><circle cx="7.5" cy="7.5" r="1"/>'),
      search: svg('<circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/>'),
      empty: svg('<rect x="2" y="3" width="20" height="4" rx="1"/><rect x="2" y="10" width="20" height="4" rx="1"/><path d="M11 17H3q-1 0-1 1v2q0 1 1 1h8"/><circle cx="18" cy="18" r="5"/><path d="m16 16 4 4m0-4-4 4"/>'),
      note: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>')
    },
    FILTER_ICON = svg('<path d="M4 6h16M8 12h8M11 18h2"/>'),
    RESET_ICON = svg('<path d="M4 5v5h5"/><path d="M5.6 16.5A8 8 0 1 0 6 7.2L4 10"/>');
  function empty() {
    return {
      status: [],
      expiry: [],
      labels: [],
      note: []
    };
  }
  function count(filters) {
    return KEYS.reduce((n, key) => n + (filters[key] || []).length, 0);
  }
  function config(category, mode) {
    const groups = [{
        key: "status",
        label: "상태",
        options: (mode === "leader" ? ["stock", "assigned", "lost", "repair", "disposed"] : ["assigned", "lost", "repair"]).map(value => ({
          value,
          label: STATUS[value]
        }))
      }];
    return !window.AssetExtra.visible(category,"expiry") || groups.push({
      key: "expiry",
      label: "유효기한",
      options: Object.entries(EXPIRY).map(([value, label]) => ({
        value,
        label
      }))
    }), window.AssetExtra.visible(category,"tags") && groups.push({
      key: "labels",
      label: "태그",
      options: [...(window.DATA.tags || [])].sort((a, b) => a.localeCompare(b, "ko")).map(value => ({
        value,
        label: value
      }))
    }), window.AssetExtra.visible(category,"memo") && groups.push({
      key: "note",
      label: "메모",
      options: [{
        value: "has",
        label: "있음"
      }, {
        value: "none",
        label: "없음"
      }]
    }), groups;
  }
  function normalize(filters, groups) {
    const result = empty();
    return groups.forEach(g => {
      result[g.key] = (filters[g.key] || []).filter(value => g.options.some(o => o.value === value));
    }), result;
  }
  function expiryKey(date) {
    if (!date) return "none";
    const days = Math.ceil((new Date(date) - TODAY) / 864e5);
    return days < 0 ? "over" : days <= 7 ? "soon" : "valid";
  }
  function matches(asset, filters) {
    return (!filters.status.length || filters.status.includes(asset.status)) && (!filters.expiry.length || window.AssetExtra.visible(window.AssetExtra.category(asset),"expiry") && filters.expiry.includes(expiryKey(asset.expiry))) && (!filters.note.length || window.AssetExtra.visible(window.AssetExtra.category(asset),"memo") && filters.note.includes(window.AssetMemo.has(asset.note) ? "has" : "none")) && (!filters.labels.length || window.AssetExtra.visible(window.AssetExtra.category(asset),"tags") && filters.labels.every(label => (asset.labels || []).includes(label)));
  }
  function buttonHtml(filters) {
    const n = count(filters);
    return `<button type="button" class="mapp-topbar-filter${n ? " active" : ""}" data-mapp-filter-open aria-label="필터${n ? " (적용됨)" : ""}">${FILTER_ICON}</button>`;
  }
  const requestedOS = new URLSearchParams(location.search).get("os");
  const initialOS = requestedOS === "ios" || (requestedOS !== "android" && /iPad|iPhone|iPod/.test(navigator.userAgent)) ? "ios" : "android";
  let platform = initialOS;
  function tagMatches(value, query) {
    if (platform === "ios") return value.normalize().includes(query.normalize());
    if (!/^[가-힣]/.test(value)) return value.toLowerCase().includes(query.toLowerCase());
    // Android 공통 검색은 한글로 시작하는 이름에만 초성 매칭을 적용한다.
    const initials = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
    for (let start = 0; start <= value.length - query.length; start++) {
      let i = 0;
      for (; i < query.length; i++) {
        const c = value[start + i];
        if (c === query[i]) continue;
        if (!/[가-힣]/.test(c) || initials[Math.floor((c.charCodeAt(0) - 44032) / 588)] !== query[i]) break;
      }
      if (i === query.length) return true;
    }
    return false;
  }
  function compactLabel(group, values, os = platform) {
    const chosen = new Set(values);
    const labels = group.options.filter(o => chosen.has(o.value)).map(o => o.label);
    if (os === "android" || group.key === "labels") labels.sort();
    if (labels.length < 2) return labels[0] || "전체";
    return labels[0] + (os === "ios" ? " +" : " + ") + (labels.length - 1);
  }
  function appliedHtml(filters, groups) {
    if (!count(filters)) return "";
    const chips = groups.filter(g => filters[g.key].length).map(g => {
      const label = compactLabel(g, filters[g.key]);
      return `<span class="mapp-filter-chip">${esc(label)}<button type="button" data-mapp-filter-remove="${g.key}" aria-label="${esc(g.label)} 필터 해제">×</button></span>`;
    });
    return `<div class="mapp-filter-applied"><button type="button" class="mapp-filter-clear" data-mapp-filter-clear aria-label="적용된 필터 전체 초기화">${RESET_ICON}</button>${chips.join("")}</div>`;
  }
  function wireApplied(root, filters, onChange) {
    root.querySelectorAll("[data-mapp-filter-remove]").forEach(b => b.onclick = () => {
      const next = Object.fromEntries(KEYS.map(k => [k, [...filters[k]]])),
        key = b.dataset.mappFilterRemove;
      next[key] = [], onChange(next);
    });
    const clear = root.querySelector("[data-mapp-filter-clear]");
    clear && (clear.onclick = () => onChange(empty()));
  }
  function open({
    category,
    mode,
    filters,
    customGroups,
    picker,
    owner,
    onApply
  }) {
    const groups = customGroups || config(category, mode);
    let draft = normalize(filters, groups),
      selected = null;
    const screen = document.querySelector(".mapp-screen");
    if (!screen || document.querySelector(".mapp-asset-filter")) return;
    const focusBefore = document.activeElement,
      overflowBefore = screen.style.overflowY,
      under = owner || screen,
      inertBefore = under.inert;
    under.inert = true;
    screen.style.overflowY = "hidden";
    const popup = document.createElement("div");
    popup.className = "mapp-asset-filter", popup.setAttribute("role", "dialog"), popup.setAttribute("aria-modal", "true"), popup.setAttribute("aria-label", "필터"), popup.innerHTML = `<div class="mapp-filter-header"><h2>필터</h2><button type="button" data-filter-reset aria-label="필터 초기화">${RESET_ICON}<span>초기화</span></button></div>
      <div class="mapp-filter-content"></div>
      <div class="mapp-filter-footer"><button type="button" data-filter-cancel>취소</button><button type="button" data-filter-confirm>확인</button></div>`;
    if (!customGroups) popup.dataset.subcategoryFilter = "";
    function align() {
      const r = screen.getBoundingClientRect();
      Object.assign(popup.style, {
        top: `${r.top}px`,
        left: `${r.left}px`,
        width: `${r.width}px`,
        height: `${r.height}px`
      });
    }
    function close() {
      popup.remove(), screen.style.overflowY = overflowBefore, under.inert = inertBefore, window.removeEventListener("resize", align), window.removeEventListener("scroll", align, !0), document.removeEventListener("keydown", keydown), focusBefore && focusBefore.isConnected && focusBefore.focus();
    }
    function keydown(event) {
      if (event.key === "Escape" && (event.preventDefault(), close()), event.key !== "Tab") return;
      const focusable = [...popup.querySelectorAll("button, input")].filter(el => !el.disabled),
        first = focusable[0],
        last = focusable[focusable.length - 1];
      event.shiftKey && document.activeElement === first ? (event.preventDefault(), last.focus()) : !event.shiftKey && document.activeElement === last && (event.preventDefault(), first.focus());
    }
    function summary(g) {
      if (!customGroups) return compactLabel(g, draft[g.key]);
      const labels = draft[g.key].map(v => g.options.find(o => o.value === v)?.label).filter(Boolean);
      return labels.length > 1 ? labels[0] + " + " + (labels.length - 1) : labels[0] || "전체";
    }
    const content = popup.querySelector(".mapp-filter-content");
    let query = "", searching = false, emptyTags = false;
    function drawOptions() {
      const g = groups.find(x => x.key === selected);
      const pool = emptyTags && selected === "labels" ? [] : g.options;
      const options = selected === "labels" && query ? pool.filter(o => tagMatches(o.label, query)) : pool;
      const list = popup.querySelector("[data-filter-options]");
      const allBox = popup.querySelector("[data-filter-all]");
      // 구성원·근무지 선택에서만 기존 전체 선택 동작을 유지한다.
      if (allBox) {
        const shown = options.filter(o => draft[g.key].includes(o.value)).length;
        allBox.disabled = !options.length;
        allBox.checked = !!options.length && shown === options.length;
        allBox.indeterminate = shown > 0 && shown < options.length;
        allBox.onchange = () => {
          const values = options.map(o => o.value);
          draft[g.key] = allBox.checked ? [...new Set([...draft[g.key], ...values])] : draft[g.key].filter(v => !values.includes(v));
          drawOptions();
        };
      }
      const emptyText = selected === "labels" && !pool.length ? "등록된 태그가 없습니다." : "결과가 없습니다.";
      list.innerHTML = options.map(o => `<label class="mapp-filter-option"><input type="checkbox" data-filter-value="${esc(o.value)}"${draft[g.key].includes(o.value) ? " checked" : ""}><span>${esc(o.label)}</span></label>`).join("") || `<p class="mapp-filter-no-options" role="status">${customGroups ? "" : ICON.empty}${emptyText}</p>`;
      function updateMark() {
        if (customGroups) return;
        const current = content.querySelector('[aria-current="true"]');
        current.classList.toggle("has-value", !!draft[g.key].length);
        current.setAttribute("aria-label", g.label + (draft[g.key].length ? " 선택됨" : ""));
      }
      updateMark();
      list.querySelectorAll("[data-filter-value]").forEach(input => input.onchange = () => {
        const value = input.dataset.filterValue;
        draft[g.key] = input.checked ? [...draft[g.key], value] : draft[g.key].filter(v => v !== value);
        if (customGroups) drawOptions();
        else updateMark();
      });
    }
    function navigate(key) {
      if (selected !== key) { query = ""; searching = false; }
      selected = key;
      draw();
    }
    function draw() {
      popup.querySelector("[data-filter-reset]").disabled = !!customGroups && selected === null;
      if (selected === null) {
        content.innerHTML = `<div class="mapp-filter-overview">${groups.map(g => `<button type="button" class="mapp-filter-category" data-filter-category="${g.key}">
          <span class="mapp-filter-category-icon${draft[g.key].length ? " has-value" : ""}">${g.icon || ICON[g.key]}</span><span class="mapp-filter-category-text"><span>${g.label}</span><strong>${esc(summary(g))}</strong></span><span class="mapp-filter-chevron">›</span></button>`).join("")}</div>`;
        content.querySelectorAll("[data-filter-category]").forEach(b => b.onclick = () => navigate(b.dataset.filterCategory));
        content.querySelector("[data-filter-category]")?.focus();
        return;
      }
      const g = groups.find(x => x.key === selected);
      const hasSearch = selected === "labels" && !customGroups && !emptyTags && g.options.length;
      const searchToggle = hasSearch ? `<button type="button" data-filter-search-toggle aria-expanded="${searching}" aria-label="태그 검색 ${searching ? "닫기" : "열기"}">${searching ? "×" : ICON.search}</button>` : "";
      content.innerHTML = `<nav class="mapp-filter-rail" aria-label="필터 카테고리"><button type="button" data-filter-overview aria-label="항목 목록">${ICON.all}</button>
        ${groups.map(x => `<button type="button" class="${x.key === selected ? "active" : ""}${!customGroups && draft[x.key].length ? " has-value" : ""}" data-filter-nav="${x.key}" aria-label="${x.label}${!customGroups && draft[x.key].length ? " 선택됨" : ""}" aria-current="${x.key === selected ? "true" : "false"}">${x.icon || ICON[x.key]}</button>`).join("")}</nav>
        <section class="mapp-filter-options-panel"><h3>${g.label}${searchToggle}</h3>
        ${hasSearch && searching ? `<div class="mapp-directory-search">${ICON.search}<input type="search" data-filter-search placeholder="검색" aria-label="태그 검색" autocomplete="off" value="${esc(query)}"></div>` : ""}
        ${customGroups ? '<label class="mapp-filter-option" style="font-weight:600"><input type="checkbox" data-filter-all><span>전체</span></label>' : ""}
        <div data-filter-options></div></section>`;
      content.querySelector("[data-filter-overview]").onclick = () => navigate(null);
      content.querySelectorAll("[data-filter-nav]").forEach(b => b.onclick = () => navigate(b.dataset.filterNav));
      const toggle = content.querySelector("[data-filter-search-toggle]");
      if (toggle) toggle.onclick = () => {
        searching = !searching;
        query = "";
        draw();
        if (!searching) content.querySelector("[data-filter-search-toggle]").focus();
      };
      const search = content.querySelector("[data-filter-search]");
      if (search) search.oninput = () => { query = search.value; drawOptions(); };
      drawOptions();
      (search || content.querySelector('[aria-current="true"]')).focus();
    }
    if (customGroups) window.MobileCases?.attach(popup, {
      id:'mobile-'+picker+'-filters', title:picker==='worksite'?'근무지 필터':'구성원 필터',
      reference:(picker==='worksite'?'App 공통04':'App 공통03')+' · 1-1번',
      summary:'확인 후 목록에 적용합니다.', sections:[],
      reset(){ draft=normalize(filters,groups); selected=null; draw(); }
    });
    else {
      const group = key => groups.find(g => g.key === key);
      function sample(key, n, text = "", noTags = false) {
        selected = key;
        emptyTags = noTags;
        searching = !!text;
        query = text;
        draft[key] = group(key).options.slice(0, n).map(o => o.value);
        draw();
      }
      window.MobileCases?.attach(popup, {
        get id(){return 'mobile-filter-'+(selected||'overview');},
        get title(){return '필터 · '+(group(selected)?.label||'항목 목록');},
        reference:'App 공통07',
        get summary(){return (platform === 'ios' ? 'iOS' : 'Android') + ' 기준입니다. 확인을 누르면 목록에 적용합니다.';},
        sections:()=>[
          {title:'공통 필터 기준',items:['android','ios'].map(os=>({
            id:'filter-'+os,label:(os==='ios'?'iOS':'Android')+(platform===os?' · 현재':''),reference:'2 · 4-1번',
            run(){platform=os;draw();}
          }))},
          {title:'선택과 검색',items:[
            {id:'filter-none',label:'선택 없음',reference:'4-2번',run(){sample(selected||'status',0);}},
            {id:'filter-partial',label:'두 옵션 선택',reference:'4-2번',run(){sample(selected||'status',2);}},
            {id:'filter-summary',label:'상태·메모 선택 요약',reference:'1 · 2번',run(){sample('status',2);draft.note=['has'];navigate(null);}},
            {id:'tags-search-none',label:'태그 검색 결과 없음',reference:'4-1번',disabled:!group('labels')?.options.length,run(){sample('labels',1,'검색결과없는조건');}},
            {id:'tags-empty',label:'등록된 태그 없음',reference:'4-2번',disabled:!group('labels'),run(){sample('labels',0,'',true);}}
          ]}
        ],
        reset(){platform=initialOS;draft=normalize(filters,groups);emptyTags=false;query="";searching=false;navigate(null);}
      });
    }
    popup.querySelector("[data-filter-reset]").onclick = () => {
      if (selected === null) { draft = normalize(empty(), groups); draw(); }
      else { draft[selected] = []; drawOptions(); }
    }, popup.querySelector("[data-filter-cancel]").onclick = close, popup.querySelector("[data-filter-confirm]").onclick = () => {
      close(), onApply(normalize(draft, groups));
    }, document.body.appendChild(popup), align(), window.addEventListener("resize", align), window.addEventListener("scroll", align, !0), document.addEventListener("keydown", keydown), draw();
  }
  window.MappAssetFilter = {
    empty,
    count,
    config,
    matches,
    buttonHtml,
    appliedHtml,
    wireApplied,
    open
  };
})();
