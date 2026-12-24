(function () {
  const {
      assets
    } = window.DATA,
    STATUS_LABEL = {
      stock: ["배정 가능", "stock"],
      assigned: ["배정 중", "assigned"],
      repair: ["수리/점검 중", "repair"],
      lost: ["분실", "lost"],
      disposed: ["폐기", "disposed"]
    },
    MEMBER_INFO = {
      김민수: {
        team: "개발팀",
        empNo: "2021001",
        phone: "010-2001-1234",
        grade: "Lv.3",
        jobTitle: "매니저"
      },
      이서연: {
        team: "디자인팀",
        empNo: "2021015",
        phone: "010-3412-5678",
        grade: "Lv.2",
        jobTitle: "주임"
      },
      박지훈: {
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
  function toast(msg) {
    const t = document.createElement("div");
    t.textContent = msg, t.style.cssText = "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#1b1d1f;color:#fff;padding:10px 16px;border-radius:8px;font-size:12.5px;z-index:300", document.body.appendChild(t), setTimeout(() => t.remove(), 1800);
  }
  const WORK_GROUPS = ["개발팀", "디자인팀", "영업팀", "운영팀", "CS팀"],
    CATEGORY_ORDER = new Map(window.DATA.categories.map((c, i) => [c.sub, i]));
  function subOrder(sub) {
    return CATEGORY_ORDER.has(sub) ? CATEGORY_ORDER.get(sub) : 999;
  }
  // 이름만 있는 이전 링크는 해당 이름이 유일할 때만 ID로 연결한다.
  const params = new URLSearchParams(location.search);
  const me = params.get('me') || '김민수';
  let preview = null;
  const activeMember = () => preview?.name || params.get('name') || '김민수';
  function showAssets(name) {
    const plan = preview?.plan || params.get('plan') || localStorage.getItem('shopl_proto_companyPlan') || 'Enterprise';
    const enabled = preview?.enabled ?? (localStorage.getItem('shopl_proto_assetMgmtUse') !== '0');
    return enabled && ['Pro','Enterprise','Trial'].includes(plan) &&
      (isSelf(name) || window.DATA.categories.some(cat => window.AssetAccess.scope(cat,'view',me)));
  }
  function isSelf(name) {
    const mine = window.TargetPicker.idFor(me,params.get('meId'));
    return mine ? memberId(name) === mine : name === me && !params.has('employeeId');
  }
  function memberId(name) {
    const picker = window.TargetPicker;
    const id = picker.idFor(name, preview ? undefined : params.get('employeeId'));
    return picker.getMember(id)?.name === name ? id : null;
  }
  function collectItems(name) {
    const id = memberId(name);
    const items = [];
    return assets.forEach(a => {
      if(a.deleted_at || (!window.AssetAccess.canView(a) && !isSelf(name)))return;
      (a.assignments || []).forEach(x => {
        (x.employeeId ? x.employeeId === id : x.employee === name) && items.push({
          sub: a.sub,
          qty: 1,
          since: x.since,
          asset: a
        });
      });
    }), items;
  }
  function rowHtml(x, sub) {
    const a = x.asset;
    return `<a class="mdetail-asset-row" data-sub="${sub}" href="asset-detail.html?id=${a.id}" target="_blank" rel="noopener">
        <div><div>${a.product}</div><div class="acard-sub">${a.assetNo || "—"}</div></div>
        <span class="badge ${STATUS_LABEL[a.status][1]}">${STATUS_LABEL[a.status][0]}</span>
      </a>`;
  }
  function assetSectionHtml(items) {
  window.__targetAssetItems=items;
  return '<section class="target-assets" aria-label="배정 자산"><div data-target-tools></div><div data-target-table></div><div data-target-pager></div></section>';
}
  function wireAssetSearch(c) {
  const host=c.querySelector('.target-assets');if(!host)return;
  const name=activeMember();
  window.TargetAssets.wire(host,()=>collectItems(name),id=>'asset-detail.html?id='+id,{
    memberLayout:true, download:true,
    downloadUrl:"https://docs.google.com/spreadsheets/d/1kCRiwcq3_HNrDBseW9imWi4qJKwMzD23uGLzy_4Bm1s/edit",
    canAssign:()=>window.TargetPicker.available(name,memberId(name)) && window.DATA.categories.some(cat=>window.AssetAccess.canState({...cat,status:'stock'})),
    onAssign:refresh=>window.AssetAssignment.open({fixedTarget:{type:'employee',value:name,employeeId:memberId(name),color:avatarColor(name)},onSaved:refresh,onChanged:refresh,toast}),
    rowActions:a=>[...(window.AssetAccess.canState(a)&&a.assignments?.length?[{key:'move',label:'이동'},{key:'return',label:'반납'}]:[]),...(window.hasPrototypeAssetManagePermission()?[...(a.status!=='disposed'?[{key:'dispose',label:'폐기',danger:true}]:[]),{key:'delete',label:'삭제',danger:true}]:[])],
    onAction:(kind,a,refresh)=>window.AssetRowActions.open(kind,a,refresh)
  });
}

  function render() {
    const name = activeMember(), visible = showAssets(name),
      info = MEMBER_INFO[name] || {}, items = visible ? collectItems(name) : [], c = document.getElementById("content"),
      selectedTab = visible ? "자산" : "기본 정보",
      infoTabs = ["기본 정보", "추가 정보", "그룹 및 권한", "근무 정보", "개인 정보", "급여 정보", "자산", "기기 및 앱 정보"].filter(label => visible || label !== "자산");
    if (!visible) window.__targetAssetItems = [];
    c.classList.add("directory-detail");
    c.innerHTML = `
      <div class="detail-topbar"><a href="assets.html" class="backbtn" aria-label="뒤로">←</a></div>
      <div class="mdetail-head">
        <span class="mdetail-avatar" style="background:${avatarColor(name)}">${name[0]}</span>
        <div><h1>${name}</h1><div class="mdetail-sub">${info.jobTitle ? `${info.team} · ${info.jobTitle}` : '<span class="muted">없음</span>'}</div></div>
      </div>
      <nav class="mdetail-tabs" aria-label="구성원 상세 메뉴">
        <span class="mdetail-tab active" aria-current="page">정보</span>
        <span class="mdetail-tab">출퇴근</span>
        <span class="mdetail-tab">업무 <span class="bchev">▾</span></span>
      </nav>
      <section class="mdetail-panel">
        <nav class="mdetail-info-tabs" aria-label="구성원 정보 항목">${infoTabs.map(label => `<span class="mdetail-info-tab${label === selectedTab ? ' active' : ''}"${label === selectedTab ? ' aria-current="page"' : ''}>${label}</span>`).join('')}</nav>
        <div class="mdetail-body">${visible ? assetSectionHtml(items) : '<h3>기본 정보</h3><p>' + name + ' · ' + (info.team || '') + '</p>'}</div>
      </section>`;
    wireAssetSearch(c);
  }

  if(window.DashboardCases){
    const C=window.DashboardCases,D=window.DATA;
    const apply=key=>{
      C.restore();
      preview=null;
      if(key.startsWith('profile-')){
        const example=key.slice(8), other=example.startsWith('other');
        preview={name:other?(me==='이서연'?'김민수':'이서연'):me,enabled:example!=='off',plan:example==='plan'?'Standard':'Pro'};
        C.access('view');
        if(example!=='other-view') D.categories.forEach(cat=>cat.view='관리자만');
      }
      const name=activeMember();
      if(key==='view')C.access('view');
      if(key==='state')C.access('state');
      if(key==='empty'||key==='profile-empty')assets.forEach(a=>a.assignments=(a.assignments||[]).filter(r=>r.employeeId?r.employeeId!==memberId(name):r.employee!==name));
      if(key==='inactive')D.targetStatuses.employee[name]='retired';
      if(key==='many'&&assets[0])for(let i=0;i<45;i++){const a=C.clone(assets[0]);a.id='DESIGN-TARGET-'+i;a.assetNo='DESIGN-'+i;a.assignments=[{employee:name,since:'2026-09-01'}];a.status='assigned';assets.push(a);}
      render();
    };
    window.PrototypeCases.fixture({id:'target-detail',title:'구성원 상세 > 자산',reference:'Web27',matches:()=>true,reset:()=>apply('default'),cases:[
      ['profile-empty','본인 · 조회 권한 없음 · 배정 0건','Case 2-1 · 7-1',()=>apply('profile-empty')],
      ['profile-self','본인 · 조회 권한 없음 · 배정 있음','Case 2-1 · 7-3',()=>apply('profile-self')],
      ['profile-other-view','다른 구성원 · 조회 가능','Case 2-2',()=>apply('profile-other-view')],
      ['profile-other-none','다른 구성원 · 조회 권한 없음','Case 2-3',()=>apply('profile-other-none')],
      ['profile-off','본인 · 자산 기능 OFF','Case 2-4',()=>apply('profile-off')],
      ['profile-plan','본인 · 요금제 미충족','Case 2-4',()=>apply('profile-plan')],
      ['default','기본 배정 목록','7번',()=>apply('default')],['empty','배정된 자산 없음','7번',()=>apply('empty')],['many','다수 자산·페이지네이션','12번',()=>apply('many')],['view','조회만 가능·행 관리 숨김','5·9번',()=>apply('view')],['state','배정 및 상태 관리 가능·이동·반납','9번',()=>apply('state')],['inactive','비활성 대상·신규 배정 숨김','5번',()=>apply('inactive')]
    ]});
  }
  window.MemberDetailScreen = {
    render
  };
})();
