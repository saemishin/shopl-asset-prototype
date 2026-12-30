(function () {
  const TODAY = /* @__PURE__ */new Date("2026-09-04"),
    {
      assets
    } = window.DATA;
  window.addEventListener("asset-registered", () => render());
  const DEMO_ASSUME_ASSET_MANAGE_PERMISSION = window.AssetPermissionQa?.managePermission ?? !0,
    DEMO_VIEWER_NAME = "김민수",
    memberQaParams = new URLSearchParams(location.search),
    memberQaEnabled = memberQaParams.get("qa") === "member-unavailable",
    memberQaScenario = ["relation", "scope", "partial"].includes(memberQaParams.get("scenario")) ? memberQaParams.get("scenario") : "relation",
    memberQaHiddenCategories = /* @__PURE__ */new Set();
  let memberQaPending = memberQaEnabled;
  const STATUS_LABEL = {
      stock: ["배정 가능", "stock"],
      assigned: ["배정 중", "assigned"],
      repair: ["수리/점검 중", "repair"],
      lost: ["분실", "lost"],
      disposed: ["폐기", "disposed"]
    },
    STATUS_ORDER = ["assigned", "repair", "lost", "disposed", "stock"],
    EXP_LABEL = {
      valid: "유효",
      soon: "만료 예정",
      over: "만료",
      none: "미설정"
    },
    DOWNLOAD_SHEET_LINKS = {
      all: "https://docs.google.com/spreadsheets/d/1UYRvac6KC84vSu5cfjATV2Wb11cAY0_LtjqNHD4YhSk/edit?usp=drive_link",
      product: {
        individual: "https://docs.google.com/spreadsheets/d/1JgWLKfL1mQoEH02LDDxufezknWSjKrh6QthCO6SptXk/edit?usp=drive_link"
      },
      employee: {
        summary: "https://docs.google.com/spreadsheets/d/1pj6N07JExX6p1AqFCahJ9DvxMVcKzgdhS3-J6asFSWE/edit?usp=drive_link",
        full: "https://docs.google.com/spreadsheets/d/1RAQLGs8pIU-obTRmiWTYH5AZbFgjJ47MMTafcnHtlew/edit?usp=drive_link"
      },
      worksite: {
        summary: "https://docs.google.com/spreadsheets/d/10rbRIp_DL3FS-VrtHjV2HXU7VjeQtJilBbHiUFNQkos/edit?usp=drive_link",
        full: "https://docs.google.com/spreadsheets/d/1lCvEopFri1wfkg70Vy5w7xCz8Hq1CWtgcV1Pe5KIJrg/edit?usp=drive_link"
      }
    },
    BULK_REGISTER_SHEET_LINKS = {
      individual: "https://docs.google.com/spreadsheets/d/1bmjjq4zuGAcxDv80f03V52GbNEs6y05nIwzei9boABc/edit?usp=drive_link"
    },
    BULK_EXCEL_MAX_MB = 340,
    BULK_EXCEL_MAX_BYTES = BULK_EXCEL_MAX_MB * 1024 * 1024,
    BULK_EXCEL_NOTICE = `XLSX 형식의 ${BULK_EXCEL_MAX_MB}MB 이하 파일만 업로드할 수 있습니다.`,
    BULK_AI_MAX_PHOTOS = 100,
    BULK_AI_MAX_GROUP_PHOTOS = window.ASSET_PHOTO_MAX_COUNT || 10,
    WS_CODE = {
      강남점: "GN-01",
      판교점: "PG-01",
      본사: "HQ-01",
      역삼점: "YS-01"
    },
    WS_ADDRESS = {
      강남점: "서울특별시 강남구 테헤란로 129",
      판교점: "경기도 성남시 분당구 판교역로 235",
      본사: "서울특별시 중구 을지로 100",
      역삼점: "서울특별시 강남구 역삼로 180"
    },
    MEMBER_INFO = {
      김민수: {
        worksite: "본사", attribute: "정규직",
        team: "개발팀",
        empNo: "2021001",
        phone: "010-2001-1234",
        grade: "Lv.3",
        jobTitle: "매니저"
      },
      이서연: {
        worksite: "판교점", attribute: "정규직",
        team: "디자인팀",
        empNo: "2021015",
        phone: "010-3412-5678",
        grade: "Lv.2",
        jobTitle: "주임"
      },
      박지훈: {
        worksite: "강남점", attribute: "정규직", role: "리더",
        team: "영업팀",
        empNo: "2020032",
        phone: "010-8823-9910",
        grade: "Lv.4",
        jobTitle: "팀장"
      },
      정우성: {
        team: "CS팀",
        empNo: "2022041",
        phone: "010-5567-2231",
        grade: "Lv.1",
        jobTitle: "사원"
      },
      김철수: {
        team: "운영팀",
        empNo: "2019008",
        phone: "010-9012-4456",
        grade: "Lv.5",
        jobTitle: "팀장"
      },
      최유진: {
        team: "개발팀",
        empNo: "2023019",
        phone: "010-6634-8821",
        grade: "Lv.1",
        jobTitle: "사원"
      },
      한소희: {
        team: "디자인팀",
        empNo: "2022055",
        phone: "010-4478-2093",
        grade: "Lv.2",
        jobTitle: "주임"
      },
      오세훈: {
        worksite: "역삼점", attribute: "계약직",
        team: "운영팀",
        empNo: "2018014",
        phone: "010-7712-3345",
        grade: "Lv.4",
        jobTitle: "매니저"
      }
    },
    AVATAR_COLORS = ["#5b8def", "#8f6ef0", "#eb7f8b", "#3fb37f", "#e0a63c", "#4dabf7"];
  function avatarColor(name) {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 997;
    return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
  }
  function memberLabel(name) {
    const retired = ['retired','resigned','inactive'].includes(window.DATA.targetStatuses.employee[name]);
    return bulkEsc(retired ? '[퇴사] ' + window.assetHistoryMaskedName(name) : name);
  }
  function memberIdentity(name) {
    const team = (MEMBER_INFO[name] || {}).team;
    return `<span class="acard-avatar" style="background:${avatarColor(name)}">${bulkEsc(name[0])}</span>
      <div><div class="acard-name">${memberLabel(name)}</div><div class="acard-sub">${bulkEsc(team) || '<span class="muted">—</span>'}</div></div>`;
  }
  const MEMBER_GROUP_TREE = [{
      name: "샤플앤컴퍼니",
      children: [{
        name: "개발팀"
      }, {
        name: "디자인팀"
      }, {
        name: "영업팀",
        children: [{
          name: "국내영업"
        }, {
          name: "해외영업"
        }]
      }, {
        name: "운영팀"
      }, {
        name: "CS팀"
      }]
    }],
    MEMBER_JOB_TITLES = ["직무/직급 없음", "팀장", "매니저", "주임", "사원"],
    SEARCH_PLACEHOLDER = {
      all: "품목명 / 고유관리번호",
      product: "품목명",
      employee: "이름/사번/휴대폰번호",
      worksite: "근무지명/코드"
    },
    RESET_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 1 2.64 6.36"/><path d="M3 20v-6h6"/></svg>',
    SORT_ASC_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V6M5 6l-3 3M5 6l3 3"/><path d="M11 7h4M11 12h7M11 17h10"/></svg>',
    SORT_DESC_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6v12M5 18l-3-3M5 18l3-3"/><path d="M11 7h10M11 12h7M11 17h4"/></svg>',
    SORT_FIELDS = [{
      k: "updatedAt",
      label: "최근 변경일시",
      defDir: "desc"
    }, {
      k: "assetNo",
      label: "고유 관리번호",
      defDir: "asc"
    }, {
      k: "product",
      label: "품목명",
      defDir: "asc"
    }, {
      k: "expiry",
      label: "유효기한",
      defDir: "desc"
    }, {
      k: "createdAt",
      label: "자산 등록일",
      defDir: "desc"
    }],
    SORT_FIELDS_PRODUCT = [{
      k: "updatedAt",
      label: "최근 변경일시",
      defDir: "desc"
    }, {
      k: "product",
      label: "품목명",
      defDir: "asc"
    }],
    SORT_FIELDS_MEMBER = [{
      k: "name",
      label: "이름",
      defDir: "asc"
    }, {
      k: "empNo",
      label: "사번",
      defDir: "asc"
    }],
    SORT_FIELDS_WORKSITE = [{
      k: "name",
      label: "근무지명",
      defDir: "asc"
    }, {
      k: "code",
      label: "근무지 코드",
      defDir: "asc"
    }],
    identityQa = new URLSearchParams(location.search);
  identityQa.has("employee-number") && (window.ASSET_MEMBER_NUMBER_ENABLED = identityQa.get("employee-number") !== "off"), identityQa.has("worksite-code") && (window.ASSET_WORKSITE_CODE_ENABLED = identityQa.get("worksite-code") !== "off");
  const displayField = (a, field) => window.AssetExtra.visible(window.AssetExtra.category(a),field,canManageAssets()),
    productKey = a => encodeURIComponent(JSON.stringify([a.group, a.sub, a.product]));
  function sortFieldsFor(view) {
    return view === "product" ? SORT_FIELDS_PRODUCT : view === "employee" ? SORT_FIELDS_MEMBER.filter(f => f.k !== "empNo" || window.ASSET_MEMBER_NUMBER_ENABLED !== !1) : view === "worksite" ? SORT_FIELDS_WORKSITE.filter(f => f.k !== "code" || window.ASSET_WORKSITE_CODE_ENABLED !== !1) : SORT_FIELDS;
  }
  function expiryKey(d) {
    if (!d) return "none";
    const days = Math.ceil((new Date(d) - TODAY) / 864e5);
    return days < 0 ? "over" : days <= 7 ? "soon" : "valid";
  }
  function expiryCell(d) {
    if (!d) return '<span class="muted">—</span>';
    const k = expiryKey(d);
    return `${window.fmtDate(d)} <span class="badge exp-${k}">${EXP_LABEL[k]}</span>`;
  }
  function holderText(a) {
    const assignment = a.assignments?.[0];
    if (assignment?.employee) {
      const name = assignment.employee;
      const photo = MEMBER_INFO[name]?.photoUrl;
      const avatar = photo
        ? `<img class="overview-avatar" src="${bulkEsc(photo)}" alt="">`
        : window.pickerAvatarHtml(bulkEsc(name), avatarColor(name));
      return `<span class="overview-holder">${avatar}${bulkEsc(name)}</span>`;
    }
    return assignment?.worksite ? bulkEsc(assignment.worksite) : '<span class="muted">—</span>';
  }
  function thumb(a) {
    const ph = window.assetPhotos(a);
    const primary = ph[a._primary || 0];
    if (primary?.src) return '<span class="thumb"><img class="areg-photo-preview" src="' + bulkEsc(primary.src) + '" alt=""></span>';
    return ph.length ? `<span class="thumb" style="background:${ph[a._primary || 0].color}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="m21 16-5-5-9 8"/></svg></span>` : '<span class="thumb empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 15 5-4 4 3 4-4 5 4"/></svg></span>';
  }
  function prodCell(a) {
    return `<div class="prodcell">${thumb(a)}<span class="pname">${bulkEsc(a.product)}</span>${memoCell(a)}</div>`;
  }
  function memoCell(a) {
    return displayField(a,"memo") && window.AssetMemo.has(a.note) ? '<span class="memo-flag"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M9 13h5M9 17h4"/></svg></span>' : "";
  }
  const CATEGORY_ORDER = new Map(window.DATA.categories.map((c, i) => [c.sub, i]));
  function subOrder(sub) {
    return CATEGORY_ORDER.has(sub) ? CATEGORY_ORDER.get(sub) : 999;
  }
  function canManageAssets(){return window.hasPrototypeAssetManagePermission();}
  function canViewCategory(cat) {
    if (!cat || memberQaHiddenCategories.has(JSON.stringify([cat.group, cat.sub]))) return !1;
    if (canManageAssets()) return !0;
    switch (cat.view) {
      case "회사의 모든 구성원":
      case "모든 관리자 및 리더":
        return !0;
      case "특정 관리자/리더":
        return (cat.viewTarget?.members || []).includes(DEMO_VIEWER_NAME);
      case "특정 그룹 및 직무/직급":
        return window.matchesAssetGroupPositionTarget(cat.viewTarget, MEMBER_INFO[DEMO_VIEWER_NAME]?.team, window.ASSET_MEMBER_JOB_TITLES[DEMO_VIEWER_NAME]);
      default:
        return !1;
    }
  }
  function canAssignCategory(cat) {
    if (!cat || !canViewCategory(cat)) return !1;
    if (canManageAssets()) return !0;
    switch (cat.assign) {
      case "회사의 모든 구성원":
      case "모든 관리자 및 리더":
        return !0;
      case "특정 관리자/리더":
        return (cat.assignTarget?.members || []).includes(DEMO_VIEWER_NAME);
      case "특정 그룹 및 직무/직급":
        return window.matchesAssetGroupPositionTarget(cat.assignTarget, MEMBER_INFO[DEMO_VIEWER_NAME]?.team, window.ASSET_MEMBER_JOB_TITLES[DEMO_VIEWER_NAME]);
      default:
        return !1;
    }
  }
  function bulkActions() {
    const actions = [];
    return canManageAssets() && actions.push("일괄 추가"), (canManageAssets() || window.DATA.categories.some(canAssignCategory)) && actions.push("일괄 배정"), actions;
  }
  // 현황 [자산 배정] 메뉴: 직접 배정(자산 배정 Modal)·자산 그룹으로 배정(D-20261102-01)
  function assignActions() {
    const actions = [];
    return (canManageAssets() || window.DATA.categories.some(canAssignCategory)) && actions.push("직접 배정"), window.AssetTemplates && (canManageAssets() || window.AssetTemplates.usableTemplates().length) && actions.push("자산 그룹으로 배정"), actions;
  }
  function viewableCategories() {
    return window.DATA.categories.filter(canViewCategory);
  }
  function hasViewScope() {
    return viewableCategories().length > 0;
  }
  // Mirror the server's refreshed results once on return from an unavailable detail.
  const returning = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  const unavailableIds = new Set(returning ? history.state?.unavailableIds : []);
  function consumeUnavailable() {
    const id = sessionStorage.getItem("asset-unavailable-return");
    if (!id) return;
    sessionStorage.removeItem("asset-unavailable-return");
    unavailableIds.add(id);
  }
  consumeUnavailable();
  function viewableAssets() {
    const categories = new Set(viewableCategories().map(cat => JSON.stringify([cat.group, cat.sub])));
    return assets.filter(a => !a.deleted_at && !unavailableIds.has(a.id) && categories.has(JSON.stringify([a.group, a.sub])));
  }
  let selected = /* @__PURE__ */new Set(),
    activeScreen = new URLSearchParams(location.search).get("screen")==="bulk-register"?"bulk-register":"list",
    qaBulkInitialized = !1,
    bulkAnalyzeTimer = null,
    bulkPhotoSeq = 0,
    bulkGroupSeq = 0,
    designBulkHold = false;
  const bulkRegister = {
      method: "company",
      type: "individual",
      fileName: "",
      file: null, reader: null, fileApplied: false, fileExample: null,
      groups: [],
      selectedPhotos: /* @__PURE__ */new Set(),
      lastSelectedPhoto: null,
      results: /* @__PURE__ */new Map(),
      dirtyGroups: /* @__PURE__ */new Set(),
      attempts: /* @__PURE__ */new Map(),
      errorsOnly: !1,
      excluded: /* @__PURE__ */new Set(),
      selectedRows: /* @__PURE__ */new Set(),
      page: 1,
      pageSize: 300,
      hasAnalyzed: !1,
      duplicateErrors: /* @__PURE__ */new Map()
      // group ID → 오류 필드 Set. 중복은 [저장]을 누를 때 검사한다.
    },
    state = {
      view: memberQaEnabled ? "employee" : "all",
      search: "",
      statFilter: null,
      page: 1,
      pageSize: 20,
      sort: memberQaEnabled ? {
        key: "name",
        dir: "asc"
      } : {
        key: "updatedAt",
        dir: "desc"
      },
      filters: {
        category: [],
        type: [],
        status: [],
        expiry: [],
        labels: [],
        note: []
      },
      productType: "individual"
    };
  if (returning && history.state?.overview) {
    Object.assign(state, history.state.overview);
  }
  // 이전 목업의 유형·보유 필터를 복원하지 않고 현재 제공하는 조건만 유지한다.
  state.productType = "individual";
  state.filters = Object.fromEntries(["category", "status", "expiry", "labels", "note"].map(key => [key, Array.isArray(state.filters?.[key]) ? state.filters[key] : []]));
  state.filters.status = state.filters.status.filter(value => Object.hasOwn(STATUS_LABEL, value));
  state.filters.labels = state.filters.labels.filter(value => window.DATA.tags.includes(value));
  if (state.statFilter) {
    state.statFilter = Object.fromEntries(Object.entries(state.statFilter).filter(([key]) => ["status", "expiry"].includes(key)));
    if (!Object.keys(state.statFilter).length) state.statFilter = null;
  }
  const classificationScopes={all:[],product:[],employee:[],worksite:[]};
  const scopeStorageKey=view=>`asset-classification:${window.AssetPrototypeActor.companyId}:${DEMO_VIEWER_NAME}:${view}`;
  for(const view of Object.keys(classificationScopes)){
    try{
      const stored=JSON.parse(localStorage.getItem(scopeStorageKey(view))||'[]');
      if(!Array.isArray(stored)||!stored.length)continue;
      const allowed=viewableCategories().filter(c=>c.type==='individual').map(c=>scopeKey(c, view));
      const saved=new Set(stored);
      const picked=allowed.filter(key=>saved.has(key));
      const scope=picked.length===allowed.length?[]:picked;
      classificationScopes[view]=scope;
      if(JSON.stringify(scope)!==JSON.stringify(stored))localStorage.setItem(scopeStorageKey(view),JSON.stringify(scope));
    }catch{}
  }
  // 분류 선택만 브라우저에 기억한다. 보기 방식은 진입할 때마다 요약으로 시작한다.
  const targetModes={employee:'summary',worksite:'summary'};
  const isTargetFull=()=>['employee','worksite'].includes(state.view)&&targetModes[state.view]==='full';
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    consumeUnavailable();
    if (isTargetFull()) targetModes.employee = targetModes.worksite = 'summary';
    if (activeScreen === 'list') render();
  });
  function targetModeToggleHtml(filterButton){return `<div class="target-view-row"><div class="seg-toggle" role="tablist">${[['summary','요약'],['full','종합']].map(([k,t])=>`<button type="button" role="tab" data-target-mode="${k}" class="${targetModes[state.view]===k?'active':''}" aria-selected="${targetModes[state.view]===k}">${t}</button>`).join('')}</div>${isTargetFull()?classificationScopeHtml():''}${filterButton}</div>`;}
  function scopedCategories(){const chosen=classificationScopes[state.view]||[];return viewableCategories().filter(c=>c.type==='individual'&&(!chosen.length||chosen.includes(scopeKey(c))));}
  function classificationScopeHtml() {
    const chosen = classificationScopes[state.view] || [];
    const candidates = viewableCategories();
    const first = (isTargetFull() ? orderedTargetCategories(candidates) : candidates).find(c => chosen.includes(scopeKey(c)));
    const label = first ? bulkEsc(first.sub) + (chosen.length > 1 ? ' +' + (chosen.length - 1) : '') : '전체';
    const clearable = ['all','product','employee','worksite'].includes(state.view);
    return `<div class="overview-scope">${clearable ? '' : '<span>분류</span>'}<button type="button" class="btn sm" id="classification-scope" aria-label="분류 선택: ${label}">${label} ▾</button>${clearable && first ? '<button class="btn sm" id="scope-clear" aria-label="전체 분류로 복귀">×</button>' : ''}</div>`;
  }
  function openDetail(id) {
    // Keep a separate snapshot per browser history entry, including the full result order across pages.
    history.replaceState({...history.state, overview: state, unavailableIds: [...unavailableIds]}, "");
    const order = sortList(getFiltered()).map(a => a.id);
    sessionStorage.setItem("asset-detail-entry", JSON.stringify({id, order, from: location.href}));
    location.href = "asset-detail.html?id=" + encodeURIComponent(id);
  }
  let productGroupsByKey = /* @__PURE__ */new Map(),
    memberRowsByName = /* @__PURE__ */new Map(),
    worksiteRowsByName = /* @__PURE__ */new Map();
  function sortList(list) {
    const {
        key,
        dir
      } = state.sort,
      mul = dir === "asc" ? 1 : -1,
      value = a => key === "expiry" && !displayField(a, "expiry") ? "" : a[key] || "",
      tie = (a, b) => {
        if (["employee", "worksite"].includes(state.view)) {
          const field = state.view === "employee" && window.ASSET_MEMBER_NUMBER_ENABLED !== !1 ? "empNo" : state.view === "worksite" && window.ASSET_WORKSITE_CODE_ENABLED !== !1 ? "code" : "name";
          return !a[field] && b[field] ? 1 : a[field] && !b[field] ? -1 : String(a[field] || a.name || "").localeCompare(String(b[field] || b.name || ""), "ko");
        }
        return String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")) || String(a.id || "").localeCompare(String(b.id || ""));
      };
    return [...list].sort((a, b) => {
      const va = value(a),
        vb = value(b);
      return !va && !vb ? tie(a, b) : va ? vb ? String(va).localeCompare(String(vb), "ko") * mul || tie(a, b) : -1 : 1;
    });
  }
  function emptyFilters() {
    return {
      category: [],
      type: [],
      status: [],
      expiry: [],
      labels: [],
      note: []
    };
  }
  function getFiltered(forStats=false) {
 const f=state.filters,scope=['employee','worksite'].includes(state.view)&&!isTargetFull()?[]:classificationScopes[state.view]||[],q=forStats?'':state.search.trim().toLowerCase();
 return viewableAssets().filter(a=>{
  if(scope.length&&!scope.includes(scopeKey(a)))return false;
  if(!forStats&&state.statFilter){const p=state.statFilter;if(p.status&&!p.status.includes(a.status)||p.expiry&&(!displayField(a,'expiry')||!p.expiry.includes(expiryKey(a.expiry))))return false;}
  return !(f.status.length&&!f.status.includes(a.status)||f.expiry.length&&(!displayField(a,'expiry')||!f.expiry.includes(expiryKey(a.expiry)))||f.note.length&&(!displayField(a,'memo')||!f.note.includes(window.AssetMemo.has(a.note)?'has':'none'))||f.labels.length&&(!displayField(a,'tags')||f.labels.some(l=>!(a.labels||[]).includes(l)))||q&&state.view==='all'&&!`${a.product} ${a.assetNo||''}`.toLowerCase().includes(q)||q&&state.view==='product'&&!a.product.toLowerCase().includes(q));
 });
}
  function activeFilterCount() {
    const f = state.filters;
    if (state.view === 'worksite') return Object.values(f.worksite || {}).reduce((n,values) => n + values.length, 0);
    if (state.view === 'employee' && f.member) {
      return Object.values(f.member.values).reduce((n,values) => n + values.length,0) + Number(!f.member.leaders) + Number(!f.member.retired);
    }
    return f.status.length + f.expiry.length + f.labels.length + f.note.length;
  }
  function pageSlice(arr) {
    const totalPages = Math.max(1, Math.ceil(arr.length / state.pageSize));
    state.page > totalPages && (state.page = totalPages), state.page < 1 && (state.page = 1);
    const start = (state.page - 1) * state.pageSize;
    return arr.slice(start, start + state.pageSize);
  }
  const CARET = '<svg class="th-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  function view_all(list) {
    const canDelete = canManageAssets(),
      head = `<tr>
      ${canDelete ? '<th class="td-check"><input type="checkbox" data-check-all aria-label="전체 선택"></th>' : ""}
      <th class="overview-no">No.</th><th>품목명</th><th>분류</th><th>고유관리번호</th><th>상태</th>
      <th>배정 대상</th><th>유효기한</th><th>태그</th><th>등록일</th></tr>`,
      rows = pageSlice(sortList(list)).map((a, index) => {
        const st = `<span class="badge ${STATUS_LABEL[a.status][1]}">${STATUS_LABEL[a.status][0]}</span>`;
        return `<tr class="clickable" data-id="${a.id}">
        ${canDelete ? `<td class="td-check"><input type="checkbox" data-check data-id="${a.id}" aria-label="선택"></td>` : ""}
        <td>${(state.page - 1) * state.pageSize + index + 1}</td>
        <td>${prodCell(a)}</td>
        <td>${a.group} <span class="muted">›</span> ${a.sub}</td>
        <td>${a.assetNo || '<span class="muted">—</span>'}</td>
        <td>${st}</td>
        <td>${holderText(a)}</td>
        <td>${expiryCell(displayField(a, "expiry") ? a.expiry : "")}</td>
        <td>${displayField(a,"tags")?window.AssetChipLayout.labelsCell(a.labels,bulkEsc):"—"}</td>
        <td>${window.fmtDate(a.createdAt)}</td>
      </tr>`;
      }).join("");
    return {
      head,
      rows,
      count: list.length
    };
  }
  function groupByProduct(list) {
    const allowed=new Set(viewableCategories().map(c=>JSON.stringify([c.group,c.sub]))),scope=classificationScopes.product||[],q=state.search.trim().toLowerCase();
    const definitions=window.AssetProducts.all().filter(p=>allowed.has(JSON.stringify([p.group,p.sub]))&&(!scope.length||scope.includes(`${p.group}/${p.sub}`))&&(!q||p.name.toLowerCase().includes(q)));
    const map = new Map(definitions.map(p=>[productKey({group:p.group,sub:p.sub,product:p.name}),{id:p.id,product:p.name,group:p.group,sub:p.sub,updatedAt:p.updatedAt,list:[]}]));
    list.forEach(a => {
      const key = productKey(a);
      map.has(key) || map.set(key, {
        product: a.product,
        group: a.group,
        sub: a.sub,
        type: a.type,
        list: []
      }), map.get(key).list.push(a);
    });
    const groups = [...map.values()];
    return groups.forEach(g => {
      g.updatedAt = g.list.reduce((max, a) => a.updatedAt > max ? a.updatedAt : max, g.updatedAt || "");
    }), groups;
  }
  function view_product(list) {
    return view_product_individual(list);
  }
  function view_product_individual(list) {
    const head = `<tr><th>품목명</th><th>분류</th><th class="num">자산 수</th>
      ${STATUS_ORDER.map(status => `<th class="num"><span class="product-status ${status}">${STATUS_LABEL[status][0]}</span></th>`).join("")}</tr>`,
      groups = groupByProduct(list.filter(a => !0)),
      sorted = sortList(groups),
      paged = pageSlice(sorted);
    productGroupsByKey = new Map(paged.map(g => [productKey(g), g]));
    const rows = paged.map(g => {
      const counts = {
        assigned: 0,
        stock: 0,
        repair: 0,
        lost: 0,
        disposed: 0
      };
      return g.list.forEach(a => {
        counts[a.status] = (counts[a.status] || 0) + 1;
      }), `<tr class="clickable" data-pkey="${productKey(g)}">
        <td><div class="prodcell">${window.assetProductThumbnail(g.list)}<span class="pname">${window.AssetExtra.esc(g.product)}</span></div></td>
        <td>${g.group} <span class="muted">›</span> ${g.sub}</td>
        <td class="num">${g.list.length}</td>
        <td class="num">${counts.assigned}</td>
        <td class="num">${counts.repair}</td>
        <td class="num">${counts.lost}</td>
        <td class="num">${counts.disposed}</td>
        <td class="num">${counts.stock}</td>
      </tr>`;
    }).join("");
    return {
      head,
      rows,
      count: groups.length
    };
  }
  // Keep parent and child distinct even when a category name contains a slash.
  function categoryPair({group, sub}) {
    return JSON.stringify([group, sub]);
  }
  function scopeKey(category, view = state.view) {
    const {group, sub} = category;
    if (['employee', 'worksite'].includes(view) && (group.includes('/') || sub.includes('/'))) {
      return categoryPair(category);
    }
    return `${group}/${sub}`;
  }
  function orderedTargetCategories(categories) {
    const parents = new Map();
    for (const category of categories) {
      if (!parents.has(category.group)) parents.set(category.group, []);
      parents.get(category.group).push(category);
    }
    return [...parents.values()].flat();
  }
  function assignedGroups(items) {
    const categories = new Map();
    for (const item of items) {
      const id = categoryPair(item.asset);
      if (!categories.has(id)) categories.set(id, []);
      categories.get(id).push(item);
    }
    return orderedTargetCategories(window.DATA.categories)
      .filter(category => categories.has(categoryPair(category)))
      .map(category => ({category, rows: categories.get(categoryPair(category))}));
  }
  function assetsSummaryCell(items) {
    if (!items.length) return '<span class="muted">—</span>';
    const chips = assignedGroups(items).map(({category, rows}) =>
      `<span class="chip">${bulkEsc(category.sub)} ${rows.length}</span>`);
    return `<span class="asset-fit-chips">${chips.join("")}<span class="chip" data-chip-rest hidden></span></span>`;
  }

  function openAssignedAssetsModal(headerHtml, items) {
    const back = modal(`<div class="modal assigned-modal" role="dialog" aria-modal="true" aria-labelledby="assigned-title">
      <div class="help-modal-head"><h3 id="assigned-title">배정 자산</h3><button type="button" data-close aria-label="닫기">×</button></div>
      <div class="modal-info-box">${headerHtml}</div>
      <div class="assigned-query"><input class="search" data-assigned-search aria-label="품목명 또는 고유관리번호 검색" placeholder="품목명/고유관리번호"></div>
      <div data-assigned-list></div>
    </div>`, {closeOnBackdrop: true});
    bindMemberProfiles(back);
    const query = back.querySelector('[data-assigned-search]');
    const list = back.querySelector('[data-assigned-list]');
    const collapsed = new Set();
    let source = items;
    function assetRow({asset, since}) {
      const [status, style] = STATUS_LABEL[asset.status];
      const link = asset.id ? `href="asset-detail.html?id=${encodeURIComponent(asset.id)}" target="_blank" rel="noopener"` : '';
      return `<a class="assign-row" ${link}>
        <span class="assign-number">${bulkEsc(asset.assetNo)}</span>
        <span class="assign-meta"><span class="badge ${style}">${bulkEsc(status)}</span>
          <span class="assign-date">${since ? bulkEsc(since.replaceAll('-', '.')) : '—'}</span></span>
      </a>`;
    }
    function products(rows) {
      const grouped = new Map();
      for (const item of rows) {
        const name = item.asset.product;
        if (!grouped.has(name)) grouped.set(name, []);
        grouped.get(name).push(item);
      }
      return [...grouped].sort(([a], [b]) => a.localeCompare(b, 'ko')).map(([name, units]) => {
        units.sort((a,b) => String(a.asset.assetNo || '').localeCompare(b.asset.assetNo || '', 'ko'));
        return `<section class="assigned-product">
          <h4><span>${bulkEsc(name)}</span> <span class="assigned-count">(${units.length})</span></h4>
          ${units.map(assetRow).join('')}
        </section>`;
      }).join('');
    }
    function draw() {
      const term = query.value.trim().toLowerCase();
      const hits = source.filter(({asset}) => !term ||
        [asset.product, asset.assetNo].some(v => String(v || '').toLowerCase().includes(term)));
      list.innerHTML = assignedGroups(hits).map(({category, rows}, index) => {
        const key = categoryPair(category);
        const closed = !term && collapsed.has(key);
        return `<div class="assign-group">
          <button type="button" class="assign-group-label" data-assigned-group="${bulkEsc(key)}"
              aria-expanded="${!closed}" aria-controls="assigned-items-${index}">
            <span class="assign-chevron" aria-hidden="true">${closed ? '▸' : '▾'}</span>
            <span>${bulkEsc(category.group)} › ${bulkEsc(category.sub)}&nbsp;${rows.length}</span>
          </button>
          <div id="assigned-items-${index}" class="assign-group-body"${closed ? ' hidden' : ''}>${products(rows)}</div>
        </div>`;
      }).join('') || '<p class="assigned-empty">결과가 없습니다.</p>';
      list.scrollTop = 0;
    }
    list.onclick = event => {
      const toggle = event.target.closest('[data-assigned-group]');
      if (!toggle) return;
      const group = toggle.nextElementSibling;
      group.hidden = !group.hidden;
      toggle.setAttribute('aria-expanded', String(!group.hidden));
      toggle.querySelector('.assign-chevron').textContent = group.hidden ? '▸' : '▾';
      if (!query.value.trim()) {
        const key = toggle.dataset.assignedGroup;
        if (group.hidden) collapsed.add(key);
        else collapsed.delete(key);
      }
    };
    query.oninput = draw;
    draw();

    if (!window.DashboardCases) return;
    const sample = items[0];
    const preview = (rows = items, term = '', closeAll = false) => {
      source = rows;
      collapsed.clear();
      if (closeAll) rows.forEach(item => collapsed.add(categoryPair(item.asset)));
      query.value = term;
      draw();
    };
    const demo = (n, long = false) => ({...sample, asset: {...sample.asset, id: null,
      product: long ? 'W'.repeat(50) : sample.asset.product,
      assetNo: long ? 'W'.repeat(30) : 'DEMO-' + String(n).padStart(4, '0')}});
    const seenProducts = new Map();
    let hit = sample;
    for (const item of items) {
      const {group, sub, product} = item.asset;
      const key = JSON.stringify([group, sub, product]);
      if (seenProducts.has(key)) {
        hit = seenProducts.get(key);
        break;
      }
      seenProducts.set(key, item);
    }
    window.DashboardCases.attach(back, {
      reference: 'Web 공통04', reset: () => preview(), handlesSearch: true,
      summary: '선택한 대상의 배정 자산을 확인합니다. 예시용 가상 번호는 상세 이동을 제공하지 않습니다.',
      cases: [
        ['assigned-open', '전체 펼침', '3번', () => preview()],
        ['assigned-closed', '전체 접힘', '3번', () => preview(items, '', true)],
        ['assigned-grouped', '동일 품목 두 대', '3번', () => preview([demo(1), demo(2)])],
        ['search-clear', '검색어 없음', '2번', () => { query.value = ''; draw(); }],
        ['search-hit', '일부 검색 결과', '2번', () => preview(items, hit.asset.product)],
        ['search-empty', '검색 결과 없음', '2번', () => preview(items, '일치하는 결과 없음 999')],
        ['assigned-match', '접힌 분류 내 번호 검색', '2·3번', () => preview(items, hit.asset.assetNo, true)],
        ['assigned-long', '긴 품목명·고유관리번호', '3번', () => preview([demo(1, true)])],
        ['assigned-many', '다수 자산 · 목록 스크롤', '3번', () => preview(Array.from({length: 100}, (_,i) => demo(i+1)))]
      ]
    });
  }
  function currentTargetItems(target, name) {
    const scope = isTargetFull() ? classificationScopes[state.view] : [];
    return viewableAssets()
      .filter(asset => !scope.length || scope.includes(scopeKey(asset)))
      .flatMap(asset => (asset.assignments || [])
        .filter(relation => relation[target] === name)
        .map(({since}) => ({asset, since})));
  }

  function openMemberUnavailableModal(view = "employee") {
    const back = modal(`
      <div class="modal sm" role="dialog" aria-modal="true" aria-describedby="member-unavailable-body">
        <div class="body" id="member-unavailable-body">설정이 변경되었습니다. 잠시 후 다시 시도해주세요.</div>
        <div class="foot"><button type="button" class="btn primary" data-member-refresh>확인</button></div>
      </div>`, {
        closeOnBackdrop: !1
      }),
      confirm = back.querySelector("[data-member-refresh]");
    back.addEventListener("keydown", event => {
      (event.key === "Escape" || event.key === "Tab") && (event.preventDefault(), confirm.focus());
    }), confirm.onclick = () => {
      back.remove(), state.view = view, state.search = "", state.filters = emptyFilters(), state.statFilter = null, state.sort = {
        key: "name",
        dir: "asc"
      }, state.pageSize = 20, state.page = 1, render();
    }, confirm.focus();
    window.DashboardCases?.attach(back, {title: "조회 불가 안내", reference: "Web 공통05 · Case 1-2",
      summary: "확인 후 현재 탭에서 검색·필터를 초기화하고 목록과 건수를 다시 조회합니다."});
  }
  function simulateMemberChange(name, items) {
    if (!memberQaPending) return;
    if (memberQaPending = !1, memberQaScenario === "scope") {
      items.forEach(item => memberQaHiddenCategories.add(JSON.stringify([item.asset.group, item.asset.sub])));
      return;
    }
    const retainedAsset = memberQaScenario === "partial" ? items[0]?.asset : null;
    assets.forEach(asset => {
      if (asset === retainedAsset) return;
      const field = "assignments";
      asset[field] = (asset[field] || []).filter(relation => relation.employee !== name), !asset[field].length && (asset.status === "assigned" || asset.status === "held") && (asset.status = "stock");
    });
  }
  function mountMemberQaPanel() {
    if (window.PrototypeQa || !memberQaEnabled || document.getElementById("member-unavailable-qa")) return;
    const panel = document.createElement("aside");
    panel.id = "member-unavailable-qa", panel.className = "permission-qa-panel", panel.setAttribute("aria-label", "구성원별 7-3 QA");
    const scenarios = [["relation", "배정 관계 종료"], ["scope", "조회 범위 변경"], ["partial", "일부 관계 유지"]];
    panel.innerHTML = `<div class="permission-qa-head"><strong>구성원별 7-3 QA</strong><button type="button" aria-label="QA 종료">×</button></div>
      <p style="margin:0 0 8px">구성원 행을 눌러 확인하세요.</p>
      <div class="permission-qa-actions">${scenarios.map(([key, label]) => `<button type="button" data-member-scenario="${key}" aria-pressed="${key === memberQaScenario}">${label}</button>`).join("")}</div>`, panel.querySelectorAll("[data-member-scenario]").forEach(button => button.onclick = () => {
      const url = new URL(location.href);
      url.searchParams.set("scenario", button.dataset.memberScenario), location.href = url.toString();
    }), panel.querySelector("[aria-label='QA 종료']").onclick = () => {
      const url = new URL(location.href);
      url.searchParams.delete("qa"), url.searchParams.delete("scenario"), location.href = url.toString();
    }, document.body.appendChild(panel);
  }
  function targetFullTable(heads, cells, rows, keyAttr) {
    const groups = new Map();
    for (const cat of scopedCategories()) {
      if (!groups.has(cat.group)) groups.set(cat.group, []);
      groups.get(cat.group).push(cat);
    }
    const categories = [...groups.values()].flat();
    const columns = [...heads, {label:'총합', w:72}];
    const attrs = columns.map(({w}, i) => {
      const width = `min-width:${w}px;max-width:${w}px`;
      if (i === 0) return `class="tf-sticky tf-sticky-last" style="left:0;${width}"`;
      return `${i === heads.length ? 'class="num" ' : ''}style="${width}"`;
    });
    const head = `<tr>${columns.map((h,i) => `<th rowspan="2" ${attrs[i]}>${h.label}</th>`).join('')}${[...groups].map(([name,cats]) => `<th class="tf-group" scope="colgroup" colspan="${cats.length}">${bulkEsc(name)}</th>`).join('')}</tr>
      <tr>${categories.map(c => `<th class="num tf-sub">${bulkEsc(c.sub)}</th>`).join('')}</tr>`;
    const body = rows.map(row => {
      const counts = new Map();
      const key = categoryPair;
      for (const {asset} of row.items) counts.set(key(asset), (counts.get(key(asset)) || 0) + 1);
      const values = categories.map(c => counts.get(key(c)) || 0);
      const leadingCells = [...cells(row),values.reduce((sum,n) => sum+n,0)];
      return `<tr class="clickable" ${keyAttr}="${bulkEsc(row.name)}">${leadingCells.map((v,i) => `<td ${attrs[i]}>${v}</td>`).join('')}${values.map(n => `<td class="num${n ? '' : ' tf-zero'}">${n}</td>`).join('')}</tr>`;
    }).join('');
    return {head, rows:body, cols:columns.length + categories.length};
  }
  function bindMemberProfiles(root) {
    root.querySelectorAll('[data-profile]').forEach(button => button.onclick = e => {
      e.stopPropagation();
      const name = button.dataset.profile, info = MEMBER_INFO[name] || {};
      const card = document.getElementById('member-profile'), rect = button.getBoundingClientRect();
      card.innerHTML = `<strong>${memberLabel(name)}</strong><p>${bulkEsc([info.team,info.jobTitle].filter(Boolean).join(' · '))}</p><p>${bulkEsc(info.phone || '—')}</p><a href="member-detail.html?name=${encodeURIComponent(name)}">구성원 상세</a>`;
      card.style.left = Math.min(rect.left,window.innerWidth - 232) + 'px';
      card.style.top = (rect.bottom + 134 < window.innerHeight ? rect.bottom : Math.max(0, rect.top - 134)) + 'px';
    });
  }
  function memberProfileTrigger(name) {
    return `<button type="button" class="acard-id member-profile-trigger" data-profile="${bulkEsc(name)}" popovertarget="member-profile">${memberIdentity(name)}</button>`;
  }
  function view_employee(list) {
    const map = /* @__PURE__ */new Map();
    list.forEach(a => {
      (a.assignments || []).forEach(x => {
        x.employee && (map.has(x.employee) || map.set(x.employee, {
          name: x.employee,
          empNo: (MEMBER_INFO[x.employee] || {}).empNo || "",
          items: []
        }), map.get(x.employee).items.push({
          sub: a.sub,
          qty: 1,
          since: x.since,
          asset: a
        }));
      });
    });
    const head = `<tr><th>이름</th>${window.ASSET_MEMBER_NUMBER_ENABLED !== !1 ? "<th>사번</th>" : ""}<th>휴대폰번호</th><th class="num">배정 자산 수</th><th>배정 자산</th></tr>`,
      q = state.search.trim().toLowerCase(),
      rowsArr = [...map.values()].filter(r => {
        if (!memberMatches(r.name)) return false;
        if (!q) return !0;
        const info = MEMBER_INFO[r.name] || {};
        return r.name.toLowerCase().includes(q) || (info.empNo || "").toLowerCase().includes(q) || (info.phone || "").includes(q);
      }),
      sorted = sortList(rowsArr),
      paged = pageSlice(sorted);
    memberRowsByName = new Map(paged.map(r => [r.name, r]));
    if (isTargetFull()) {
      const withNo = window.ASSET_MEMBER_NUMBER_ENABLED !== !1,
        heads = [{ label: "이름", w: 170 }, ...(withNo ? [{ label: "사번", w: 100 }] : []), { label: "휴대폰번호", w: 140 }],
        t = targetFullTable(heads, r => { const info = MEMBER_INFO[r.name] || {}; return [memberProfileTrigger(r.name), ...(withNo ? [info.empNo || '<span class="muted">—</span>'] : []), info.phone || '<span class="muted">—</span>']; }, paged, 'data-mkey');
      return { ...t, count: rowsArr.length };
    }
    const rows = paged.map(r => {
      const info = MEMBER_INFO[r.name] || {};
      return `<tr class="clickable" data-mkey="${bulkEsc(r.name)}">
        <td>${memberProfileTrigger(r.name)}</td>
        ${window.ASSET_MEMBER_NUMBER_ENABLED !== !1 ? `<td>${info.empNo || '<span class="muted">—</span>'}</td>` : ""}
        <td>${info.phone || '<span class="muted">—</span>'}</td>
        <td class="num">${r.items.length}</td>
        <td>${assetsSummaryCell(r.items)}</td>
      </tr>`;
    }).join("");
    return {
      head,
      rows,
      count: rowsArr.length
    };
  }
  function view_worksite(list) {
    const map = /* @__PURE__ */new Map();
    list.forEach(a => {
      (a.assignments || []).forEach(x => {
        x.worksite && worksiteMatches(x.worksite) && (map.has(x.worksite) || map.set(x.worksite, {
          name: x.worksite,
          code: WS_CODE[x.worksite] || "",
          items: []
        }), map.get(x.worksite).items.push({
          sub: a.sub,
          qty: 1,
          since: x.since,
          asset: a
        }));
      });
    });
    const head = `<tr><th>근무지명</th>${window.ASSET_WORKSITE_CODE_ENABLED !== !1 ? "<th>근무지 코드</th>" : ""}<th class="num">배정 자산 수</th><th>배정 자산</th></tr>`,
      q = state.search.trim().toLowerCase(),
      rowsArr = [...map.values()].filter(r => q ? r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q) : !0),
      sorted = sortList(rowsArr),
      paged = pageSlice(sorted);
    worksiteRowsByName = new Map(paged.map(r => [r.name, r]));
    if (isTargetFull()) {
      const withCode = window.ASSET_WORKSITE_CODE_ENABLED !== !1,
        heads = [{label:'근무지', w:200}],
        t = targetFullTable(heads, r => [worksiteLink(r.name) + (withCode ? `<div class="acard-sub">${bulkEsc(r.code || '—')}</div>` : '')], paged, 'data-wkey');
      return { ...t, count: rowsArr.length };
    }
    const rows = paged.map(r => `<tr class="clickable" data-wkey="${bulkEsc(r.name)}">
      <td>${worksiteLink(r.name)}</td>
      ${window.ASSET_WORKSITE_CODE_ENABLED !== !1 ? `<td>${r.code || '<span class="muted">—</span>'}</td>` : ""}
      <td class="num">${r.items.length}</td>
      <td>${assetsSummaryCell(r.items)}</td>
    </tr>`).join("");
    return {
      head,
      rows,
      count: rowsArr.length
    };
  }
  function currentView() {
    const list = getFiltered();
    if (state.view === "all") return view_all(list);
    if (state.view === "product") return view_product(list);
    if (state.view === "employee") return view_employee(list);
    if (state.view === "worksite") return view_worksite(list);
  }
  function sortHtml() {
    if (!["all", "product", "employee", "worksite"].includes(state.view)) return "";
    const cur = sortFieldsFor(state.view).find(f => f.k === state.sort.key) || sortFieldsFor(state.view)[0];
    return state.sort.key = cur.k, `
      <div class="sortbar">
        <button class="sort-key-btn" id="sort-key-btn">${cur.label}${CARET}</button>
        <div class="sort-dir-group">
          <button class="sort-dir-btn ${state.sort.dir === "asc" ? "active" : ""}" data-dir="asc" aria-label="오름차순">${SORT_ASC_ICON}</button>
          <button class="sort-dir-btn ${state.sort.dir === "desc" ? "active" : ""}" data-dir="desc" aria-label="내림차순">${SORT_DESC_ICON}</button>
        </div>
      </div>`;
  }
  function openSortKeyMenu(anchor) {
    document.querySelectorAll(".dropdown-menu").forEach(m => m.remove());
    const menu = document.createElement("div");
    menu.className = "dropdown-menu", menu.innerHTML = sortFieldsFor(state.view).map(f => `<button data-k="${f.k}" class="${state.sort.key === f.k ? "active" : ""}">${f.label}</button>`).join("");
    const r = anchor.getBoundingClientRect();
    menu.style.cssText = `position:fixed;top:${r.bottom + 4}px;left:${r.left}px;min-width:${Math.max(r.width, 120)}px`, document.body.appendChild(menu), menu.querySelectorAll("button").forEach(b => b.onclick = () => {
      menu.remove(), state.sort.key = b.dataset.k, state.sort.dir = sortFieldsFor(state.view).find(f => f.k === b.dataset.k).defDir, state.page = 1, render();
    }), setTimeout(() => {
      const close = e => {
        menu.contains(e.target) || (menu.remove(), document.removeEventListener("click", close));
      };
      document.addEventListener("click", close);
    });
  }
  function pageNumbers(page, totalPages) {
    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
    return Array.from({length: Math.min(totalPages, 5)}, (_, i) => start + i);
  }
  function pagerHtml(total, leftActionsHtml = "") {
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize)),
      p = state.page,
      pages = pageNumbers(p, totalPages);
    const btn = (label, target, disabled, cls = "") => `<button data-page="${target}" ${disabled ? "disabled" : ""} class="${cls}">${label}</button>`;
    return `
      <div class="pager">
        ${leftActionsHtml ? `<span class="pager-actions">${leftActionsHtml}</span>` : ""}
        ${btn("«", 1, p === 1)}
        ${btn("‹", p - 1, p === 1)}
        ${pages.map(n => btn(n, n, !1, n === p ? "active" : "")).join("")}
        ${btn("›", p + 1, p === totalPages)}
        ${btn("»", totalPages, p === totalPages)}
        <span class="pagesize"><select id="page-size">
          ${[20, 50, 100].map(n => `<option value="${n}" ${state.pageSize === n ? "selected" : ""}>${n}</option>`).join("")}
        </select></span>
      </div>`;
  }
  function filterChips(){const esc=window.AssetExtra.esc,f=state.filters,chips=[],push=(k,label,v)=>chips.push(`<span class="fchip">${esc(label)}<button data-clear='${esc(JSON.stringify({k,v}))}'>✕</button></span>`);f.status.forEach(v=>push('status',STATUS_LABEL[v][0],v));f.expiry.forEach(v=>push('expiry',EXP_LABEL[v],v));f.labels.forEach(v=>push('labels',v,v));f.note.forEach(v=>push('note',v==='has'?'있음':'없음',v));return chips.length?`<div class="filterbar"><button class="filter-reset" id="filter-reset" aria-label="필터 전체 해제">${RESET_ICON}</button>${chips.join('')}</div>`:'';}
  function tableInner(v) {
    const filtering = (isTargetFull() && classificationScopes[state.view].length > 0) || activeFilterCount() > 0 || !!state.statFilter || !!state.search.trim(),
      emptyMsg = hasViewScope() ? filtering ? "결과가 없습니다." : ["employee", "worksite"].includes(state.view) ? "표시할 목록이 없습니다." : state.view === "product" ? "등록된 품목이 없습니다." : "등록된 자산이 없습니다." : "조회 가능한 자산이 없습니다.",
      empty = `<tr><td colspan="${v.cols ? v.cols : state.view === "product" ? 8 : state.view === "employee" ? 4 : state.view === "worksite" ? 3 : canManageAssets() ? 10 : 9}" style="text-align:center;color:var(--text-mut);padding:32px">${emptyMsg}</td></tr>`;
    return `<table class="${state.view === "product" ? `tbl-product tbl-product-${state.productType}` : `tbl-${state.view}${isTargetFull() ? " tbl-target-full" : ""}`}"><thead>${v.head}</thead><tbody>${v.rows || empty}</tbody></table>`;
  }
  function typeToggleHtml() {
    return "";
  }
  function bindRows(scope) {
    scope.querySelectorAll("tbody tr[data-id]").forEach(tr => tr.onclick = () => {
      openDetail(tr.dataset.id);
    });
  }
  function bindBulkSelect(scope) {
    const deleteBtn = document.getElementById("btn-bulk-delete");
    if (!deleteBtn) return;
    const checkAll = scope.querySelector("[data-check-all]"),
      rowChecks = () => [...scope.querySelectorAll("tbody [data-check]")];
    function syncHeader() {
      const boxes = rowChecks(),
        checkedCount = boxes.filter(b => b.checked).length;
      checkAll.checked = boxes.length > 0 && checkedCount === boxes.length, checkAll.indeterminate = checkedCount > 0 && checkedCount < boxes.length;
    }
    rowChecks().forEach(cb => {
      cb.addEventListener("click", e => e.stopPropagation()), cb.addEventListener("change", () => {
        cb.checked ? selected.add(cb.dataset.id) : selected.delete(cb.dataset.id), deleteBtn.disabled = selected.size === 0, syncHeader();
      });
    }), checkAll && (checkAll.addEventListener("click", e => e.stopPropagation()), checkAll.addEventListener("change", () => {
      rowChecks().forEach(cb => {
        cb.checked = checkAll.checked, checkAll.checked ? selected.add(cb.dataset.id) : selected.delete(cb.dataset.id);
      }), deleteBtn.disabled = selected.size === 0, checkAll.indeterminate = !1;
    })), deleteBtn.onclick = () => {
      if (!selected.size) return;
      const ids = [...selected];
      // Web02 15-4: recheck the same IDs before opening and before committing.
      function targets(missing) {
        if (missing) unavailableIds.add(ids[0]); // Simulate another administrator's deletion.
        const byId = new Map(viewableAssets().map(asset => [asset.id, asset]));
        const rows = ids.map(id => byId.get(id));
        if (rows.every(Boolean)) return rows;
        render(); // Clears selection, preserves the current list controls.
        toast("설정이 변경되었습니다. 잠시 후 다시 시도해주세요.");
        return null;
      }
      if (!targets(deleteBtn.dataset.previewMissing === "1")) return;
      openBulkDeleteAssetModal(simulateMissing => {
        const rows = targets(simulateMissing);
        if (!rows) return;
        rows.forEach(asset => window.archiveDeletedAsset(asset, "dana"));
        toast("삭제되었습니다.");
        render();
      });
    };
  }
  const WARN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 9v4M12 16.5h.01M10.3 3.9 2.5 17.5a1.7 1.7 0 0 0 1.47 2.55h16.06a1.7 1.7 0 0 0 1.47-2.55L13.7 3.9a1.7 1.7 0 0 0-2.94 0z"/></svg>';
  function openBulkDeleteAssetModal(onConfirm) {
    const cb = document.createElement("div");
    cb.className = "modal-back", cb.style.zIndex = 340, cb.innerHTML = `
      <div class="modal" style="width:380px">
        <h3>자산을 삭제하시겠습니까?</h3>
        <div class="body">
          <div class="danger-note">${WARN_ICON}<span>삭제한 자산은 복구할 수 없으며, 다른 자산과의 연결도 모두 해제됩니다.</span></div>
          <div class="field" style="margin-top:14px;margin-bottom:0">
            <input type="text" data-del-input placeholder="입력">
          </div>
          <p class="muted" style="margin-top:6px">박스에 DELETE를 입력하면 [삭제] 버튼이 활성화됩니다.</p>
        </div>
        <div class="foot">
          <button class="btn" data-cclose>취소</button>
          <button class="btn danger" data-cok disabled>삭제</button>
        </div>
      </div>`, cb.querySelector("[data-cclose]").onclick = () => cb.remove();
    const input = cb.querySelector("[data-del-input]"),
      okBtn = cb.querySelector("[data-cok]"),
      confirmed = () => input.value.trim().toUpperCase() === "DELETE";
    input.addEventListener("input", () => {
      okBtn.disabled = !confirmed();
    });
    let simulateMissing = false;
    okBtn.onclick = () => {
      if (!confirmed() || !cb.isConnected) return;
      cb.remove();
      onConfirm(simulateMissing);
    };
    document.body.appendChild(cb);
    input.focus();
    window.DashboardCases?.attach(cb, {
      reference: 'Web02 · 15번',
      summary: '확인 문자열을 입력한 뒤 [삭제]를 누르면 선택한 자산 전체에 대한 처리 결과를 확인할 수 있습니다.',
      cases: [
        ['delete-confirm-missing', '삭제 확정 시 한 건이 이미 삭제됨', 'Web02 · Case 15-4', () => { simulateMissing = true; }],
        ['delete-confirm-normal', '선택한 자산 모두 삭제 가능', 'Web02 · Case 15-1', () => { simulateMissing = false; }]
      ]
    });
  }
  function render() {
    if (!qaBulkInitialized) {
      const params = new URLSearchParams(location.search);
      if (params.get("scenario") === "memo-over-limit" || params.get("scenario") === "memo-trim") {
        qaBulkInitialized = true;
        activeScreen = "bulk-register";
        memoExample("company");
      } else if (params.get("qa") === "bulk-ai") {
        qaBulkInitialized = true;
        activeScreen = "bulk-register";
        bulkRegister.method = window.ASSET_PHOTO_AI_ENABLED ? "ai" : "company";
      }
    }
    mountMemberQaPanel();
    const pendingToast = sessionStorage.getItem("pendingToast");
    if (pendingToast && (sessionStorage.removeItem("pendingToast"), toast(pendingToast)), activeScreen === "bulk-register") {
      renderBulkRegister();
      return;
    }
    selected.clear();
    const c = document.getElementById("content"),
      v = currentView(),
      nAct = state.view === "product" ? state.filters.category.length : activeFilterCount();
    const showAssetActions = ["all","product","employee","worksite"].includes(state.view);
    const filterButton = `<button class="filter-btn ${nAct ? "set" : ""}" id="btn-filter" ${state.view==='product'?'hidden':''}>▤ ${state.view === "product" ? "분류" : state.view === "employee" ? "구성원" : state.view === "worksite" ? "근무지" : "필터"}${nAct ? ` <b>${nAct}</b>` : ""}</button>`;
    const searchBox = `<div class="searchbox${state.search ? " has-term" : ""}">
            <input class="search${state.search ? " expanded" : ""}" id="search-input"
              placeholder="${state.search ? SEARCH_PLACEHOLDER[state.view] : "검색"}" value="${state.search.replace(/"/g, "&quot;")}">
            <button class="search-clear" id="search-clear" type="button" aria-label="검색어 지우기">✕</button>
          </div>`;
    c.innerHTML = `
      <div class="tabs">
        <a class="active">현황</a>
        <a href="category.html">분류</a>
        <a href="settings.html">설정</a>
      </div>

      <div class="subtabs">
        ${[["all", "전체"], ["product", "품목별"], ["employee", "구성원별"], ["worksite", "근무지별"]].map(([k, t]) => `<button data-view="${k}" class="${state.view === k ? "active" : ""}">${t}</button>`).join("")}
        ${showAssetActions ? `
        <div class="sub-actions">
          ${canManageAssets() ? '<button class="btn primary sm" id="btn-add">＋ 자산 추가</button>' : ""}
          ${canManageAssets() || window.DATA.categories.some(canAssignCategory) ? '<button class="btn sm" id="btn-assign">＋ 자산 배정 <span class="chev">▾</span></button>' : ""}
          ${bulkActions().length ? '<button class="btn sm" id="btn-bulk">일괄 작업 <span class="chev">▾</span></button>' : ""}
        </div>` : ""}
      </div>

      ${state.view === 'product' ? classificationScopeHtml() : ''}
      ${['employee','worksite'].includes(state.view)?targetModeToggleHtml(filterButton):''}
      ${state.view === "all" ? statsHtml() : ""}
      ${state.view === "product" ? typeToggleHtml() : ""}

      <div class="countrow">
        ${showAssetActions ? searchBox : ""}
        <span class="total">전체 <b>${v.count}</b></span>
        ${sortHtml()}
        ${['employee','worksite'].includes(state.view) ? "" : filterButton}
        <div class="right">
          ${showAssetActions ? "" : searchBox}
          ${state.view === "all" ? `<button type="button" class="btn sm" id="overview-download" popovertarget="overview-download-menu" ${v.count ? "" : "disabled"}>다운로드 ▾</button>
            <div popover id="overview-download-menu" class="overview-download-menu">
              <button type="button" id="btn-list-dl">다운로드</button><button type="button" id="btn-qr-dl">QR 다운로드</button>
            </div>` : '<button class="btn sm" id="btn-list-dl">⬇ 다운로드</button>'}
        </div>
      </div>

      ${filterChips()}

      <div class="table-wrap">${tableInner(v)}</div>
      ${state.view === 'employee' ? '<div id="member-profile" popover class="member-profile-card"></div>' : ''}

      ${pagerHtml(v.count, state.view === "all" && canManageAssets() ? '<button class="btn sm" id="btn-bulk-delete" disabled>삭제</button>' : "")}
    `, c.querySelector('#classification-scope') && (c.querySelector('#classification-scope').onclick=openCategoryFilterModal), c.querySelectorAll('[data-target-mode]').forEach(b=>b.onclick=()=>{targetModes[state.view]=b.dataset.targetMode;state.page=1;render();}), c.querySelectorAll(".subtabs [data-view]").forEach(b => b.onclick = () => {
      state.view = b.dataset.view, ["employee","worksite"].includes(state.view) && (targetModes[state.view]="summary"), state.page = 1, state.filters = emptyFilters(), state.statFilter = null, state.search = "", state.productType = "individual";
      const fields = sortFieldsFor(state.view);
      fields.some(f => f.k === state.sort.key) || (state.sort = {
        key: fields[0].k,
        dir: fields[0].defDir
      }), render();
    }), c.querySelectorAll("[data-worksite-link]").forEach(a => a.onclick = e => e.stopPropagation()), window.AssetChipLayout.fit(c), bindRows(c), bindBulkSelect(c), c.querySelectorAll("[data-ptype]").forEach(b => b.onclick = () => {
      state.productType !== b.dataset.ptype && (state.productType = b.dataset.ptype, state.filters.category = [], state.page = 1, render());
    }), c.querySelectorAll("tbody tr[data-pkey]").forEach(tr => tr.onclick = () => {
      const g = productGroupsByKey.get(tr.dataset.pkey);
      g && window.openProductUnitsModal(g.product, g.list);
    }), c.querySelectorAll("tbody tr[data-mkey]").forEach(tr => tr.onclick = () => {
      const r = memberRowsByName.get(tr.dataset.mkey);
      if (!r) return;
      simulateMemberChange(r.name, r.items);
      const items = visibleMemberGroup(memberFilterFields(r.name)['그룹'])
        ? currentTargetItems('employee', r.name) : [];
      if (!items.length) {
        openMemberUnavailableModal();
        return;
      }
      openAssignedAssetsModal(memberProfileTrigger(r.name), items);
    }), c.querySelectorAll("tbody tr[data-wkey]").forEach(tr => tr.onclick = () => {
      const r = worksiteRowsByName.get(tr.dataset.wkey);
      if (r) {
        const current = currentTargetItems('worksite', r.name);
        if (!visibleWorksite(r.name) || !current.length) {
          openMemberUnavailableModal("worksite");
          return;
        }
        openAssignedAssetsModal(`<div>${worksiteLink(r.name)}${window.ASSET_WORKSITE_CODE_ENABLED !== false ? `<div class="acard-sub">${bulkEsc(r.code || '—')}</div>` : ''}</div>`, current);
      }
    }), c.querySelectorAll("[data-stub]").forEach(el => el.onclick = () => toast(`"${el.dataset.stub}" — 이후 단계에서 정의`));
    const si = document.getElementById("search-input"),
      sbox = si.closest(".searchbox"),
      commit = () => {
        state.search = si.value.trim(), state.page = 1, render();
      };
    si.onfocus = () => {
      si.classList.add("expanded"), si.placeholder = SEARCH_PLACEHOLDER[state.view];
    }, si.onblur = () => {
      !si.value && !state.search && (si.classList.remove("expanded"), si.placeholder = "검색");
    }, si.oninput = () => sbox.classList.toggle("has-term", !!si.value), si.onkeydown = e => {
      e.key === "Enter" && commit();
    }, document.getElementById("search-clear").onclick = () => {
      si.value = "", state.search = "", state.page = 1, render();
    }, c.querySelectorAll("[data-clear]").forEach(b => b.onclick = () => {
      const {
        k,
        v: v2
      } = JSON.parse(b.dataset.clear);
      state.filters[k] = state.filters[k].filter(x => x !== v2), state.statFilter = null, state.page = 1, render();
    }), c.querySelectorAll(".statcol.click").forEach(el => el.onclick = () => {
      const p = JSON.parse(el.dataset.filter),
        isOn = JSON.stringify(state.statFilter) === JSON.stringify(p);
      state.statFilter = isOn ? null : p, state.page = 1, render();
    });
    const resetBtn = document.getElementById("filter-reset");
    resetBtn && (resetBtn.onclick = () => {
      state.filters = emptyFilters(), state.statFilter = null, state.page = 1, render();
    }), c.querySelectorAll(".pager button[data-page]").forEach(b => b.onclick = () => {
      state.page = +b.dataset.page, render();
    });
    bindMemberProfiles(c);
    const pageSizeSel = document.getElementById("page-size");
    pageSizeSel && (pageSizeSel.onchange = () => {
      state.pageSize = +pageSizeSel.value, state.page = 1, render();
    });
    const sortKeyBtn = document.getElementById("sort-key-btn");
    if (sortKeyBtn && (sortKeyBtn.onclick = () => openSortKeyMenu(sortKeyBtn)), c.querySelectorAll(".sort-dir-btn").forEach(b => b.onclick = () => {
      state.sort.dir = b.dataset.dir, state.page = 1, render();
    }), document.getElementById("btn-filter").onclick = state.view === "product" ? openCategoryFilterModal : state.view === "employee" ? openMemberFilterModal : state.view === "worksite" ? openWorksiteFilterModal : openFilterModal, state.view === "all") {
      const trigger = c.querySelector('#overview-download');
      const menu = c.querySelector('#overview-download-menu');
      menu.addEventListener('beforetoggle', event => {
        if (event.newState !== 'open') return;
        const rect = trigger.getBoundingClientRect();
        menu.style.top = (rect.bottom + 4) + 'px';
        menu.style.right = (window.innerWidth - rect.right) + 'px';
      });
      menu.addEventListener('click', () => menu.hidePopover());
      c.querySelector('#btn-qr-dl').onclick = openQrDownloadModal;
    }
    if (showAssetActions) {
      c.querySelector('#scope-clear')?.addEventListener('click', () => applyClassificationScope([]));
      const addButton = document.getElementById("btn-add");
      addButton && (addButton.onclick = () => {
        canManageAssets() && window.openAssetAddModal({onRefresh: render});
      });
      const assignButton = document.getElementById("btn-assign");
      const openDirectAssign = () => window.AssetAssignment.open({worksites:WS_CODE,onSaved:render,onChanged:render,toast});
      assignButton && (assignButton.onclick = e => {
        e.stopPropagation(), document.querySelectorAll(".dropdown-menu, .hover-tip").forEach(m => m.remove());
        const actions = assignActions();
        if (!actions.length) return;
        const menu = document.createElement("div"), r = e.currentTarget.getBoundingClientRect();
        menu.className = "dropdown-menu", menu.innerHTML = actions.map(label => `<button type="button" data-assign-action="${label}">${label}</button>`).join("");
        menu.style.cssText = `position:fixed;top:${r.bottom + 4}px;right:${window.innerWidth - r.right}px;min-width:${Math.max(r.width, 160)}px`, document.body.appendChild(menu);
        menu.querySelectorAll("button").forEach(b => b.onclick = ev => {
          ev.stopPropagation(), menu.remove();
          b.dataset.assignAction === "직접 배정" ? openDirectAssign() : window.AssetTemplates.openTemplateAssign(() => render());
        });
        setTimeout(() => {
          const close = ev => { menu.contains(ev.target) || (menu.remove(), document.removeEventListener("click", close)); };
          document.addEventListener("click", close);
        });
      });
      const bulkButton = document.getElementById("btn-bulk");
      bulkButton && (bulkButton.onclick = e => openBulkMenu(e.currentTarget));
    }
    document.getElementById("btn-list-dl").disabled = v.count === 0, document.getElementById("btn-qr-dl") && (document.getElementById("btn-qr-dl").disabled = v.count === 0), document.getElementById("btn-list-dl").onclick = () => {
      const url = state.view === "product" ? DOWNLOAD_SHEET_LINKS.product[state.productType]
        : ["employee", "worksite"].includes(state.view) ? DOWNLOAD_SHEET_LINKS[state.view][targetModes[state.view]]
        : DOWNLOAD_SHEET_LINKS[state.view];
      window.open(url, "_blank", "noopener");
    };
  }
  function catScoped() {
    return getFiltered(!0);
  }
  function computeStats() {
    const list = catScoped(),
      cnt = k => list.filter(a => a.status === k).length,
      assignable = list.length - cnt("disposed");
    return {
      stock: cnt("stock"),
      assigned: cnt("assigned"),
      repair: cnt("repair"),
      lost: cnt("lost"),
      disposed: cnt("disposed"),
      assignable,
      expOver: list.filter(a => displayField(a, "expiry") && a.expiry && expiryKey(a.expiry) === "over").length,
      expSoon: list.filter(a => displayField(a, "expiry") && a.expiry && expiryKey(a.expiry) === "soon").length,
      rate: assignable ? (Math.round(cnt("assigned") / assignable * 1e3) / 10).toFixed(1) : "0.0"
    };
  }
  function statCol({
    k,
    v,
    sub,
    cls = "",
    filter,
    extra = ""
  }) {
    return `<div${filter ? ` class="statcol click ${cls}" data-filter='${JSON.stringify(filter)}'` : ` class="statcol ${cls}"`}>${extra}<div><div class="statcol-k">${k}</div><div class="statcol-v">${v}${sub ? ` <small>${sub}</small>` : ""}</div></div></div>`;
  }
  function statCard(title, cols) {
    return `<div class="statcard"><div class="statcard-title">${title}</div><div class="statcard-body">${cols.join("")}</div></div>`;
  }
  function statsHtml() {
    const s = computeStats();
    return '<div class="statwrap"><div class="statrow2">' + statCard("자산 현황" + classificationScopeHtml(), [statCol({
      k: "배정 중",
      v: s.rate + "%",
      sub: s.assigned + "/" + s.assignable,
      filter: {
        status: ["assigned"]
      },
      extra: '<div class="donut" style="--pct:' + s.rate + '"><div class="donut-hole"></div></div>'
    }), statCol({
      k: "배정 가능",
      v: s.stock,
      filter: {
        status: ["stock"]
      }
    }), statCol({
      k: "분실",
      v: s.lost,
      cls: "alert",
      filter: {
        status: ["lost"]
      }
    }), statCol({
      k: "수리/점검 중",
      v: s.repair,
      cls: "warn",
      filter: {
        status: ["repair"]
      }
    }), statCol({
      k: "만료 예정",
      v: s.expSoon,
      cls: "warn",
      filter: {
        expiry: ["soon"]
      }
    }), statCol({
      k: "만료",
      v: s.expOver,
      cls: "alert",
      filter: {
        expiry: ["over"]
      }
    })]) + "</div></div>";
  }
  function bulkEsc(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function resetBulkRegister() {
    bulkRegister.reader?.terminate();
    bulkRegister.reader = null;
    bulkRegister.file = null;
    bulkRegister.fileExample = null;
    bulkRegister.fileApplied = false;
    designBulkHold=false;
    bulkRegister.groups.flatMap(g => g.photos).forEach(p => {
      p.url?.startsWith("blob:") && URL.revokeObjectURL(p.url);
    }), bulkRegister.method = "company", bulkRegister.type = "individual", bulkRegister.fileName = "", bulkRegister.groups = [], bulkRegister.selectedPhotos.clear(), bulkRegister.lastSelectedPhoto = null, bulkRegister.results.clear(), bulkRegister.dirtyGroups.clear(), bulkRegister.attempts.clear(), bulkRegister.hasAnalyzed = !1, bulkRegister.excluded.clear(), bulkRegister.selectedRows.clear(), bulkRegister.page = 1, bulkRegister.pageSize = 300, bulkRegister.errorsOnly = !1, bulkRegister.duplicateErrors.clear();
  }
  function bulkHasDraft() {
    return !!bulkRegister.fileName || bulkRegister.groups.length > 0 || bulkRegister.results.size > 0;
  }
  function openBulkDiscardConfirm(onConfirm, {
    title = "작성을 중단하시겠습니까?",
    body = "지금까지 작성한 내용은 저장되지 않습니다.",
    confirmLabel = "확인"
  } = {}) {
    const back = document.createElement("div");
    back.className = "modal-back", back.style.zIndex = 340, back.innerHTML = `<div class="modal sm" role="dialog" aria-modal="true" aria-label="${title}">
      <h3>${title}</h3><div class="body">${body}</div>
      <div class="foot"><button class="btn" data-cancel>취소</button><button class="btn primary" data-confirm>${confirmLabel}</button></div>
    </div>`, back.querySelector("[data-cancel]").onclick = () => back.remove(), back.querySelector("[data-confirm]").onclick = () => {
      back.remove(), onConfirm();
    }, document.body.appendChild(back);
  }
  function returnFromBulk(message='') {
    let origin=null;try{origin=JSON.parse(sessionStorage.getItem('asset-bulk-origin')||'null');}catch{}
    sessionStorage.removeItem('asset-bulk-origin');
    if(origin){if(message)sessionStorage.setItem('pendingToast',message);location.href=`category.html?group=${encodeURIComponent(origin.group)}&sub=${encodeURIComponent(origin.sub)}`;return;}
    resetBulkRegister();activeScreen='list';render();if(message)toast(message);
  }
  function leaveBulkRegister() {
    const leave = () => {
      returnFromBulk();
    };
    bulkHasDraft() ? openBulkDiscardConfirm(leave) : leave();
  }
  function bulkPhotoCount() {
    return bulkRegister.groups.reduce((sum, group) => sum + group.photos.length, 0);
  }
  function validBulkImageFiles(fileList) {
    const files = [...fileList],
      valid = files.filter(file => ["image/jpeg", "image/png"].includes(file.type) && file.size <= 20 * 1024 * 1024);
    return valid.length !== files.length && toast("20MB 이하의 JPG, JPEG, PNG 파일만 첨부할 수 있습니다."), valid;
  }
  function newBulkPhoto(file) {
    return {
      id: `bulk-photo-${++bulkPhotoSeq}`,
      name: file.name,
      url: URL.createObjectURL(file),
      file
    };
  }
  function addBulkQaPhotos() {
    const colors = ["#5b8def", "#8f6ef0", "#26a69a"];
    if (bulkPhotoCount() + colors.length > BULK_AI_MAX_PHOTOS || bulkRegister.groups.length + colors.length > BULK_AI_MAX_PHOTOS) {
      toast(`한 번에 사진은 최대 ${BULK_AI_MAX_PHOTOS}장까지 첨부할 수 있습니다.`);
      return;
    }
    colors.forEach((color, index) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="${color}"/><rect x="46" y="62" width="148" height="104" rx="12" fill="white" fill-opacity=".82"/><circle cx="88" cy="104" r="15" fill="${color}"/><path d="M56 150l42-35 31 24 25-21 30 32" fill="none" stroke="${color}" stroke-width="10"/></svg>`;
      newBulkGroup([{
        id: `bulk-photo-${++bulkPhotoSeq}`,
        name: `샘플 자산 ${index + 1}.png`,
        url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
        file: null
      }]);
    }), renderBulkRegister();
  }
  function newBulkGroup(photos) {
    const group = {
      id: `bulk-group-${++bulkGroupSeq}`,
      photos,
      primaryPhotoId: photos[0]?.id || null
    };
    return bulkRegister.groups.push(group), bulkRegister.dirtyGroups.add(group.id), group;
  }
  function addBulkPhotosAsGroups(fileList) {
    const files = validBulkImageFiles(fileList);
    if (files.length) {
      if (bulkPhotoCount() + files.length > BULK_AI_MAX_PHOTOS || bulkRegister.groups.length + files.length > BULK_AI_MAX_PHOTOS) {
        toast(`한 번에 사진은 최대 ${BULK_AI_MAX_PHOTOS}장까지 첨부할 수 있습니다.`);
        return;
      }
      files.forEach(file => newBulkGroup([newBulkPhoto(file)])), renderBulkRegister();
    }
  }
  function addBulkPhotosToGroup(groupId, fileList) {
    const group = bulkRegister.groups.find(g => g.id === groupId);
    if (!group) return;
    const files = validBulkImageFiles(fileList);
    if (files.length) {
      if (group.photos.length + files.length > BULK_AI_MAX_GROUP_PHOTOS) {
        toast("자산 1개당 사진은 최대 10장까지 첨부할 수 있습니다.");
        return;
      }
      if (bulkPhotoCount() + files.length > BULK_AI_MAX_PHOTOS) {
        toast(`한 번에 사진은 최대 ${BULK_AI_MAX_PHOTOS}장까지 첨부할 수 있습니다.`);
        return;
      }
      group.photos.push(...files.map(newBulkPhoto)), bulkRegister.dirtyGroups.add(groupId), renderBulkRegister();
    }
  }
  function removeBulkPhoto(photoId) {
    const group = bulkRegister.groups.find(g => g.photos.some(p => p.id === photoId));
    if (!group) return;
    const photo = group.photos.find(p => p.id === photoId);
    photo?.url?.startsWith("blob:") && URL.revokeObjectURL(photo.url), group.photos = group.photos.filter(p => p.id !== photoId), group.primaryPhotoId === photoId && (group.primaryPhotoId = group.photos[0]?.id || null), bulkRegister.selectedPhotos.delete(photoId), bulkRegister.lastSelectedPhoto = null, group.photos.length ? bulkRegister.dirtyGroups.add(group.id) : (bulkRegister.groups = bulkRegister.groups.filter(g => g.id !== group.id), bulkRegister.results.delete(group.id), bulkRegister.dirtyGroups.delete(group.id), bulkRegister.attempts.delete(group.id)), renderBulkRegister();
  }
  function flatBulkPhotoIds() {
    return bulkRegister.groups.flatMap(group => group.photos.map(photo => photo.id));
  }
  function selectBulkPhoto(photoId, event) {
    const ids = flatBulkPhotoIds();
    if (event.shiftKey && bulkRegister.lastSelectedPhoto && ids.includes(bulkRegister.lastSelectedPhoto)) {
      const from = ids.indexOf(bulkRegister.lastSelectedPhoto),
        to = ids.indexOf(photoId),
        range = ids.slice(Math.min(from, to), Math.max(from, to) + 1);
      event.metaKey || event.ctrlKey || bulkRegister.selectedPhotos.clear(), range.forEach(id => bulkRegister.selectedPhotos.add(id));
    } else event.metaKey || event.ctrlKey ? (bulkRegister.selectedPhotos.has(photoId) ? bulkRegister.selectedPhotos.delete(photoId) : bulkRegister.selectedPhotos.add(photoId), bulkRegister.lastSelectedPhoto = photoId) : (bulkRegister.selectedPhotos.clear(), bulkRegister.selectedPhotos.add(photoId), bulkRegister.lastSelectedPhoto = photoId);
    renderBulkRegister();
  }
  function moveSelectedBulkPhotos(targetGroupId, beforePhotoId = null) {
    const selectedIds = flatBulkPhotoIds().filter(id => bulkRegister.selectedPhotos.has(id));
    if (!selectedIds.length) return;
    const target = bulkRegister.groups.find(group => group.id === targetGroupId);
    if (!target) return;
    const selectedSet = new Set(selectedIds),
      moving = [];
    bulkRegister.groups.forEach(group => group.photos.forEach(photo => {
      selectedSet.has(photo.id) && moving.push(photo);
    }));
    const targetRemaining = target.photos.filter(photo => !selectedSet.has(photo.id));
    if (targetRemaining.length + moving.length > BULK_AI_MAX_GROUP_PHOTOS) {
      toast("자산 1개당 사진은 최대 10장까지 첨부할 수 있습니다.");
      return;
    }
    const crossGroup = moving.some(photo => !target.photos.some(p => p.id === photo.id)),
      affected = new Set(crossGroup ? [targetGroupId] : []);
    bulkRegister.groups.forEach(group => {
      crossGroup && group.photos.some(photo => selectedSet.has(photo.id)) && affected.add(group.id), group.photos = group.photos.filter(photo => !selectedSet.has(photo.id));
    });
    let insertAt = beforePhotoId ? targetRemaining.findIndex(photo => photo.id === beforePhotoId) : -1;
    insertAt < 0 && (insertAt = targetRemaining.length), target.photos = [...targetRemaining.slice(0, insertAt), ...moving, ...targetRemaining.slice(insertAt)], bulkRegister.groups.forEach(group => {
      group.photos.some(photo => photo.id === group.primaryPhotoId) || (group.primaryPhotoId = group.photos[0]?.id || null);
    }), bulkRegister.groups.filter(group => !group.photos.length).forEach(group => {
      bulkRegister.results.delete(group.id), bulkRegister.attempts.delete(group.id), bulkRegister.dirtyGroups.delete(group.id);
    }), bulkRegister.groups = bulkRegister.groups.filter(group => group.photos.length), affected.forEach(groupId => {
      bulkRegister.groups.some(group => group.id === groupId) && bulkRegister.dirtyGroups.add(groupId);
    }), bulkRegister.selectedPhotos.clear(), bulkRegister.lastSelectedPhoto = null, renderBulkRegister();
  }
  // Match AssetMemo.fromText: spreadsheet line breaks become paragraph boundaries,
  // which do not consume CharacterCount text units. Stop before a split UTF-16 pair.
  function excelNote(value, limit = 500) {
    const text = String(value ?? "").replace(/\r\n?/g, "\n");
    let end = 0, length = 0;
    for (const char of text) {
      if (char !== "\n") length += char.length;
      if (length > limit) break;
      end += char.length;
    }
    const prefix = text.slice(0, end);
    return prefix.trim() ? prefix : "";
  }
  function clearFileResults() {
    bulkRegister.groups = [];
    bulkRegister.results.clear();
    bulkRegister.selectedRows.clear();
    bulkRegister.excluded.clear();
    bulkRegister.duplicateErrors.clear();
    bulkRegister.page = 1;
    bulkRegister.errorsOnly = false;
    bulkRegister.hasAnalyzed = false;
  }
  function showExcelRows(rows, simulateFailure = false) {
    clearFileResults();
    const registered = new Set(window.DATA.tags || []);
    bulkRegister.groups = rows.map((row,index) => {
      const id = "excel-" + index;
      const result = {...row, status:"success", note:excelNote(row.note), tags:bulkTags(row, registered).join("|")};
      for (const field of ["expiry","manufactured","purchaseDate","price"]) {
        if (!bulkFieldEnabled(result,field==="price"?"purchasePrice":field)) delete result[field];
      }
      bulkRegister.results.set(id,result);
      if (simulateFailure && index === 0) throw new Error("표 교체 중 오류 예시");
      return {id,photos:[]};
    });
    bulkRegister.hasAnalyzed = true;
    bulkRegister.fileApplied = true;
    bulkRegister.errorsOnly = bulkErrorCount() > 0;
  }
  function memoExample(method) {
    bulkRegister.method = method;
    bulkRegister.fileName = method === "company" ? "회사_자산대장.xlsx" : "Shopl_자산.xlsx";
    // Ten 50-unit paragraphs and one extra character after the last period.
    const note = Array.from({length:10}, (_,i) =>
      String(i+1).padStart(2,"0")+"차 점검 · 외관과 키보드 상태 확인. 전원 어댑터와 케이블 정상. 충전 상태도 양호."
    ).join("\n") + "✓";
    showExcelRows([{category:"전자기기류/노트북",product:"MacBook Pro 14",note}]);
  }
  function finishExcelApply({rows, error}, simulateFailure = false) {
    // Reading and structural validation precede the replacement boundary.
    if (error || !Array.isArray(rows)) {
      renderBulkRegister();
      toast(error === "rows" ? "한 번에 등록 가능한 데이터를 초과했습니다. 엑셀의 라인 수를 줄여서 등록해 보세요." : "엑셀 양식을 확인하고 다시 업로드 해주세요.");
      return;
    }
    try {
      showExcelRows(rows, simulateFailure);
      renderBulkRegister();
    } catch (cause) {
      if (!simulateFailure) console.error(cause);
      clearFileResults();
      bulkRegister.fileApplied = false;
      renderBulkRegister();
      toast("에러가 발생하였습니다. 잠시 후 다시 시도해보세요.");
    }
  }
  function applyWorkbook() {
    if (bulkRegister.reader || !bulkRegister.fileName) return;
    bulkRegister.fileApplied = false;
    const example = bulkRegister.fileExample;
    if (example?.unmatchedRowCount) {
      // Panel preview immediately after choosing direct entry in Web14 Case 6-6.
      showExcelRows(Array.from({length: example.unmatchedRowCount}, () => ({})));
      bulkRegister.errorsOnly = false;
      renderBulkRegister();
      toast("오류가 있는 라인이 있습니다. 오류를 수정하거나, 해당 라인을 삭제해주세요.");
      return;
    }
    if (example) {
      const failure = example.failure;
      example.failure = null;
      finishExcelApply(failure === "before" ? {error:"file"} : {rows:example.rows}, failure === "during");
      return;
    }
    if (!bulkRegister.file) {
      memoExample(bulkRegister.method);
      renderBulkRegister();
      return;
    }
    let worker;
    try {
      worker = new Worker("js/asset-bulk-excel.js?v=20261215memo1");
    } catch {
      finishExcelApply({error:"file"});
      return;
    }
    bulkRegister.reader = worker;
    renderBulkRegister();
    function finish(data) {
      if (worker !== bulkRegister.reader) return;
      worker.terminate();
      bulkRegister.reader = null;
      finishExcelApply(data);
    }
    worker.onmessage = event => finish(event.data);
    worker.onerror = () => finish({error:"file"});
    const extras = window.DATA.extraFields.filter(f=>!f.deleted).map(({id,name})=>({id,name}));
    try {
      worker.postMessage({file:bulkRegister.file,method:bulkRegister.method,extras});
    } catch {
      finish({error:"file"});
    }
  }
  function bulkTags(result, registered) {
    const tags = String(result?.tags || "").split("|")
      .map(tag => tag.trim().replace(/\s+/g, " "))
      .filter(tag => tag && (!registered || registered.has(tag)));
    return [...new Set(tags)].slice(0, window.ASSET_TAG_MAX_COUNT || 10);
  }
  function bulkCategoryIsValid(value) {
    return !!value && viewableCategories().some(category => category.type === bulkRegister.type && `${category.group}/${category.sub}` === value);
  }
  function updateBulkResult(groupId, field, value) {
    const result = bulkRegister.results.get(groupId);
    result && (result[field] = value, field === "category" && bulkRegister.duplicateErrors.clear(), result.status === "review" && !bulkResultHasError(result) && (result.status = "success"), renderBulkRegister());
  }
  function openBulkCategoryModal(groupId) {
    const result = bulkRegister.results.get(groupId);
    if (!result) return;
    const categories = viewableCategories().filter(c => c.type === bulkRegister.type);
    const current = categories.find(c => `${c.group}/${c.sub}` === result.category);
    window.openAssetCategoryPickModal(categories, current ? `${current.group}|${current.sub}` : null, value => {
      const next = categories.find(c => `${c.group}|${c.sub}` === value);
      if (next) updateBulkResult(groupId, "category", `${next.group}/${next.sub}`);
    });
  }
  function openBulkTagModal(groupId) {
    const result = bulkRegister.results.get(groupId);
    if (!result) return;
    const selected2 = new Set(bulkTags(result)),
      back = document.createElement("div");
    back.className = "modal-back", back.innerHTML = `<div class="modal sm" role="dialog" aria-modal="true" aria-label="태그">
      <h3>태그</h3><div class="body"><p class="bulk-tag-limit">최대 ${window.ASSET_TAG_MAX_COUNT || 10}개까지 선택할 수 있습니다.</p><div class="bulk-tag-options" data-options></div></div>
      <div class="foot"><button class="btn bulk-tag-manage-button" type="button" data-manage>태그 관리</button><button class="btn" type="button" data-cancel>취소</button><button class="btn primary" type="button" data-apply>적용</button></div>
    </div>`, document.body.appendChild(back);
    const options = back.querySelector("[data-options]"),
      renderOptions = () => {
        const known = window.DATA.tags || [];
        options.innerHTML = `${known.map((tag, index) => `<label><input type="checkbox" data-tag-index="${index}" ${selected2.has(tag) ? "checked" : selected2.size >= window.ASSET_TAG_MAX_COUNT ? "disabled" : ""}>${bulkEsc(tag)}</label>`).join("")}`, options.querySelectorAll("[data-tag-index]").forEach(input => input.onchange = () => {
          const tag = known[Number(input.dataset.tagIndex)];
          if (input.checked && selected2.size >= (window.ASSET_TAG_MAX_COUNT || 10)) {
            input.checked = !1, toast(`태그는 최대 ${window.ASSET_TAG_MAX_COUNT || 10}개까지 선택할 수 있습니다.`);
            return;
          }
          input.checked ? selected2.add(tag) : selected2.delete(tag), renderOptions();
        });
      };
    renderOptions(), back.querySelector("[data-manage]").onclick = () => {
      window.openAssetTagManageModal && window.openAssetTagManageModal(({
        renamed,
        deletedOrigs
      }) => {
        const remap = tags => tags.filter(tag => !deletedOrigs.includes(tag)).map(tag => renamed.find(item => item.from === tag)?.to || tag);
        bulkRegister.results.forEach(item => {
          item.tags = [...new Set(remap(bulkTags(item)))].join("|");
        });
        const nextSelected = remap([...selected2]);
        selected2.clear(), nextSelected.forEach(tag => selected2.add(tag)), renderOptions(), renderBulkRegister();
      }, () => {
        back.remove();
        sessionStorage.removeItem("asset-bulk-origin");
        state.view = "all";
        history.replaceState(null, "", "assets.html");
        returnFromBulk();
      });
    }, back.querySelector("[data-cancel]").onclick = () => back.remove(), back.querySelector("[data-apply]").onclick = () => {
      back.remove(), updateBulkResult(groupId, "tags", [...selected2].join("|"));
    };
  }
  function bulkFieldEnabled(result, field) {
    const category = (window.DATA.categories || []).find(item => `${item.group}/${item.sub}` === result.category && item.type === bulkRegister.type);
    return !category || window.AssetExtra.enabled(category,field);
  }
  function bulkValidMonth(value) {
    if (!value) return !0;
    const match = /^(\d{4})[.-](\d{2})$/.exec(value);
    if (!match || Number(match[1]) < 1 || Number(match[2]) < 1 || Number(match[2]) > 12) return !1;
    const today = /* @__PURE__ */new Date();
    return `${match[1]}-${match[2]}` <= `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  }
  function bulkValidDate(value) {
    if (!value) return !0;
    const match = /^(\d{4})[.-](\d{2})[.-](\d{2})$/.exec(value);
    if (!match || Number(match[1]) < 1) return !1;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return date.getFullYear() === Number(match[1]) && date.getMonth() + 1 === Number(match[2]) && date.getDate() === Number(match[3]);
  }
  function bulkInputErrors(result) {
    if (!result || result.status === "technical") return {
      technical: !0
    };
    const errors = {};
    bulkCategoryIsValid(result.category) || (errors.category = !0);
    const product = String(result.product || "").trim();
    (!product || product.length > 50) && (errors.product = !0);
    {
      const no = String(result.assetNo || "").trim();
      no && (no.length > 30 || !/^[A-Za-z0-9_-]+$/.test(no)) && (errors.assetNo = !0);
      for (const field of ["serial", "imei"]) bulkFieldEnabled(result, field) && String(result[field] || "").length > 40 && (errors[field] = !0);
    }
    for (const field of ["manufactured", "purchaseDate"]) bulkFieldEnabled(result, field) && !bulkValidMonth(String(result[field] || "").trim()) && (errors[field] = !0);
    if (bulkFieldEnabled(result, "expiry") && !bulkValidDate(String(result.expiry || "").trim()) && (errors.expiry = !0), bulkFieldEnabled(result, "purchasePrice")) {
      const price = String(result.price || "").replace(/,/g, "").trim();
      price && !/^(?:0|[1-9]\d{0,11})(?:\.\d{1,5})?$/.test(price) && (errors.price = !0);
    }
    for(const f of window.DATA.extraFields.filter(f=>!f.deleted)){const cat=window.DATA.categories.find(c=>`${c.group}/${c.sub}`===result.category);if(window.AssetExtra.enabled(cat,f.id)&&String((result.extraValues||{})[f.id]||'').length>100)errors[f.id]=true;}
    return errors;
  }
  function bulkResultHasError(result, groupId) {
    return Object.keys(bulkInputErrors(result)).length > 0 || !!bulkRegister.duplicateErrors.get(groupId)?.size;
  }
  function checkBulkDuplicates() {
    bulkRegister.duplicateErrors.clear();
    const byNumber = /* @__PURE__ */new Map(),
      byQuantityName = /* @__PURE__ */new Map(),
      add = (groupId, field) => {
        const errors = bulkRegister.duplicateErrors.get(groupId) || /* @__PURE__ */new Set();
        errors.add(field), bulkRegister.duplicateErrors.set(groupId, errors);
      };
    return (window.DATA.assets || []).filter(asset => !asset.deleted_at).forEach(asset => {
      asset.assetNo && byNumber.set(asset.assetNo, null);
    }), bulkActiveGroups().forEach(group => {
      const result = bulkRegister.results.get(group.id);
      if (!(!result || result.status === "technical")) {
        const key = String(result.assetNo || "").trim();
        if (key) if (byNumber.has(key)) {
          add(group.id, "assetNo");
          const previous = byNumber.get(key);
          previous && add(previous, "assetNo");
        } else byNumber.set(key, group.id);
      }
    }), bulkRegister.duplicateErrors.size === 0;
  }
  function bulkActiveGroups() {
    return bulkRegister.groups.filter(g => !bulkRegister.excluded.has(g.id));
  }
  function bulkVisibleGroups() {
    return bulkActiveGroups().filter(g => bulkRegister.results.has(g.id) && (!bulkRegister.errorsOnly || bulkResultHasError(bulkRegister.results.get(g.id), g.id)));
  }
  function bulkErrorCount() {
    return bulkActiveGroups().filter(g => bulkRegister.results.has(g.id) && bulkResultHasError(bulkRegister.results.get(g.id), g.id)).length;
  }
  function bulkCanSave() {
    if (bulkRegister.reader) return false;
    const groups = bulkActiveGroups();
    return groups.length > 0 && groups.every(g => bulkRegister.results.has(g.id) && !bulkRegister.dirtyGroups.has(g.id) && !bulkResultHasError(bulkRegister.results.get(g.id), g.id));
  }
  function bulkResultTableHtml() {
    if (!bulkRegister.hasAnalyzed) return "";
    bulkErrorCount() || (bulkRegister.errorsOnly = !1);
    const columns = ['<input type="checkbox" data-result-all aria-label="현재 페이지 전체 선택">', "No.", "대분류 *", "소분류 *", "품목명 *", `고유관리번호 <span title="${window.ASSET_NUMBER_GUIDE}">ⓘ</span>`, "유효기한", "태그", "제조연월", "구매연월", "구매가격", "메모", ...window.DATA.extraFields.filter(f=>!f.deleted).map(f=>bulkEsc(f.name))],
      visible = bulkVisibleGroups(),
      pages = Math.max(1, Math.ceil(visible.length / bulkRegister.pageSize));
    bulkRegister.page = Math.min(bulkRegister.page, pages);
    const offset = (bulkRegister.page - 1) * bulkRegister.pageSize,
      rows = visible.slice(offset, offset + bulkRegister.pageSize).map((group, index) => {
        const result = bulkRegister.results.get(group.id),
          errors = bulkInputErrors(result);
        for (const field of bulkRegister.duplicateErrors.get(group.id) || []) errors[field] = !0;
        const tagNames = bulkTags(result),
          [categoryGroup = "", categorySub = ""] = String(result.category || "").split("/"),
          inputCell = (field, {
            mode = "text",
            placeholder = "입력",
            max = "",
            value = result[field] || ""
          } = {}) => {
            const setting = field === "price" ? "purchasePrice" : field,
              enabled = ["product", "assetNo"].includes(field) || bulkFieldEnabled(result, setting),
              date = ["expiry", "manufactured", "purchaseDate"].includes(field);
            return `<td><div class="${date ? "bulk-date-cell" : ""}"><input data-result-field="${field}" data-gid="${group.id}" value="${enabled ? bulkEsc(value) : ""}" placeholder="${enabled ? placeholder : ""}" inputmode="${mode}" ${max ? `maxlength="${max}"` : ""} ${enabled ? "" : "disabled"} class="${enabled && errors[field] ? "is-error" : ""}" aria-invalid="${!!(enabled && errors[field])}">${date ? `<button type="button" class="bulk-calendar" data-calendar="${field}" data-gid="${group.id}" aria-label="${field === "expiry" ? "날짜" : "연월"} 선택" ${enabled ? "" : "disabled"}>▦</button><input class="bulk-native-date" type="${field === "expiry" ? "date" : "month"}" data-calendar-value="${field}" data-gid="${group.id}" tabindex="-1" aria-hidden="true" ${field !== "expiry" ? `max="${(/* @__PURE__ */new Date()).toISOString().slice(0, 7)}"` : ""}>` : ""}</div></td>`;
          };
        return `<tr class="${Object.keys(errors).length ? "bulk-result-error" : ""}" data-result-row="${group.id}">
        <td><input type="checkbox" data-result-check="${group.id}" aria-label="행 선택" ${bulkRegister.selectedRows.has(group.id) ? "checked" : ""}></td><td>${offset + index + 1}</td>
        <td><button type="button" class="bulk-pick-field ${errors.category ? "is-error" : ""}" data-pick-category="${group.id}" aria-label="대분류 선택" aria-invalid="${!!errors.category}">${categoryGroup ? bulkEsc(categoryGroup) : "선택"}<span>›</span></button></td>
        <td><button type="button" class="bulk-pick-field ${errors.category ? "is-error" : ""}" data-pick-category="${group.id}" aria-label="소분류 선택" aria-invalid="${!!errors.category}">${categorySub ? bulkEsc(categorySub) : "선택"}<span>›</span></button></td>
        ${inputCell("product", {
          max: 50
        })}
        ${inputCell("assetNo", {
          max: 30
        })}
        ${inputCell("expiry", {
          placeholder: "YYYY.MM.DD",
          max: 10,
          mode: "numeric"
        })}
        <td><button type="button" class="bulk-pick-field" data-pick-tags="${group.id}">${tagNames.length ? `${bulkEsc(tagNames[0])}${tagNames.length > 1 ? ` +${tagNames.length - 1}` : ""}` : "선택"}<span>›</span></button></td>

        ${inputCell("manufactured", {
          placeholder: "YYYY.MM",
          max: 7,
          mode: "numeric"
        })}
        ${inputCell("purchaseDate", {
          placeholder: "YYYY.MM",
          max: 7,
          mode: "numeric"
        })}
        ${inputCell("price", {
          mode: "decimal",
          value: window.formatPurchasePriceInput(result.price)
        })}
        <td><button type="button" class="bulk-pick-field bulk-note-button" data-pick-note="${group.id}" aria-label="메모 수정">${result.note?.trim() ? bulkEsc(excelNote(result.note,32)) : "입력"}<span>›</span></button></td>
        ${window.DATA.extraFields.filter(f=>!f.deleted).map(f=>{const cat=window.DATA.categories.find(c=>`${c.group}/${c.sub}`===result.category),enabled=window.AssetExtra.enabled(cat,f.id),v=(result.extraValues||{})[f.id]||'';return `<td><input data-result-extra="${f.id}" data-gid="${group.id}" value="${enabled?bulkEsc(v):''}" placeholder="${enabled?'입력':''}" ${enabled?'':'disabled'} class="${enabled&&String(v).length>100?'is-error':''}"></td>`;}).join('')}
      </tr>`;
      }).join(""),
      errorCount = bulkErrorCount();
    return errorCount || (bulkRegister.errorsOnly = !1), `<section class="bulk-results-card">
      <div class="bulk-results-head"><div><h3>업로드한 자산</h3><p>전체 ${bulkActiveGroups().filter(g => bulkRegister.results.has(g.id)).length}</p></div><div class="bulk-results-actions"><label class="bulk-errors-toggle" ${errorCount ? "" : "hidden"}><span>오류 라인만 보기</span><input type="checkbox" data-errors-only ${bulkRegister.errorsOnly ? "checked" : ""}><i aria-hidden="true"></i></label></div></div>
      ${visible.length ? `<div class="bulk-results-table-wrap"><table class="bulk-results-table"><thead><tr>${columns.map(label => `<th>${label}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>` : ""}
      <div class="pager"><button class="btn" data-result-delete ${bulkRegister.selectedRows.size ? "" : "disabled"}>삭제</button><button class="btn" data-result-prev ${bulkRegister.page <= 1 ? "disabled" : ""}>‹</button><span>${bulkRegister.page} / ${pages}</span><button class="btn" data-result-next ${bulkRegister.page >= pages ? "disabled" : ""}>›</button><select data-result-size aria-label="페이지당 행 수">${[100, 200, 300].map(n => `<option ${n === bulkRegister.pageSize ? "selected" : ""}>${n}</option>`).join("")}</select></div>
    </section>`;
  }
  function selectBulkExcelFile(files) {
    if (bulkRegister.reader || !files.length) return;
    const file = files[0];
    if (files.length !== 1 || !/\.xlsx$/i.test(file.name) || file.size > BULK_EXCEL_MAX_BYTES) {
      toast(BULK_EXCEL_NOTICE);
      return;
    }
    bulkRegister.file = file;
    bulkRegister.fileExample = null;
    bulkRegister.fileApplied = false;
    bulkRegister.fileName = file.name;
    renderBulkRegister();
    toast("파일 업로드가 완료되었습니다.");
  }
  function bulkMethodPanelHtml() {
    if (bulkRegister.method !== "ai") {
      const hasFile = !!bulkRegister.fileName;
      return `<div class="bulk-step bulk-file-step">
        <span class="bulk-step-label">STEP 2</span><h3>파일 선택</h3>
        <p>${bulkRegister.method === "company" ? "회사에서 사용하던 자산 양식을 업로드해 주세요." : "Shopl 양식에 입력한 파일을 업로드해 주세요."}</p>
        <p data-memo-guide>메모는 최대 500자까지 등록할 수 있으며, 초과한 내용은 제외됩니다.</p>
        ${bulkRegister.method === "template" ? '<button class="btn" type="button" data-open-template>양식 열기 ↗</button>' : ""}
        <label class="bulk-file-drop ${hasFile ? "has-file" : ""}" data-file-drop>
          <input type="file" accept=".xlsx" data-bulk-file hidden ${bulkRegister.reader ? "disabled" : ""}>
          ${hasFile ? `<b>✓ 파일 업로드가 완료되었습니다.</b><span>${bulkEsc(bulkRegister.fileName)}</span>` : `<b>파일을 끌어 넣거나 찾아보기로 선택해 주세요.</b><span>${BULK_EXCEL_NOTICE}</span>`}
        </label>
        <div class="bulk-panel-actions"><button class="btn" type="button" data-find-file>찾아보기</button><button class="btn primary" type="button" data-apply-file ${hasFile && !bulkRegister.reader ? "" : "disabled"}>${bulkRegister.reader ? "적용 중…" : "적용"}</button></div>
      </div>`;
    }
    const selected2 = bulkRegister.selectedPhotos.size,
      groupCards = bulkRegister.groups.map((group, groupIndex) => {
        const result = bulkRegister.results.get(group.id),
          title = result?.product?.trim() ? `자산 ${groupIndex + 1} · ${bulkEsc(result.product.trim())}` : `자산 ${groupIndex + 1}`,
          photos = group.photos.map((photo, photoIndex) => `<div class="bulk-photo ${bulkRegister.selectedPhotos.has(photo.id) ? "selected" : ""}" draggable="true" data-photo-id="${photo.id}" data-group-id="${group.id}">
        <img src="${photo.url}" alt="${bulkEsc(photo.name)}"><button type="button" class="bulk-photo-primary${group.primaryPhotoId === photo.id ? " active" : ""}" data-primary-photo="${photo.id}" aria-label="사진 ${photoIndex + 1}${group.primaryPhotoId === photo.id ? " 대표" : " 대표로 지정"}">${group.primaryPhotoId === photo.id ? "★" : "☆"}</button><button type="button" class="bulk-photo-remove" data-remove-photo="${photo.id}" aria-label="사진 삭제">×</button>
      </div>`).join("");
        return `<article class="bulk-photo-group" data-drop-group="${group.id}">
        <header><b>${title}</b><span>${group.photos.length}/10</span></header>
        <div class="bulk-photo-list">${photos}${group.photos.length < BULK_AI_MAX_GROUP_PHOTOS ? `<label class="bulk-group-add" aria-label="같은 자산 사진 추가">＋<input type="file" accept="image/jpeg,image/png" multiple data-group-file="${group.id}" hidden></label>` : ""}</div>
      </article>`;
      }).join(""),
      canApply = bulkActiveGroups().some(g => !bulkRegister.results.has(g.id) || bulkRegister.dirtyGroups.has(g.id));
    return `<div class="bulk-step bulk-ai-step">
      <span class="bulk-step-label">STEP 2</span><div class="bulk-ai-title"><div><h3>파일 선택</h3><p>사진을 자산별로 묶은 뒤 AI 분석을 적용해 주세요. AI가 입력한 값을 확인하고 필요한 내용을 수정해서 등록할 수 있습니다.</p></div></div>
      ${selected2 ? `<div class="bulk-ai-toolbar"><span>${selected2}장 선택</span><button type="button" data-clear-photo-selection>선택 해제</button></div>` : ""}
      <div class="bulk-ai-drop" data-ai-drop>${groupCards || '<div class="bulk-ai-empty"><b>자산 사진을 추가해 주세요.</b><span>사진을 한 번에 여러 장 선택할 수 있으며, 처음에는 사진 1장당 자산 그룹 1개로 추가됩니다.</span></div>'}</div>
      <div class="bulk-panel-actions">${new URLSearchParams(location.search).get("qa") === "bulk-ai" ? '<button class="btn" type="button" data-add-qa-photos>샘플 사진 3장 추가</button>' : ""}<label class="btn"><input type="file" accept="image/jpeg,image/png" multiple data-global-photo hidden>찾아보기</label>${bulkRegister.hasAnalyzed ? `<button type="button" class="btn" data-reset-analysis ${bulkActiveGroups().length ? "" : "disabled"}>재분석</button>` : ""}<button class="btn primary" type="button" data-analyze ${canApply ? "" : "disabled"}>적용</button></div>
    </div>`;
  }
  function renderBulkRegister() {
    const content = document.getElementById("content"),
      saveEnabled = bulkCanSave();
    content.innerHTML = `<div class="bulk-page">
      <div class="bulk-page-head"><div><button type="button" data-bulk-back aria-label="뒤로가기">‹</button><h2>자산 일괄 추가</h2></div><button class="btn primary" type="button" data-bulk-save ${saveEnabled ? "" : "disabled"}>일괄 추가</button></div>
      <details class="bulk-upload-card" ${bulkRegister.method === "ai" || !bulkRegister.fileApplied ? "open" : ""}>
        <summary>파일 업로드</summary>
        <div class="bulk-upload-grid">
          <div class="bulk-step bulk-method-step">
            <span class="bulk-step-label">STEP 1</span><h3>템플릿 다운로드</h3>
            <div class="bulk-method-heading">업로드 방식</div>
            <div class="bulk-method-list">
              <div class="bulk-method-row"><label><input type="radio" name="bulk-method" value="company" ${bulkRegister.method === "company" ? "checked" : ""}><span>우리 회사의 기존 양식 그대로 업로드할게요.</span></label><button type="button" class="help-icon bulk-method-help" aria-label="회사 양식 등록 방식 도움말" data-tip="업로드한 파일을 AI가 분석해 자산 등록에 필요한 정보를 자동으로 매칭합니다. 일치하지 않거나 누락된 정보가 있으면 추가 입력 또는 재업로드가 필요할 수 있습니다.">?</button></div>
              <div class="bulk-method-row"><label><input type="radio" name="bulk-method" value="template" ${bulkRegister.method === "template" ? "checked" : ""}><span>템플릿을 다운로드한 후, 형식에 맞게 입력하여 업로드할게요.</span></label><button type="button" class="help-icon bulk-method-help" aria-label="Shopl 양식 등록 방식 도움말" data-tip="템플릿에 맞춰 입력한 파일을 업로드하면 더 정확하고 빠르게 자산을 등록할 수 있습니다.">?</button></div>
              ${window.ASSET_PHOTO_AI_ENABLED ? `<div class="bulk-method-row"><label><input type="radio" name="bulk-method" value="ai" ${bulkRegister.method === "ai" ? "checked" : ""}><span>AI로 자산 사진을 분석해 업로드할게요.</span></label><button type="button" class="help-icon bulk-method-help" aria-label="AI 사진 등록 방식 도움말" data-tip="자산 사진을 올리고 자산별로 묶으면 AI가 정보를 분석해 등록할 내용을 채웁니다. 결과를 확인하고 필요한 정보를 수정한 뒤 등록할 수 있습니다.">?</button></div>` : ""}
            </div>
          </div>
          ${bulkMethodPanelHtml()}
        </div>
      </details>
      ${bulkResultTableHtml()}
    </div>`, content.querySelector("[data-bulk-back]").onclick = leaveBulkRegister;
    if (bulkRegister.reader) {
      content.querySelectorAll('input[name="bulk-method"], [data-find-file]').forEach(el => el.disabled = true);
    }
    const resetAnalysis = content.querySelector("[data-reset-analysis]");
    if (resetAnalysis && (resetAnalysis.onclick = () => openBulkDiscardConfirm(() => openBulkAnalyzeLoading(!0), {
      title: "다시 분석하시겠습니까?",
      body: "분석 결과와 직접 입력한 내용이 새 분석 결과로 변경됩니다."
    })), content.querySelector("[data-bulk-save]").onclick = () => {
      if (!canManageAssets()) {
        returnFromBulk("자산 관리 권한이 없습니다.");
        return;
      }
      if (!bulkCanSave()) return;
      if (!checkBulkDuplicates()) {
        renderBulkRegister(), content.querySelector(".bulk-result-error")?.scrollIntoView({
          block: "center",
          behavior: "smooth"
        }), toast("오류가 있는 라인이 있습니다. 오류를 수정하거나, 해당 라인을 삭제해주세요.");
        return;
      }
      const drafts = bulkActiveGroups().map(group => {
        const result = bulkRegister.results.get(group.id),
          category = window.DATA.categories.find(cat => `${cat.group}/${cat.sub}` === result.category && cat.type === bulkRegister.type);
        if (!category) return null;
        const photos = group.photos.map(photo => ({
            ...photo,
            color: photo.color || "#5b8def",
            at: (/* @__PURE__ */new Date()).toISOString(),
            by: "dana"
          })),
          month = value => value ? `${value.replaceAll(".", "-")}-01` : void 0;
        return {
          type: bulkRegister.type,
          group: category.group,
          sub: category.sub,
          product: result.product,
          assetNo: result.assetNo || "",
          labels: bulkTags(result),
          extraValues:{...(result.extraValues||{})},
          expiry: result.expiry ? result.expiry.replaceAll(".", "-") : void 0,
          serial: result.serial || void 0,
          imei: result.imei || void 0,
          manufactured: month(result.manufactured),
          purchaseDate: month(result.purchaseDate),
          price: window.normalizePurchasePrice(result.price) || void 0,
          note: window.AssetMemo.fromText(result.note) || void 0,
          _photos: photos,
          _primary: Math.max(0, group.photos.findIndex(photo => photo.id === group.primaryPhotoId)),
          photo: "#5b8def",
          photoCount: photos.length
        };
      });
      try {
        if (drafts.some(draft => !draft)) throw new Error("CATEGORY_CHANGED");
        window.AssetRegistration.registerBatch(drafts);
      } catch (error) {
        toast(error.code === "CATEGORY_CHANGED" || error.message === "CATEGORY_CHANGED" ? "설정이 변경되었습니다. 잠시 후 다시 시도해주세요." : "오류가 있는 라인이 있습니다. 오류를 수정하거나, 해당 라인을 삭제해주세요.");
        return;
      }
      if(sessionStorage.getItem('asset-bulk-origin')){returnFromBulk('자산이 추가되었습니다.');return;}
      toast("자산이 추가되었습니다."), state.search = "", state.page = 1, state.filters = emptyFilters(), state.statFilter = null, state.sort = {
        key: "updatedAt",
        dir: "desc"
      }, state.view = "all", resetBulkRegister(), activeScreen = "list", render();
    }, content.querySelectorAll('input[name="bulk-method"]').forEach(input => input.onchange = () => {
      if (!input.checked || input.value === bulkRegister.method) return;
      const change = () => {
        const type = bulkRegister.type;
        if (bulkHasDraft()) resetBulkRegister();
        bulkRegister.method = input.value;
        bulkRegister.type = type;
        renderBulkRegister();
      };
      bulkHasDraft() ? (openBulkDiscardConfirm(change, {
        title: "등록 방식을 변경하시겠습니까?",
        body: "입력한 내용은 저장되지 않습니다."
      }), renderBulkRegister()) : change();
    }), bulkRegister.method !== "ai") {
      const fileInput = content.querySelector("[data-bulk-file]");
      content.querySelector("[data-find-file]").onclick = () => fileInput.click();
      fileInput.onchange = () => {
        selectBulkExcelFile(fileInput.files);
        fileInput.value = "";
      };
      const drop = content.querySelector("[data-file-drop]");
      drop.ondragover = event => {
        event.preventDefault(), drop.classList.add("dragover");
      }, drop.ondragleave = () => drop.classList.remove("dragover"), drop.ondrop = event => {
        event.preventDefault(), drop.classList.remove("dragover"), selectBulkExcelFile(event.dataTransfer.files);
      }, content.querySelector("[data-apply-file]").onclick = applyWorkbook;
      bindBulkResultInputs(content);
      const templateButton = content.querySelector("[data-open-template]");
      templateButton && (templateButton.onclick = () => window.open(BULK_REGISTER_SHEET_LINKS[bulkRegister.type], "_blank", "noopener"));
      return;
    }
    content.querySelector("[data-global-photo]").onchange = event => addBulkPhotosAsGroups(event.target.files);
    const qaPhotos = content.querySelector("[data-add-qa-photos]");
    qaPhotos && (qaPhotos.onclick = addBulkQaPhotos);
    const aiDrop = content.querySelector("[data-ai-drop]");
    aiDrop.ondragover = event => {
      event.dataTransfer.types.includes("Files") && (event.preventDefault(), aiDrop.classList.add("dragover"));
    }, aiDrop.ondragleave = event => {
      event.target === aiDrop && aiDrop.classList.remove("dragover");
    }, aiDrop.ondrop = event => {
      !event.dataTransfer.files.length || event.target.closest("[data-drop-group]") || (event.preventDefault(), aiDrop.classList.remove("dragover"), addBulkPhotosAsGroups(event.dataTransfer.files));
    }, content.querySelectorAll("[data-group-file]").forEach(input => input.onchange = () => addBulkPhotosToGroup(input.dataset.groupFile, input.files)), content.querySelectorAll("[data-remove-photo]").forEach(button => button.onclick = event => {
      event.stopPropagation(), removeBulkPhoto(button.dataset.removePhoto);
    }), content.querySelectorAll("[data-primary-photo]").forEach(button => button.onclick = event => {
      event.stopPropagation();
      const group = bulkRegister.groups.find(item => item.photos.some(photo => photo.id === button.dataset.primaryPhoto));
      !group || group.primaryPhotoId === button.dataset.primaryPhoto || (group.primaryPhotoId = button.dataset.primaryPhoto, renderBulkRegister());
    }), content.querySelectorAll("[data-photo-id]").forEach(photo => {
      photo.onclick = event => {
        event.target.closest("button") || selectBulkPhoto(photo.dataset.photoId, event);
      }, photo.ondragstart = event => {
        bulkRegister.selectedPhotos.has(photo.dataset.photoId) || (bulkRegister.selectedPhotos.clear(), bulkRegister.selectedPhotos.add(photo.dataset.photoId), bulkRegister.lastSelectedPhoto = photo.dataset.photoId), event.dataTransfer.setData("text/plain", [...bulkRegister.selectedPhotos].join(",")), event.dataTransfer.effectAllowed = "move";
      }, photo.ondragover = event => {
        event.preventDefault(), event.stopPropagation();
      }, photo.ondrop = event => {
        event.preventDefault(), event.stopPropagation(), moveSelectedBulkPhotos(photo.dataset.groupId, photo.dataset.photoId);
      };
    }), content.querySelectorAll("[data-drop-group]").forEach(group => {
      group.ondragover = event => {
        event.dataTransfer.files.length || (event.preventDefault(), group.classList.add("dragover"));
      }, group.ondragleave = () => group.classList.remove("dragover"), group.ondrop = event => {
        event.preventDefault(), group.classList.remove("dragover"), event.dataTransfer.files.length ? addBulkPhotosToGroup(group.dataset.dropGroup, event.dataTransfer.files) : moveSelectedBulkPhotos(group.dataset.dropGroup);
      };
    });
    const clearSelection = content.querySelector("[data-clear-photo-selection]");
    clearSelection && (clearSelection.onclick = () => {
      bulkRegister.selectedPhotos.clear(), bulkRegister.lastSelectedPhoto = null, renderBulkRegister();
    }), content.querySelector("[data-analyze]").onclick = () => openBulkAnalyzeLoading(!1), bindBulkResultInputs(content);
  }
  function analyzedBulkValues(groupIndex) {
    return {
      category: "전자기기류/노트북",
      product: ["MacBook Pro 14", "무선 키보드", "ThinkPad X1 Carbon"][groupIndex % 3],
      assetNo: `AI-2026-${String(groupIndex + 1).padStart(4, "0")}`,
      price: ["2690000", "89000", "1850000"][groupIndex % 3],
      tags: "본사|IT"
    };
  }
  function openBulkAnalyzeLoading(force = !1) {
    const targets = bulkActiveGroups().filter(g => force || !bulkRegister.results.has(g.id) || bulkRegister.dirtyGroups.has(g.id));
    if (!targets.length) return;
    const back = document.createElement("div");
    back.className = "modal-back", back.style.zIndex = 340;
    const qa = new URLSearchParams(location.search).get("qa") === "bulk-ai";
    back.innerHTML = `<div class="modal sm bulk-ai-loading-modal" role="dialog" aria-modal="true" aria-label="AI 분석 중"><button type="button" data-close aria-label="분석 취소">×</button><div><span class="areg-ai-spinner" aria-hidden="true"></span><b>AI가 자산 사진을 분석하고 있습니다.</b></div>${qa ? '<div class="areg-ai-test-actions"><button class="btn" data-bulk-outcome="success">성공</button><button class="btn" data-bulk-outcome="review">정보 부족</button><button class="btn" data-bulk-outcome="error">분석 오류</button></div>' : ""}</div>`;
    let settled = !1;
    function close() {
      clearTimeout(bulkAnalyzeTimer), bulkAnalyzeTimer = null, back.remove();
    }
    function finish(outcome) {
      if (settled) return;
      if (settled = !0, close(), outcome === "error") {
        targets.forEach(g => bulkRegister.dirtyGroups.add(g.id)), renderBulkRegister(), toast("에러가 발생하였습니다. 잠시 후 다시 시도해보세요.");
        return;
      }
      const staged = /* @__PURE__ */new Map();
      targets.forEach((g, i) => {
        const values = analyzedBulkValues(bulkRegister.groups.indexOf(g));
        staged.set(g.id, {
          ...values,
          status: "success"
        }), outcome === "review" && i === 0 && staged.set(g.id, {
          ...values,
          category: "",
          status: "review"
        });
      }), staged.forEach((v, id) => {
        bulkRegister.results.set(id, v), bulkRegister.dirtyGroups.delete(id);
      }), bulkRegister.duplicateErrors.clear(), bulkRegister.selectedRows.clear(), bulkRegister.page = 1, bulkRegister.hasAnalyzed = !0, bulkRegister.errorsOnly = bulkErrorCount() > 0, renderBulkRegister();
    }

    if(designBulkHold)window.DashboardCases?.attach(back,{reference:'Web14',summary:'디자인 샘플은 결과를 선택할 때까지 분석 중 상태를 유지합니다.',cases:[
      ['analyze-success','전체 분석 성공','8번',()=>finish('success')],['analyze-review','분류 확인 필요','8번',()=>finish('review')],['analyze-error','전체 분석 기술 실패','8번',()=>finish('error')]
    ]});
    back.querySelector("[data-close]").onclick = () => {
      settled = !0, close();
    }, back.querySelectorAll("[data-bulk-outcome]").forEach(b => b.onclick = () => finish(b.dataset.bulkOutcome)), document.body.appendChild(back), !qa && !designBulkHold && new URLSearchParams(location.search).get("hold") !== "loading" && (bulkAnalyzeTimer = setTimeout(() => finish("success"), 1100));
  }
  function bindBulkResultInputs(content) {
    content.querySelectorAll('[data-result-extra]').forEach(el=>el.oninput=()=>{const result=bulkRegister.results.get(el.dataset.gid);result.extraValues||={};result.extraValues[el.dataset.resultExtra]=el.value;el.classList.toggle('is-error',el.value.length>100);content.querySelector('[data-bulk-save]').disabled=!bulkCanSave();});
    const checks = [...content.querySelectorAll("[data-result-check]")],
      all = content.querySelector("[data-result-all]"),
      syncSelection = () => {
        all && (all.checked = checks.length > 0 && checks.every(c => bulkRegister.selectedRows.has(c.dataset.resultCheck)), all.indeterminate = !all.checked && checks.some(c => bulkRegister.selectedRows.has(c.dataset.resultCheck)));
        const del2 = content.querySelector("[data-result-delete]");
        del2 && (del2.disabled = !bulkRegister.selectedRows.size);
      };
    checks.forEach(c => c.onchange = () => {
      c.checked ? bulkRegister.selectedRows.add(c.dataset.resultCheck) : bulkRegister.selectedRows.delete(c.dataset.resultCheck), syncSelection();
    }), all && (all.onchange = () => {
      checks.forEach(c => {
        c.checked = all.checked, c.checked ? bulkRegister.selectedRows.add(c.dataset.resultCheck) : bulkRegister.selectedRows.delete(c.dataset.resultCheck);
      }), syncSelection();
    }), syncSelection();
    const del = content.querySelector("[data-result-delete]");
    del && (del.onclick = () => openBulkDiscardConfirm(() => {
      bulkRegister.selectedRows.forEach(id => {
        bulkRegister.excluded.add(id), bulkRegister.dirtyGroups.delete(id);
      }), bulkRegister.selectedRows.clear(), bulkRegister.duplicateErrors.clear(), renderBulkRegister(), toast("삭제되었습니다.");
    }, {
      title: "삭제하시겠습니까?",
      body: "",
      confirmLabel: "삭제"
    }));
    const movePage = delta => {
        bulkRegister.page += delta, bulkRegister.selectedRows.clear(), renderBulkRegister();
      },
      prev = content.querySelector("[data-result-prev]"),
      next = content.querySelector("[data-result-next]"),
      size = content.querySelector("[data-result-size]");
    prev && (prev.onclick = () => movePage(-1)), next && (next.onclick = () => movePage(1)), size && (size.onchange = () => {
      bulkRegister.pageSize = Number(size.value), bulkRegister.page = 1, bulkRegister.selectedRows.clear(), renderBulkRegister();
    }), content.querySelectorAll("[data-calendar]").forEach(b => b.onclick = () => {
      const picker = content.querySelector(`[data-calendar-value="${b.dataset.calendar}"][data-gid="${b.dataset.gid}"]`),
        field = content.querySelector(`[data-result-field="${b.dataset.calendar}"][data-gid="${b.dataset.gid}"]`);
      picker.value = field.value.replaceAll(".", "-"), picker.showPicker();
    }), content.querySelectorAll("[data-calendar-value]").forEach(p => p.onchange = () => {
      updateBulkResult(p.dataset.gid, p.dataset.calendarValue, p.value.replaceAll("-", "."));
    });
    const errorsOnly = content.querySelector("[data-errors-only]");
    errorsOnly && (errorsOnly.onchange = () => {
      bulkRegister.errorsOnly = errorsOnly.checked, bulkRegister.page = 1, bulkRegister.selectedRows.clear(), renderBulkRegister();
    }), content.querySelectorAll("[data-pick-category]").forEach(button => button.onclick = () => openBulkCategoryModal(button.dataset.pickCategory)), content.querySelectorAll("[data-pick-tags]").forEach(button => button.onclick = () => openBulkTagModal(button.dataset.pickTags)), content.querySelectorAll("[data-pick-note]").forEach(button => button.onclick = () => {
      const result = bulkRegister.results.get(button.dataset.pickNote);
      result && window.AssetMemo.open({
        value: result.note || "",
        plainTextOnly: true,
        onSave: value => {
          updateBulkResult(button.dataset.pickNote, "note", value);
        }
      });
    }), content.querySelectorAll("[data-result-field]").forEach(field => {
      field.dataset.resultField === "price" && window.bindPurchasePriceInput(field);
      const update = () => {
        const result = bulkRegister.results.get(field.dataset.gid);
        if (!result) return;
        const key = field.dataset.resultField;
        if (key === "assetNo" && (field.value = field.value.replace(/[^A-Za-z0-9_-]/g, "")), key === "manufactured" || key === "purchaseDate" || key === "expiry") {
          const digits = field.value.replace(/\D/g, "").slice(0, key === "expiry" ? 8 : 6);
          field.value = key === "expiry" ? digits.length > 6 ? `${digits.slice(0, 4)}.${digits.slice(4, 6)}.${digits.slice(6)}` : digits.length > 4 ? `${digits.slice(0, 4)}.${digits.slice(4)}` : digits : digits.length > 4 ? `${digits.slice(0, 4)}.${digits.slice(4)}` : digits;
        }
        result[key] = field.value, (key === "product" || key === "assetNo") && bulkRegister.duplicateErrors.clear();
        const invalid = !!bulkInputErrors(result)[key];
        field.classList.toggle("is-error", invalid), field.setAttribute("aria-invalid", String(invalid)), field.closest("tr")?.classList.toggle("bulk-result-error", bulkResultHasError(result, field.dataset.gid)), result.status === "review" && !bulkResultHasError(result, field.dataset.gid) && (result.status = "success");
        const toggle = content.querySelector(".bulk-errors-toggle");
        toggle && (toggle.hidden = bulkErrorCount() === 0, toggle.hidden && (bulkRegister.errorsOnly = !1, toggle.querySelector("input").checked = !1));
        const save = content.querySelector("[data-bulk-save]");
        save && (save.disabled = !bulkCanSave());
      };
      field.oninput = update, field.onchange = () => {
        update(), renderBulkRegister();
      };
    });
  }
  function openBulkMenu(anchor) {
    document.querySelectorAll(".dropdown-menu, .hover-tip").forEach(m => m.remove());
    const actions = bulkActions();
    if (!actions.length) return;
    const menu = document.createElement("div");
    menu.className = "dropdown-menu", menu.innerHTML = actions.map(label => `<button type="button" data-bulk-action="${label}">${label}</button>`).join("");
    const r = anchor.getBoundingClientRect();
    menu.style.cssText = `position:fixed;top:${r.bottom + 4}px;right:${window.innerWidth - r.right}px;min-width:${Math.max(r.width, 160)}px`, document.body.appendChild(menu);
    let tip = null;
    menu.querySelectorAll("button").forEach(b => {
      b.onclick = event => {
        if (event.stopPropagation(), b.dataset.bulkAction === "일괄 추가") {
          if (!canManageAssets()) return;
          menu.remove(), resetBulkRegister(), activeScreen = "bulk-register", render();
        } else toast("일괄 배정 화면은 기획서에서 확인해 주세요.");
      }, b.addEventListener("mouseenter", () => {
        if (b.dataset.bulkAction === "일괄 추가") return;
        tip = document.createElement("div"), tip.className = "hover-tip", tip.textContent = "PM: 기획서에서 명세 확인", document.body.appendChild(tip);
        const br = b.getBoundingClientRect();
        tip.style.cssText = `position:fixed;top:${br.top + br.height / 2}px;right:${window.innerWidth - br.left + 8}px;transform:translateY(-50%);`;
      }), b.addEventListener("mouseleave", () => {
        tip && (tip.remove(), tip = null);
      });
    }), setTimeout(() => {
      const close = e => {
        menu.contains(e.target) || (menu.remove(), tip && tip.remove(), document.removeEventListener("click", close));
      };
      document.addEventListener("click", close);
    });
  }
  // 태그 관리는 자산 추가·수정 취소와 관계없이 저장된다.
  window.addEventListener("asset-tags-saved", ({detail: {renamed, deletedOrigs}}) => {
    const labels = state.filters.labels;
    if (!deletedOrigs.length && !renamed.length) return;
    const names = new Map(renamed.map(({from, to}) => [from, to]));
    state.filters.labels = labels.filter(v => !deletedOrigs.includes(v))
      .map(v => names.get(v) ?? v).sort((a, b) => a.localeCompare(b, "ko"));
    if (labels.length !== state.filters.labels.length) {
      state.page = 1;
      state.statFilter = null;
    }
    if (activeScreen === "list" && state.view === "all") render();
  });

  function openFilterModal() {
    const esc = window.AssetExtra.esc;
    const tags = window.DATA.tags.slice().sort((a, b) => a.localeCompare(b, "ko")).map(v => [v, v]);
    const groups = {status: "상태", expiry: "유효기한", labels: "태그", note: "메모"};
    const options = {
      status: STATUS_ORDER.map(v => [v, STATUS_LABEL[v][0]]),
      expiry: Object.entries(EXP_LABEL),
      labels: tags,
      note: [["has", "있음"], ["none", "없음"]]
    };
    const keys = Object.keys(groups);
    const draft = {};
    let group = "status";
    const back = modal(`
      <div class="modal asset-filter-modal" role="dialog" aria-label="자산 필터" aria-modal="true">
        <h3>필터</h3>
        <div class="fmodal">
          <div class="filter-side">
            <div class="groups" id="f-groups">${keys.map(k => `
              <button data-g="${k}">
                <span class="g-text"><span class="g-name">${groups[k]}</span><span class="g-sum"></span></span>
                <span class="dot" aria-hidden="true"></span>
              </button>`).join("")}</div>
            <div id="f-sum" aria-live="polite"></div>
          </div>
          <div class="opts" id="f-opts">
            <input type="search" class="picker-search" id="f-search" placeholder="검색" aria-label="태그 검색" hidden>
            <div class="picker-toolbar">
              <label class="picker-check"><input type="checkbox" id="f-select-all">전체</label>
              <button id="f-group-reset" class="right" aria-label="현재 항목 초기화" title="초기화">${RESET_ICON}</button>
            </div>
            <div id="f-dynamic"></div>
          </div>
        </div>
        <div class="foot">
          <button class="btn" data-close>취소</button>
          <button class="btn primary" id="f-apply">적용</button>
        </div>
      </div>`);
    const find = selector => back.querySelector(selector);
    const search = find("#f-search"), all = find("#f-select-all"), list = find("#f-dynamic");
    const buttons = [...back.querySelectorAll("[data-g]")];
    const selected = k => options[k].filter(([v]) => draft[k].has(v));
    const rows = () => [...list.querySelectorAll("[data-v]")];

    function refreshSelection() {
      const visible = rows();
      let checked = 0;
      for (const box of visible) {
        box.checked = draft[group].has(box.dataset.v);
        if (box.checked) checked++;
      }
      all.checked = checked > 0 && checked === visible.length;
      all.indeterminate = checked > 0 && checked < visible.length;
      let count = 0, total = 0;
      for (const button of buttons) {
        const k = button.dataset.g;
        // 왼쪽 요약은 검색·선택 순서와 무관하게 전체 옵션 순서를 따른다.
        const values = selected(k);
        count += values.length;
        total += options[k].length;
        button.classList.toggle("active", k === group);
        button.setAttribute("aria-pressed", String(k === group));
        button.querySelector(".dot").hidden = !values.length;
        const summary = button.querySelector(".g-sum");
        summary.innerHTML = `<span>${esc(values[0]?.[1] ?? "선택 항목 없음")}</span>` +
          (values.length > 1 ? ` <span>+${values.length - 1}</span>` : "");
      }
      find("#f-sum").innerHTML = `선택됨 <b>${count}</b> / ${total}`;
    }

    function drawOptions() {
      const source = options[group];
      search.hidden = group !== "labels" || !source.length;
      find(".picker-toolbar").hidden = !source.length;
      const q = search.hidden ? "" : search.value.trim().toLowerCase();
      all.closest(".picker-check").hidden = !!q;
      all.disabled = !!q || !source.length;
      const matches = source.filter(([, label]) => label.toLowerCase().includes(q));
      list.innerHTML = matches.length ? matches.map(([v, label]) =>
        `<label class="opt"><input type="checkbox" data-v="${esc(v)}">${esc(label)}</label>`
      ).join("") : `<div class="muted">${source.length ? "결과가 없습니다." : "표시할 목록이 없습니다."}</div>`;
      list.scrollTop = 0;
      refreshSelection();
    }
    function show(k, query = "") {
      group = k;
      search.value = query;
      drawOptions();
    }
    function resetDraft() {
      options.labels = tags;
      keys.forEach(k => { draft[k] = new Set(state.filters[k]); });
      show("status");
    }
    buttons.forEach(button => button.onclick = () => {
      if (group !== button.dataset.g) show(button.dataset.g);
    });
    search.oninput = drawOptions;
    const toggle = (v, checked) => checked ? draft[group].add(v) : draft[group].delete(v);
    list.onchange = ({target}) => {
      toggle(target.dataset.v, target.checked);
      refreshSelection();
    };
    all.onchange = () => {
      rows().forEach(box => toggle(box.dataset.v, all.checked));
      refreshSelection();
    };
    find("#f-group-reset").onclick = () => {
      draft[group].clear();
      refreshSelection();
    };
    find("#f-apply").onclick = () => {
      keys.forEach(k => { state.filters[k] = selected(k).map(([v]) => v); });
      state.statFilter = null;
      state.page = 1;
      back.remove();
      render();
    };
    resetDraft();

    // 케이스는 모달 초안만 바꾸고 회사 태그 원본은 유지한다.
    const preview = (key, values, query = "", empty = false) => {
      options.labels = empty ? [] : tags;
      keys.forEach(k => { draft[k] = new Set(k === key ? values : []); });
      show(key, query);
    };
    const hit = tags.some(([v]) => v.includes("점")) ? "점" : tags[0]?.[0];
    const first = tags.find(([v]) => v.includes(hit))?.[0];
    const outside = tags.find(([v]) => !v.includes(hit))?.[0];
    window.DashboardCases?.attach(back, {
      reference: "Web 공통02", reset: resetDraft,
      summary: "예시는 모달 안에서만 바뀝니다. 취소(7번)로 버리거나 적용(8번) 후 목록과 통계를 확인하세요.",
      cases: [
        ["selection-none", "전체 미선택", "1·3·6번", () => preview("status", [])],
        ["selection-one", "상태 한 개 선택", "1·3·5번", () => preview("status", ["lost"])],
        ["selection-all", "상태 전체 선택", "3·5·6번", () => preview("status", STATUS_ORDER)],
        ["expiry-partial", "유효기한 부분 선택", "1·3·5번", () => preview("expiry", ["over", "soon"])],
        ["memo-has", "메모 있음", "3·5번", () => preview("note", ["has"])],
        ...(tags.length ? [
          ["search-clear", "태그 검색어 지우기 · 전체 다시 표시", "2·3번", () => { options.labels = tags; show("labels"); }],
          ["search-hit", "태그 검색 결과 · 전체 숨김", "2·3·5번", () => preview("labels", [], hit)],
          ["search-hidden", "검색 밖 선택 유지", "1~4·6번", () => preview("labels", [first, outside].filter(Boolean), hit)],
          ["search-empty", "태그 검색 결과 없음 · 전체 숨김", "2~4·8번", () => preview("labels", [first], "일치하는 결과 없음 999")]
        ] : []),
        ["tags-empty", "등록 태그 없음", "5·6번", () => preview("labels", [], "", true)]
      ]
    });
  }
  function applyClassificationScope(picked) {
    classificationScopes[state.view] = picked;
    try { localStorage.setItem(scopeStorageKey(state.view), JSON.stringify(picked)); } catch {}
    state.statFilter = null;
    state.page = 1;
    render();
  }
  function openCategoryFilterModal() {
    return window.openAssetCategoryScopeModal({
      categories:viewableCategories().filter(cat => cat.type === state.productType),
      keyOf: category => scopeKey(category),
      selected:classificationScopes[state.view] || [],
      onApply:applyClassificationScope
    });
  }
  // 구성원 기능의 데모 설정과 데이터를 사용하며, 종합 보기의 분류 범위는 배정 자산 목록에도 적용한다.
  function memberFilterFields(name) {
    const info = MEMBER_INFO[name] || {};
    return {
      '그룹': info.team, '직무/직급': info.jobTitle, '등급': info.grade,
      '직원': name, '근무지': info.worksite, '사용자 지정 속성': info.attribute
    };
  }
  function visibleMemberGroup(group) {
    const scope = window.AssetPrototypeActor.memberGroups;
    return window.AssetPrototypeActor.role === 'admin' || !scope || scope.includes(group);
  }
  function memberMatches(name) {
    const fields = memberFilterFields(name);
    if (!visibleMemberGroup(fields['그룹'])) return false;
    const filter = state.filters.member;
    if (!filter) return true;
    if (!filter.leaders && MEMBER_INFO[name]?.role === '리더') return false;
    if (!filter.retired && ['retired','resigned','inactive'].includes(window.DATA.targetStatuses.employee[name])) return false;
    return Object.entries(filter.values).every(([field, values]) =>
      !values.length || values.includes(fields[field]));
  }
  function openMemberFilterModal() {
    const draft = structuredClone(state.filters.member || {values:{}, leaders:true, retired:true});
    const names = [...new Set(viewableAssets().flatMap(a => (a.assignments || []).map(r => r.employee)).filter(Boolean))];
    const fields = Object.keys(memberFilterFields('')).filter(field =>
      !(field === '등급' && window.ASSET_MEMBER_GRADE_ENABLED === false ||
        field === '직무/직급' && window.ASSET_MEMBER_JOB_TITLE_ENABLED === false));
    let field = fields[0], reset = false, descendants = true;
    const back = modal(`<div class="modal lg" role="dialog" aria-label="구성원 필터"><h3>구성원 필터</h3>
      <div class="fmodal"><div class="groups" data-fields></div><div class="opts">
      <input class="picker-search" type="search" placeholder="검색">
      <div class="picker-toolbar"><label data-tree><input type="checkbox" checked> 하위 그룹도 함께 선택</label>
      <button class="filter-reset" aria-label="초기화">${RESET_ICON}</button></div><div data-values></div></div></div>
      <div class="picker-toolbar"><label><input type="checkbox" data-include="leaders"> 리더 포함</label>
      <label><input type="checkbox" data-include="retired"> 퇴사자 포함</label></div>
      <div class="foot"><button class="btn" data-close>취소</button><button class="btn primary" data-apply>적용</button></div></div>`);
    const query = back.querySelector('.picker-search'), apply = back.querySelector('[data-apply]');
    const groups = MEMBER_GROUP_TREE.flatMap(function flatten(node) {
      return [node, ...(node.children || []).flatMap(flatten)];
    });
    function draw() {
      const picked = draft.values[field] || [];
      const candidates = field === '그룹' ? groups.map(node => node.name)
        : [...new Set(names.filter(name => visibleMemberGroup(MEMBER_INFO[name]?.team)).map(name => memberFilterFields(name)[field]).filter(Boolean))].sort();
      back.querySelector('[data-fields]').innerHTML = fields.map(f => `<button data-field="${f}" class="${f === field ? 'active' : ''}">${f}</button>`).join('');
      back.querySelector('[data-tree]').hidden = field !== '그룹';
      back.querySelector('[data-values]').innerHTML = candidates.filter(v => v.toLowerCase().includes(query.value.trim().toLowerCase())).map(v =>
        `<label class="opt"><input type="checkbox" value="${bulkEsc(v)}" ${picked.includes(v) ? 'checked' : ''} ${field === '그룹' && !visibleMemberGroup(v) ? 'disabled' : ''}>${bulkEsc(v)}</label>`).join('') || '<p class="muted">결과가 없습니다.</p>';
      apply.disabled = !reset && !Object.values(draft.values).some(values => values.length);
    }
    back.querySelector('[data-fields]').onclick = e => {
      const target = e.target.closest('[data-field]'); if (!target) return;
      field = target.dataset.field; query.value = ''; draw();
    };
    back.querySelector('[data-values]').onchange = e => {
      const box = e.target, picked = new Set(draft.values[field] || []);
      const toggle = value => box.checked ? picked.add(value) : picked.delete(value);
      toggle(box.value);
      if (field === '그룹' && descendants) {
        const visit = node => (node.children || []).forEach(c => { if (visibleMemberGroup(c.name)) toggle(c.name); visit(c); });
        visit(groups.find(node => node.name === box.value));
      }
      draft.values[field] = [...picked]; draw();
    };
    query.oninput = draw;
    back.querySelector('[data-tree] input').onchange = e => { descendants = e.target.checked; };
    back.querySelector('.filter-reset').onclick = () => { draft.values[field] = []; reset = true; draw(); };
    back.querySelectorAll('[data-include]').forEach(box => {
      box.checked = draft[box.dataset.include];
      box.onchange = () => { draft[box.dataset.include] = box.checked; };
    });
    apply.onclick = () => { state.filters.member = draft; state.page = 1; back.remove(); render(); };
    draw();
  }
  // 회사별 설정과 근무지 데이터는 프로토타입의 데모 값으로 시작한다.
  const worksiteSettings = window.ASSET_WORKSITE_FILTER_SETTINGS || {
    enabled: ['도', '도시', '근무지 그룹', '등급', '유통사 및 채널'],
    extraFields: ['운영 형태'],
    records: {
      '강남점': {'근무지 그룹':'매장', '등급':'A', '운영 형태':'직영', '유통사 및 채널':'자사 / 오프라인'},
      '역삼점': {'근무지 그룹':'매장', '등급':'B', '운영 형태':'가맹', '유통사 및 채널':'협력사 / 오프라인'},
      '판교점': {'근무지 그룹':'매장', '등급':'A', '운영 형태':'직영', '유통사 및 채널':'자사 / 온라인'},
      '본사': {'근무지 그룹':'본부'}
    }
  };
  function inactiveWorksite(name) {
    return window.DATA.targetStatuses.worksite[name] === 'inactive';
  }
  function visibleWorksite(name) {
    const actor = window.AssetPrototypeActor;
    if (inactiveWorksite(name)) return actor.canViewInactiveWorksites ?? (actor.role === 'admin');
    return actor.role === 'admin' || !actor.viewableWorksites || actor.viewableWorksites.includes(name);
  }
  function worksiteValue(name, field) {
    const [province, city] = (WS_ADDRESS[name] || '').split(' ');
    if (field === '근무지') return name;
    if (field === '도') return province || '도 미지정';
    if (field === '도시') return city ? province + ' / ' + city : '도시 미지정';
    return worksiteSettings.records[name]?.[field] || '미등록';
  }
  function worksiteMatches(name) {
    return visibleWorksite(name) && Object.entries(state.filters.worksite || {}).every(
      ([field, values]) => !values.length || values.includes(worksiteValue(name, field)));
  }
  function worksiteLink(name) {
    const title = (inactiveWorksite(name) ? '[비활성] ' : '') + name;
    return `<a href="worksite-detail.html?name=${encodeURIComponent(name)}" target="_blank" rel="noopener" data-worksite-link>${bulkEsc(title)}</a>`;
  }
  function openWorksiteFilterModal() {
    const draft = structuredClone(state.filters.worksite || {});
    const actor = window.AssetPrototypeActor;
    const names = [...new Set([...Object.keys(WS_CODE), ...Object.keys(worksiteSettings.records),
      ...viewableAssets().flatMap(a => (a.assignments || []).map(x => x.worksite))])]
      .filter(name => name && visibleWorksite(name));
    const extras = worksiteSettings.extraFields.filter(f => !actor.viewableWorksiteFields || actor.viewableWorksiteFields.includes(f));
    const fields = ['도', '도시', ...extras, '근무지 그룹', '등급', '유통사 및 채널', '근무지']
      .filter(f => f === '근무지' || extras.includes(f) || worksiteSettings.enabled.includes(f))
      .filter(f => f === '근무지' || names.length);
    let field = fields[0], reset = false;
    const back = modal(`<div class="modal lg" role="dialog" aria-label="근무지 필터"><h3>근무지 필터</h3>
      <div class="fmodal"><div class="groups" data-fields></div><div class="opts">
      <input class="picker-search" type="search" placeholder="검색"><div class="picker-toolbar">
      <label><input type="checkbox" data-all> 전체</label><button class="btn sm" data-managed>내 담당 근무지</button>
      <button class="filter-reset" aria-label="초기화">${RESET_ICON}</button></div><div data-values></div></div></div>
      <div class="foot"><button class="btn" data-close>취소</button><button class="btn primary" data-apply>적용</button></div></div>`);
    const el = sel => back.querySelector(sel);
    const query = el('.picker-search'), all = el('[data-all]'), apply = el('[data-apply]');
    function options() {
      return [...new Set(names.filter(n => field !== '근무지' || !inactiveWorksite(n)).map(n => worksiteValue(n, field)))]
        .sort((a,b) => a.localeCompare(b,'ko')).filter(v => v.toLowerCase().includes(query.value.trim().toLowerCase()));
    }
    function select(values, checked) {
      const picked = new Set(draft[field] || []);
      for (const value of values) checked ? picked.add(value) : picked.delete(value);
      draft[field] = [...picked];
      draw();
    }
    function draw() {
      const picked = draft[field] || [], values = options();
      el('[data-fields]').innerHTML = fields.map(f => `<button data-field="${bulkEsc(f)}" class="${f === field ? 'active' : ''}">${bulkEsc(f)}</button>`).join('');
      const managed = actor.managedWorksites || [];
      el('[data-managed]').hidden = field !== '근무지' || !values.some(n => managed.includes(n));
      all.checked = !!values.length && values.every(v => picked.includes(v));
      all.indeterminate = !all.checked && values.some(v => picked.includes(v));
      let group;
      el('[data-values]').innerHTML = values.map(v => {
        const split = ['도시','유통사 및 채널'].includes(field) ? v.split(' / ') : [v];
        const parent = split.length > 1 ? split[0] : '';
        const heading = parent && parent !== group ? `<strong>${bulkEsc(parent)}</strong>` : '';
        group = parent;
        return heading + `<label class="opt"><input type="checkbox" value="${bulkEsc(v)}" ${picked.includes(v) ? 'checked' : ''}>${bulkEsc(split.at(-1))}</label>`;
      }).join('') || '<p class="muted">결과가 없습니다.</p>';
      apply.disabled = !reset && !Object.values(draft).some(values => values.length);
    }
    el('[data-fields]').onclick = e => {
      const button = e.target.closest('[data-field]');
      if (button) { field = button.dataset.field; query.value = ''; draw(); }
    };
    query.oninput = draw;
    all.onchange = () => select(options(), all.checked);
    el('[data-values]').onchange = e => select([e.target.value], e.target.checked);
    el('[data-managed]').onclick = () => select(options().filter(n => actor.managedWorksites?.includes(n)), true);
    el('.filter-reset').onclick = () => { draft[field] = []; reset = true; draw(); };
    apply.onclick = () => { state.filters.worksite = draft; state.page = 1; back.remove(); render(); };
    draw();
  }
  function modal(html, {
    closeOnBackdrop = !1
  } = {}) {
    const back = document.createElement("div");
    return back.className = "modal-back", back.innerHTML = html, back.addEventListener("click", e => {
      closeOnBackdrop && e.target === back && back.remove();
    }), back.querySelectorAll("[data-close]").forEach(b => b.onclick = () => back.remove()), document.body.appendChild(back), back;
  }
  function openQrDownloadModal() {
    const PAGE_SIZE = 100, LIMIT = 2000;
    let pending = false, failure = "";
    const source = getFiltered().slice().sort((a, b) => a.product.localeCompare(b.product, "ko"));
    const format = window.formatAssetCount;
    const selected = new Set();
    let list = source, page = 1, pageItems = [], notice;
    const m = modal(`
      <div class="modal qr-download-modal" role="dialog" aria-modal="true" aria-labelledby="qr-title">
        <h3 id="qr-title">QR 다운로드</h3>
        <div class="body">
          <input type="search" class="picker-search" id="qr-search" aria-label="고유관리번호 또는 품목명 검색" placeholder="고유관리번호/품목명">
          <div class="picker-toolbar">
            <label class="picker-check"><input type="checkbox" id="qr-page-all"><span>현재 페이지 전체 선택</span></label>
          </div>
          <div id="qr-rows"></div>
          <div class="pager" id="qr-pager"></div>
        </div>
        <div class="sum" id="qr-sum" aria-live="polite"></div>
        <div class="foot">
          <button class="btn" data-close>취소</button>
          <button class="btn primary" id="qr-go" disabled>다운로드</button>
        </div>
      </div>`);
    const find = selector => m.querySelector(selector);
    const search = find("#qr-search"), pageAll = find("#qr-page-all");
    const rows = find("#qr-rows"), pager = find("#qr-pager"), go = find("#qr-go");
    function updateSelection() {
      const full = selected.size >= LIMIT;
      let checked = 0;
      for (const input of rows.querySelectorAll("input[data-id]")) {
        input.checked = selected.has(input.dataset.id);
        if (input.checked) checked++;
        input.disabled = full && !input.checked;
        input.parentElement.classList.toggle("is-disabled", input.disabled);
      }
      pageAll.checked = checked > 0 && checked === pageItems.length;
      pageAll.indeterminate = checked > 0 && checked < pageItems.length;
      pageAll.disabled = !pageItems.length || (full && !checked);
      pageAll.parentElement.classList.toggle("is-disabled", pageAll.disabled);
      pageAll.setAttribute("aria-label", pageAll.checked || (full && checked)
        ? "현재 페이지의 선택 해제" : "현재 페이지 전체 선택");
      find("#qr-sum").innerHTML = `선택됨 <strong>${format(selected.size)} / ${format(LIMIT)}</strong>`;
      go.disabled = pending || selected.size === 0 || selected.size > LIMIT;
    }
    function renderPage() {
      const q = search.value.trim().toLowerCase();
      const filtered = q ? list.filter(a => [a.product, a.assetNo].some(v =>
        String(v || "").toLowerCase().includes(q))) : list;
      const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      page = Math.min(pages, Math.max(1, page));
      pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
      rows.innerHTML = pageItems.map(a => `<label class="picker-member-row">
        <input type="checkbox" data-id="${bulkEsc(a.id)}">
        <span class="picker-member-info">
          <b>${bulkEsc(a.product)}</b><span>${bulkEsc(a.assetNo || "-")}</span>
        </span>
        <span class="muted">${bulkEsc(a.group)} › ${bulkEsc(a.sub)}</span>
      </label>`).join("") || '<p class="muted">대상 자산이 없습니다.</p>';
      rows.scrollTop = 0;
      pager.innerHTML = `
        <button data-qp="prev" aria-label="이전 페이지" ${page === 1 ? "disabled" : ""}>‹</button>
        ${pageNumbers(page, pages).map(n => `<button data-qp="${n}" class="${n === page ? 'active' : ''}" ${n === page ? 'aria-current="page"' : ''}>${n}</button>`).join("")}
        <button data-qp="next" aria-label="다음 페이지" ${page === pages ? "disabled" : ""}>›</button>`;
      updateSelection();
    }
    search.oninput = () => { page = 1; renderPage(); };
    pager.onclick = e => {
      const target = e.target.dataset.qp;
      if (!target) return;
      page = target === "prev" ? page - 1 : target === "next" ? page + 1 : Number(target);
      renderPage();
    };
    rows.onchange = e => {
      const cb = e.target;
      if (!cb.dataset.id) return;
      if (!cb.checked) selected.delete(cb.dataset.id);
      else if (selected.size < LIMIT) selected.add(cb.dataset.id);
      updateSelection();
    };
    pageAll.onchange = () => {
      const ids = pageItems.map(a => String(a.id));
      const missing = ids.filter(id => !selected.has(id));
      const available = LIMIT - selected.size;
      if (!missing.length || available === 0) {
        ids.forEach(id => selected.delete(id));
      } else {
        missing.slice(0, available).forEach(id => selected.add(id));
        if (missing.length > available) {
          // 공통 cm_maxselect_fe
          notice?.remove();
          notice = document.createElement("div");
          notice.className = "qr-limit-toast";
          notice.setAttribute("role", "status");
          notice.textContent = `최대 ${format(LIMIT)}개까지 선택 가능합니다.`;
          m.appendChild(notice);
          const current = notice;
          setTimeout(() => current.remove(), 2500);
        }
      }
      updateSelection();
    };
    go.onclick = () => {
      if (pending || !selected.size || selected.size > LIMIT) return;
      const items = list.filter(a => selected.has(String(a.id)));
      const d = new Date(), p2 = n => String(n).padStart(2, "0");
      const ts = `${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
      const file = items.length === 1
        ? window.assetDownloadFileName(`QR_${items[0].assetNo || items[0].id}_${ts}.png`)
        : `Asset_QR_${ts}.zip`;
      pending = true;
      go.disabled = true;
      const trial = failure;
      failure = "";
      window.setTimeout(() => {
        if (!m.isConnected) return;
        pending = false;
        if (trial === "request") {
          updateSelection();
          toast("에러가 발생하였습니다. 잠시 후 다시 시도해보세요.");
          return;
        }
        m.remove();
        showQrDownload(file, items.length, trial === "generate");
      }, 350);
    };
    // 시제품의 파일 생성 상태 예시. 네트워크 요청이나 실제 파일 저장은 하지 않는다.
    function showQrDownload(file, count, fail) {
      let panel = document.getElementById("qr-status-panel");
      if (!panel) {
        panel = document.createElement("aside");
        panel.id = "qr-status-panel";
        panel.setAttribute("aria-label", "다운로드");
        panel.innerHTML = '<header><strong>다운로드</strong><button class="btn" aria-label="닫기">닫기</button></header><div class="muted">프로토타입 예시 · 실제 파일은 생성되지 않습니다.</div><div aria-live="polite"></div>';
        document.body.appendChild(panel);
        panel.querySelector("button").onclick = () => { panel.hidden = true; };
      }
      panel.hidden = false;
      const entry = document.createElement("div");
      const name = document.createElement("span"), status = document.createElement("span");
      name.textContent = file + " (" + format(count) + "건)";
      status.textContent = "파일 생성 중";
      entry.append(name, status);
      panel.lastElementChild.prepend(entry);
      window.setTimeout(() => {
        status.textContent = fail ? "파일 생성 실패" : "다운로드 가능";
        if (!fail) {
          const action = document.createElement("button");
          action.className = "btn";
          action.textContent = "다운로드";
          action.onclick = () => { status.textContent = "다운로드 예시 확인 완료"; };
          entry.append(action);
        }
      }, 1500);
    }
    // 검토용 예시 자산은 이 팝업 안에서만 사용한다.
    function preview(count = 0, query = "그램", inPage = 0) {
      failure = "";
      notice?.remove();
      selected.clear();
      const demo = (n, match) => ({
        id: (match ? "IT-" : "OFF-") + n,
        product: match ? "그램 16 (2024)" : "모니터 27",
        assetNo: (match ? "IT-2024-" : "OFF-2024-") + String(n).padStart(4, "0"),
        group: "전자기기류", sub: match ? "노트북" : "모니터"
      });
      const matches = Array.from({length: 120}, (_, i) => demo(i + 1, true));
      const outside = Array.from({length: count - inPage}, (_, i) => demo(i + 1, false));
      list = [...matches, ...outside];
      outside.forEach(a => selected.add(a.id));
      matches.slice(0, inPage).forEach(a => selected.add(a.id));
      page = 1;
      search.value = query;
      renderPage();
    }
    function reset() {
      failure = "";
      notice?.remove();
      selected.clear();
      list = source;
      page = 1;
      search.value = "";
      renderPage();
    }
    renderPage();
    window.DashboardCases?.attach(m, {
      title: "QR 다운로드", reference: "Web02 · 17번", handlesSelection: true, handlesSearch: true,
      summary: "예시에서 ‘현재 페이지 전체 선택’을 눌러 보세요. 검색 결과 밖의 선택도 2,000개 한도에 포함됩니다.",
      reset, cases: [
        ["qr-partial", "1,990개 선택 · 10개만 추가", "Web02 · Case 17-2-2", () => preview(1990)],
        ["qr-exact", "1,900개 선택 · 정확히 100개 추가", "Web02 · Case 17-2-1", () => preview(1900)],
        ["qr-limit", "2,000개 선택 · 해제 후 다시 선택", "Web02 · Case 17-2-3", () => preview(2000, "그램", 10)],
        ["qr-none", "선택 없음 · 페이지 이동", "Web02 · 17-4, 17-7", () => preview(0, "")],
        ["qr-empty", "검색 결과 없음 · 선택 유지", "Web02 · 17-1, 17-3", () => preview(1990, "검색 결과 없음")],
        ["qr-accepted", "요청 접수 후 파일 생성", "Web02 · Case 17-7-1, 17-7-3", () => preview(1, "그램", 1)],
        ["qr-retry", "접수 실패 후 재시도", "Web02 · Case 17-7-2", () => { preview(2, "그램", 2); failure = "request"; }],
        ["qr-generate-error", "요청 접수 후 생성 실패", "Web02 · Case 17-7-3", () => { preview(2, "그램", 2); failure = "generate"; }],
        ["qr-reset", "현황 목록 기준으로 초기화", "Web02 · 17번", reset]
      ]
    });
  }
  function toast(msg) {
    const t = document.createElement("div");
    t.textContent = msg, t.style.cssText = "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#1b1d1f;color:#fff;padding:10px 16px;border-radius:8px;font-size:12.5px;z-index:500;box-shadow:0 8px 24px rgba(0,0,0,.25)", document.body.appendChild(t), setTimeout(() => t.remove(), 1800);
  }
  // 디자인 시나리오는 현황 > 전체의 데이터/조건만 바꾼다. 다른 화면을 열지 않는다.
  if(window.PrototypeCases){
    const copy=value=>JSON.parse(JSON.stringify(value)), seedAssets=copy(assets),seedCategories=copy(window.DATA.categories),originalManage=window.hasPrototypeAssetManagePermission;
    let activeCase='default';
    function resetOverviewCase(){
      unavailableIds.clear();
      memberQaHiddenCategories.clear();
      assets.splice(0,assets.length,...copy(seedAssets));
      window.DATA.categories.splice(0,window.DATA.categories.length,...copy(seedCategories));
      window.hasPrototypeAssetManagePermission=originalManage;
      state.search='';state.filters=emptyFilters();state.statFilter=null;state.page=1;state.pageSize=20;state.sort={key:'updatedAt',dir:'desc'};classificationScopes.all=[];
      selected.clear();
    }
    function applyOverviewCase(key){
      resetOverviewCase();activeCase=key;
      const cats=window.DATA.categories;
      if(['state-only','view-only','partial-view','no-view','private-expiry'].includes(key)){
        window.hasPrototypeAssetManagePermission=()=>false;
        cats.forEach((c,i)=>{
          c.view=key==='no-view'||key==='partial-view'&&i!==0?'관리자만':'회사의 모든 구성원';
          c.assign=key==='state-only'?'회사의 모든 구성원':'관리자만';
          c.edit='관리자만';
          if(key==='private-expiry')c.privateFields=[...new Set([...(c.privateFields||[]),'expiry'])];
        });
      }
      if(key==='no-assets')assets.splice(0);
      if(key==='no-results')state.search='일치하는 자산 없음';
      if(key==='filter-chips'){state.filters.status=['assigned'];state.filters.labels=[seedAssets.find(a=>a.labels?.length)?.labels[0]].filter(Boolean);}
      if(key.startsWith('status:'))state.filters.status=[key.split(':')[1]];
      if(key.startsWith('expiry:'))state.filters.expiry=[key.split(':')[1]];
      if(key==='many-rows'&&seedAssets[0])for(let i=0;i<65;i++)assets.push({...copy(seedAssets[0]),id:`DESIGN-PAGE-${i}`,assetNo:`DESIGN-${String(i+1).padStart(3,'0')}`});
      if(key==='row-variants'){
        const rows=assets.filter(a=>!a.deleted_at).slice(0,5);
        rows.forEach((a,i)=>{a.updatedAt=`2099-01-0${9-i}`;a.photo=null;a.photos=[];a._photos=[];a.labels=i===0?['본사','개발팀','신규','중요','공용','테스트','IT','업무용','보안','확인']:[];a.note=i===0?'디자인 확인용 메모':'';a.expiry=['2026-10-01','2026-09-08','2026-09-01','',null][i];});
      }
      render();
      if(key==='delete-preview-missing'){
        const button=document.querySelector('#btn-bulk-delete');
        if(button){
          [...document.querySelectorAll('tbody [data-check]')].slice(0,2).forEach(box=>box.click());
          button.dataset.previewMissing='1';
        }
      }
      if(key==='selected-one')document.querySelector('tbody [data-check]')?.click();
      if(key==='selected-all')document.querySelector('[data-check-all]')?.click();
      if(key==='search-focus')document.querySelector('#search-input')?.focus();
      window.PrototypeCases.refresh();
    }
    const item=(id,label,reference)=>({id,label,reference,run:()=>applyOverviewCase(id)});
    const provider={
      id:'overview-all',title:'현황 > 전체',reference:'Web02',
      matches:()=>activeScreen==='list'&&state.view==='all',
      get active(){return activeCase;},set active(value){activeCase=value;},
      summary:()=>`${canManageAssets()?'자산 관리 가능':'자산 관리 불가'} · 조회 가능 소분류 ${viewableCategories().length}개 · 결과 ${getFiltered().length}건`,
      reset:()=>applyOverviewCase('default'),
      sections:[
        {title:'데이터·빈 상태',items:[item('default','기본 데이터','명세 5·6·14'),item('no-assets','등록된 자산 없음','Case 14-2'),item('no-results','검색 결과 없음','Case 14-3'),item('filter-chips','필터 적용·선택값 칩','명세 10'),item('many-rows','다수 데이터·페이지네이션','명세 16')]},
        {title:'권한에 따른 표시',items:[item('state-only','조회·배정 및 상태 관리 가능','추가·삭제 숨김 / 배정 가능'),item('view-only','조회만 가능','추가·배정·일괄 작업·삭제 숨김'),item('partial-view','일부 소분류만 조회 가능','조회 범위·통계·목록 축소'),item('no-view','조회 가능한 소분류 없음','Case 14-1'),item('private-expiry','유효기한 비공개·조회 제한','명세 6·14-2')]},
        {title:'목록의 상태·정보 표현',items:[...Object.entries(STATUS_LABEL).map(([key,value])=>item(`status:${key}`,`${value[0]} 자산만 표시`,'명세 14-2 상태')),...[['valid','유효'],['soon','만료 예정'],['over','만료'],['none','미설정']].map(([key,label])=>item(`expiry:${key}`,`유효기한: ${label}`,'명세 6·14-2')),item('row-variants','사진 없음·태그 넘침·메모 유무','명세 14-2')]},
        {title:'선택·입력 상태',items:[item('selected-one','자산 1개 선택·부분 체크','명세 14-2·15'),item('selected-all','현재 페이지 전체 선택','명세 14-2·15'),item('delete-preview-missing','[삭제] 클릭 시 한 건이 이미 삭제됨','Case 15-4'),item('search-focus','검색창 포커스·확장','명세 11')]}
      ]
    };
    window.PrototypeCases.register(provider);
  }


  if(window.DashboardCases){
    const C=window.DashboardCases, P=window.PrototypeCases;
    for(const [view,title,num] of [['product','품목별','03'],['employee','구성원별','04'],['worksite','근무지별','05']]){
      const apply=key=>{
        C.restore();memberQaHiddenCategories.clear();unavailableIds.clear();state.search='';state.filters=emptyFilters();state.statFilter=null;state.page=1;selected.clear();classificationScopes[view]=[];
        window.ASSET_MEMBER_NUMBER_ENABLED=true;window.ASSET_WORKSITE_CODE_ENABLED=true;
        if(view!=='product')targetModes[view]='summary';
        if(key==='empty'){assets.splice(0);if(view==='product')window.DATA.products.splice(0);}
        if(key==='search-empty')state.search='검색 일치 없음 999';
        if(key==='state'||key==='manage')C.access(key);
        if(key==='private')C.access('private');
        if(['view','partial','no-view'].includes(key))C.access('view');
        if(['partial','no-view'].includes(key))window.DATA.categories.forEach((c,i)=>c.view=key==='partial'&&i===0?'회사의 모든 구성원':'관리자만');
        if(key==='full')targetModes[view]='full';
        if(key==='no-code'){
          // 기존 화면의 설정 판정 함수를 이 페이지 메모리에서만 전환한다.
          window[view==='employee'?'ASSET_MEMBER_NUMBER_ENABLED':'ASSET_WORKSITE_CODE_ENABLED']=false;
        }
        if(key==='many' && assets[0])for(let i=0;i<65;i++){
          const a=C.clone(assets[i%Math.min(assets.length,10)]);a.id='DESIGN-LIST-'+i;a.assetNo='DESIGN-'+i;a.product='디자인 품목 '+String(i).padStart(3,'0');delete a.productId;
          if(view!=='product')a.assignments=[{employee:view==='employee'?'디자인 구성원 '+i:null,worksite:view==='worksite'?'디자인 근무지 '+i:null,since:'2026-09-01'}];assets.push(a);
        }
        render();
      };
      const cases=[['default','기본 데이터','7·8번',()=>apply('default')],['empty','배정·자산 관계 없음','7번',()=>apply('empty')],['search-empty','검색 결과 없음','5번',()=>apply('search-empty')],['many','다수 행·페이지네이션',view==='product'?'8번':'10번',()=>apply('many')],['view','조회만 가능','도입부',()=>apply('view')],['partial','일부 소분류만 조회 가능','도입부',()=>apply('partial')],['no-view','조회 가능한 소분류 없음','도입부',()=>apply('no-view')]];
      cases.push(['manage','자산 관리 권한','상단 작업 버튼 · Web02 1~3번',()=>apply('manage')],['state','조회·배정 및 상태 관리 가능','상단 작업 버튼 · Web02 2·3번',()=>apply('state')]);
      if (view !== 'product') cases.push(['target-unavailable', '첫 행의 배정 관계 종료', 'Web 공통05 · Case 1-2', () => {
        const key = view === 'employee' ? 'mkey' : 'wkey';
        let row = document.querySelector('tr[data-' + key + ']');
        if (!row) { apply('default'); row = document.querySelector('tr[data-' + key + ']'); }
        if (!row) return;
        const name = row.dataset[key];
        // Only end assignments within the row's active category scope.
        for (const {asset} of currentTargetItems(view, name)) {
          asset.assignments = asset.assignments.filter(r => r[view] !== name);
          if (!asset.assignments.length && asset.status === 'assigned') asset.status = 'stock';
        }
        memberQaPending = false;
        row.click();
      }]);
      if(view==='worksite')cases.push(['filter','근무지 필터','6·11번',()=>{apply('default');openWorksiteFilterModal();}]);
      if(view==='employee')cases.push(['filter','구성원 필터','6·11번',()=>{apply('default');openMemberFilterModal();}],['profile','구성원 프로필','9번',()=>{apply('default');document.querySelector('[data-profile]')?.click();}]);
      if(view!=='product')cases.push(['full','종합 보기','1번',()=>apply('full')],['summary','요약 보기','1번',()=>apply('default')],['no-code',view==='employee'?'사번 사용 OFF':'근무지 코드 사용 OFF','4·9번',()=>apply('no-code')]);
      P.fixture({id:'overview-'+view,title:'현황 > '+title,reference:'Web'+num,matches:()=>activeScreen==='list'&&state.view===view,reset:()=>apply('default'),cases:cases.map(x=>{if(view!=='product'&&x[0]==='search-empty')x[2]='7번';if(view!=='product'&&['default','empty'].includes(x[0]))x[2]='9번';return x;})});
    }
    const bulk=key=>{
      resetBulkRegister();
      if (key === 'excel-format' || key === 'excel-size') {
        renderBulkRegister();
        // 실제 대용량 파일 없이 파일 선택과 같은 검사를 거친다.
        selectBulkExcelFile([key === 'excel-format'
          ? {name:'자산목록.xls',size:1024}
          : {name:'자산목록.xlsx',size:BULK_EXCEL_MAX_BYTES + 1}]);
        return;
      }
      if(key==='file')bulkRegister.fileName='디자인_확인.xlsx';
      if(key==='excel-unmatched'){
        bulkRegister.fileName = '회사_자산목록.xlsx';
        bulkRegister.fileExample = {unmatchedRowCount:2};
        applyWorkbook();
        return;
      }
      if(key==='excel-before'||key==='excel-during'){
        bulkRegister.method = key==='excel-before' ? 'company' : 'template';
        const base = {category:'전자기기류/노트북', product:'MacBook Pro 14'};
        showExcelRows([{...base,note:'기존 표 수정값'}]);
        bulkRegister.fileApplied = false;
        bulkRegister.fileName = '교체할_자산.xlsx';
        bulkRegister.fileExample = {
          failure:key==='excel-before' ? 'before' : 'during',
          rows:[{...base,note:'새 파일 1'},{...base,note:'새 파일 2'}]
        };
      }
      if(key==='memo-company'||key==='memo-template')memoExample(key==='memo-template'?'template':'company');
      if(key.startsWith('ai')){
        designBulkHold=true;bulkRegister.method='ai';addBulkQaPhotos();
        if(key!=='ai-photos'){
          bulkRegister.groups.forEach((g,i)=>{const values=analyzedBulkValues(i);bulkRegister.results.set(g.id,{...values,status:'success'});});
          bulkRegister.hasAnalyzed=true;
          if(key==='ai-error'){const r=bulkRegister.results.values().next().value;if(r)r.product='';bulkRegister.errorsOnly=true;}
        }
      }
      renderBulkRegister();
    };
    P.fixture({id:'bulk-add',title:'일괄 작업 > 일괄 추가',reference:'Web14·15',matches:()=>activeScreen==='bulk-register',reset:()=>bulk('default'),summary:'표 교체 예시는 첫 [적용]에서 실패하고 같은 파일로 다시 [적용]하면 성공합니다. 메모 예시에서 메모 셀을 눌러 앞 500자만 반영됐는지 확인하세요. 실제 엑셀은 브라우저에서 읽으며 회사 양식은 열 제목으로 매칭합니다.',cases:[
      ['default',`파일 선택 전 · XLSX ${BULK_EXCEL_MAX_MB}MB 이하`,'Web14 · Case 5-1',()=>bulk('default')],
      ['excel-format','XLS 형식 차단','Web14 · Case 5-1',()=>bulk('excel-format')],
      ['excel-size',`XLSX ${BULK_EXCEL_MAX_MB}MB 초과 차단`,'Web14 · Case 5-1',()=>bulk('excel-size')],
      ['file','파일 선택 완료','Web14 · Case 5-1',()=>bulk('file')],
      ['excel-unmatched','회사 양식 · 인식한 열 0개 · 화면에서 바로 입력 선택 후 2행','Web14 · 5-1-2, 6-6 / Web15 · 11, 12-2-1',()=>bulk('excel-unmatched')],
      ['excel-before','회사 양식 · 표 교체 전 검증 실패','Web14 · 5번',()=>bulk('excel-before')],
      ['excel-during','Shopl 양식 · 표 교체 중 시스템 오류','Web14 · 5번 / Web15 · 11번',()=>bulk('excel-during')],
      ['memo-company','회사 양식 · 메모 501자 → 500자','Web14 · 5번 / Web15 · 15번',()=>bulk('memo-company')],
      ['memo-template','Shopl 양식 · 메모 501자 → 500자','Web14 · 5번 / Web15 · 15번',()=>bulk('memo-template')],
      ...(window.ASSET_PHOTO_AI_ENABLED ? [
        ['ai-photos','AI 사진 그룹·최초 분석 전','Web14 · 7번',()=>bulk('ai-photos')],
        ['ai-result','AI 분석 결과 테이블','Web15 · 11·12번',()=>bulk('ai-result')],
        ['ai-error','필수값 누락·오류 라인','Web15 · 12번',()=>bulk('ai-error')]
      ] : [])
    ]});
  }
  window.AssetsScreen = {
    render
  };
})();
