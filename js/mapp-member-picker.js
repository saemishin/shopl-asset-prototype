// 앱 공통03. 대상 ID와 조회 가능 여부는 대시보드 공통09와 같은 구성원 자료를 사용한다.
(() => {
  const directory = window.TargetPicker;
  const PAGE_SIZE = 20;
  const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const svg = paths => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  const filterIcon = svg('<path d="M3 5h5m4 0h9M3 12h11m4 0h3M3 19h3m4 0h11"/><circle cx="10" cy="5" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="19" r="2"/>');
  const resetIcon = svg('<path d="M20 6v5h-5M20 11a8 8 0 1 0-2 7"/>');
  const baseGroups = [
    ['worksite','근무지','<path d="M4 21h16M6 21V4h12v17M10 8h4M10 12h4M11 21v-5h2v5"/>'],
    ['team','그룹','<circle cx="9" cy="8" r="3"/><path d="M2 20a7 7 0 0 1 14 0M15 5a3 3 0 0 1 0 6M17 14q5 1 5 6"/>'],
    ['position','직무/직급','<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 12h18M12 11v3"/>'],
    ['grade','등급','<path d="m4 12 8-7 8 7M4 19l8-7 8 7"/>']
  ];
  function valid(record, exclude) {
    if (!record.employee) return true;
    const id = directory.idFor(record.employee, record.employeeId);
    return !!id && id !== directory.idFor(exclude?.employee, exclude?.employeeId) && directory.available(record.employee, id);
  }
  // 프로토타입에서 필터·배지를 확인할 수 있도록 공통 명단에 예시 속성만 보충한다.
  function profiles() {
    return directory.listMembers().map((m,i) => ({
      ...m,
      worksite: m.worksite || (['staff-01','staff-14','staff-15'].includes(m.userId) ? '본사' : ['본사','강남점','역삼점','판교점'][i%4]),
      position: m.position || (window.ASSET_MEMBER_JOB_TITLES?.[m.name] === null ? '직무/직급 없음' : window.ASSET_MEMBER_JOB_TITLES?.[m.name] || '매니저'),
      grade: m.grade || 'Lv.' + (i%4+1),
      role: ({'staff-03':'리더','staff-04':'관리자'})[m.userId]
    }));
  }
  function avatar(m) {
    const profile = window.DATA.historyProfiles?.[m.userId] || window.DATA.historyProfiles?.[m.name];
    const face = profile?.photo && profile.canViewPhoto !== false ? `<img src="${esc(profile.photo)}" alt="">` :
      svg('<circle cx="12" cy="8" r="4.3"/><path d="M3 22a9 8 0 0 1 18 0"/>');
    const admin = m.role === '관리자';
    const badge = m.role ? `<span role="img" aria-label="${m.role}" class="picker-role-icon ${admin?'admin':'leader'}">${svg(admin?'<path fill="currentColor" d="m3 6 5 5 4-7 4 7 5-5-2 12H5z"/>':'<path fill="currentColor" d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>')}<\/span>` : '';
    return `<span class="picker-avatar-wrap"><span class="picker-avatar">${face}</span>${badge}</span>`;
  }
  function open({overlay,onApply,exclude,showLink,toast}) {
    const previous = document.activeElement;
    const root = overlay('mapp-fullpage-back member-picker',105);
    root.setAttribute('role','dialog');
    root.setAttribute('aria-label','구성원');
    root.setAttribute('aria-modal','true');
    root.innerHTML = `<header><h2>구성원</h2><button type="button" data-mapp-filter-open aria-label="필터">${filterIcon}</button>
      <button type="button" data-picker-close aria-label="닫기">${svg('<path d="m4 4 16 16M20 4 4 20"/>')}</button></header>
      <div class="mp-chips"></div>
      <section class="mp-body">
        <form role="search">${svg('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>')}
          <input type="search" enterkeyhint="search" autocomplete="off" class="picker-search" aria-label="이름/사번/휴대폰 번호" placeholder="이름/사번/휴대폰 번호">
          <button type="button" data-member-clear aria-label="검색어 지우기" hidden>×</button>
        </form>
        <div data-list aria-live="polite"></div>
      </section>
      <section class="mp-empty" hidden>
        ${svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18m-16-2h.2m2 0h.2M7 12h10M7 15h6"/>')}
        <h3>등록된 구성원이 없습니다</h3>
        <p>PC로 대시보드에 접속하면 엑셀 파일을 이용해 여러 구성원을 한 번에 등록할 수 있습니다<br>(대시보드 &gt; 구성원 &gt; 구성원 관리 &gt; 일괄 추가)</p>
        <button type="button" data-member-link>대시보드 링크 보기</button>
      </section>`;
    const get = s=>root.querySelector(s), input=get('input'), clear=get('[data-member-clear]'),
      list=get('[data-list]'), filter=get('[data-mapp-filter-open]'), chips=get('.mp-chips');
    let scenario='', submitted='', groups=[], filters={}, results=[], rendered=0;
    const available = m => valid({employee:m.name,employeeId:m.userId},exclude);
    function candidates(all) {
      return all.filter(available).filter(m=>{
        if(scenario==='excluded') return false;
        if(scenario==='scope') return m.team==='개발팀';
        if(scenario==='accounts') return ['미가입','계정 탈퇴'].includes(m.account);
        if(scenario==='roles') return !!m.role;
        return true;
      });
    }
    function close() {
      root.remove();
      if(previous?.isConnected) previous.focus({preventScroll:true});
    }
    function renderChips() {
      const active = groups.filter(g=>filters[g.key].length);
      filter.classList.toggle('active',!!active.length);
      filter.setAttribute('aria-label',active.length?'필터 (적용됨)':'필터');
      chips.hidden=!active.length;
      chips.innerHTML = active.length ? `<button type="button" data-mapp-filter-clear aria-label="전체 필터 초기화">${resetIcon}</button>` + active.map(g=>{
        const values=filters[g.key];
        return `<span>${esc(values[0])}${values.length>1?' +'+(values.length-1):''}<button type="button" data-mapp-filter-remove="${g.key}" aria-label="${g.label} 필터 해제">×</button></span>`;
      }).join('') : '';
    }
    function nextPage() {
      const chunk=results.slice(rendered,rendered+PAGE_SIZE);
      rendered+=chunk.length;
      list.insertAdjacentHTML('beforeend',chunk.map(m=>`<button type="button" class="picker-member-row" data-pick="${esc(m.userId)}">${avatar(m)}
        <span class="picker-member-info"><b>${esc(m.name)}</b><span>${esc(m.team)}</span></span></button>`).join(''));
    }
    function refresh() {
      const all=scenario==='unregistered'?[]:profiles(), empty=!all.length;
      filter.hidden=get('.mp-body').hidden=empty;
      get('.mp-empty').hidden=!empty;
      clear.hidden=!input.value;
      renderChips();
      const q=submitted.trim().toLowerCase(), phone=q.replace(/[-\s]/g,'');
      results=candidates(all).filter(m=>groups.every(g=>!filters[g.key].length || filters[g.key].includes(m[g.key])))
        .filter(m=>!q || m.name.toLowerCase().includes(q) || m.empNo.toLowerCase().includes(q) || (phone && m.phone.replace(/[-\s]/g,'').includes(phone)))
        .sort((a,b)=>a.name.localeCompare(b.name,'ko'));
      list.scrollTop=0;
      rendered=0;
      list.innerHTML=results.length || empty?'':'<div class="mp-none"><svg viewBox="0 0 60 60" aria-hidden="true" fill="none" stroke="currentColor"><path d="M7 11h42v7H7zM7 25h30M7 25v7h24M7 39h22M7 39v7h24"/><circle cx="46" cy="39" r="10"/><path d="m42 35 8 8m0-8-8 8"/></svg>결과가 없습니다.</div>';
      nextPage();
    }
    function reset(kind) {
      scenario=kind;
      submitted=input.value=kind==='twins'?'김다은':kind==='search'?'홍길동':'';
      const rows=candidates(profiles());
      groups=baseGroups.filter(([key])=>key!=='grade' || (window.ASSET_MEMBER_GRADE_ENABLED!==false && window.DATA.useUserGrade!==false && kind!=='grade-off'))
        .map(([key,label,path])=>({key,label,icon:svg(path),options:[...new Set(rows.map(m=>m[key]))].sort((a,b)=>a.localeCompare(b,'ko')).map(value=>({value,label:value}))}));
      filters=Object.fromEntries(groups.map(g=>[g.key,[]]));
      if(kind==='filter') { filters.team=['개발팀','디자인팀']; filters.worksite=['본사']; }
      refresh();
    }
    get('[data-picker-close]').onclick=close;
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape' && !root.inert && !document.querySelector('.mapp-plan-dialog-back')){
        e.preventDefault(); close();
      }
    });
    get('[data-member-link]').onclick=showLink;
    filter.onclick=()=>window.MappAssetFilter.open({customGroups:groups,owner:root,filters,onApply:next=>{
      filters=Object.fromEntries(groups.map(g=>[g.key,next[g.key]])); refresh();
    }});
    chips.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-mapp-filter-clear')) groups.forEach(g=>filters[g.key]=[]);
      else filters[b.dataset.mappFilterRemove]=[];
      refresh();
    };
    input.oninput=()=>{clear.hidden=!input.value;};
    get('form').onsubmit=e=>{e.preventDefault(); submitted=input.value; input.blur(); refresh();};
    clear.onclick=()=>{submitted=input.value=''; refresh(); input.focus();};
    list.onscroll=()=>{if(rendered<results.length && list.scrollTop+list.clientHeight>=list.scrollHeight-2) nextPage();};
    list.onclick=e=>{
      const row=e.target.closest('[data-pick]');
      if(!row)return;
      const m=results.find(x=>x.userId===row.dataset.pick);
      if(!m || !available(m)){refresh(); toast('설정이 변경되었습니다. 잠시 후 다시 시도해주세요.'); return;}
      close(); onApply(m);
    };
    reset('');
    window.MobileCases?.memberPicker(root,reset);
    get('[data-picker-close]').focus({preventScroll:true});
  }
  window.MappMemberPicker = { open, valid };
})();
