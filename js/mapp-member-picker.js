// 앱 공통03. 대상 ID와 조회 가능 여부는 대시보드 공통09와 같은 구성원 자료를 사용한다.
(() => {
  const directory = window.TargetPicker;
  const {esc,svg}=window.MappTargetPicker;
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
  function open(options) {
    window.MappTargetPicker.open(options,{
      kind:'member', title:'구성원', placeholder:'이름/사번/휴대폰 번호',
      key:m=>m.userId, valid:m=>valid({employee:m.name,employeeId:m.userId},options.exclude),
      compare:(a,b)=>a.name.localeCompare(b.name,'ko'),
      matches(m,q) {
        const phone=q.replace(/[-\s]/g,'');
        return m.name.toLowerCase().includes(q) || m.empNo.toLowerCase().includes(q) ||
          (phone && m.phone.replace(/[-\s]/g,'').includes(phone));
      },
      fixture(kind) {
        const groups=baseGroups.filter(([key])=>key!=='grade' || (window.ASSET_MEMBER_GRADE_ENABLED!==false && window.DATA.useUserGrade!==false && kind!=='grade-off'));
        return {
          groups, rows:kind==='unregistered'?[]:profiles(),
          query:kind==='twins'?'김다은':kind==='search'?'홍길동':'',
          filters:kind==='filter'?{team:['개발팀','디자인팀'],worksite:['본사']}:null,
          include(m) {
            if(kind==='excluded') return false;
            if(kind==='scope') return m.team==='개발팀';
            if(kind==='accounts') return ['미가입','계정 탈퇴'].includes(m.account);
            if(kind==='roles') return !!m.role;
            return true;
          }
        };
      },
      rowHtml:m=>`<button type="button" class="picker-member-row" data-pick="${esc(m.userId)}">${avatar(m)}
        <span class="picker-member-info"><b>${esc(m.name)}</b><span>${esc(m.team)}</span></span></button>`,
      emptyHtml:`${svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18m-16-2h.2m2 0h.2M7 12h10M7 15h6"/>')}
        <h3>등록된 구성원이 없습니다</h3>
        <p>PC로 대시보드에 접속하면 엑셀 파일을 이용해 여러 구성원을 한 번에 등록할 수 있습니다<br>(대시보드 &gt; 구성원 &gt; 구성원 관리 &gt; 일괄 추가)</p>
        <button type="button" data-member-link>대시보드 링크 보기</button>`
    });
  }
  window.MappMemberPicker={open,valid};
})();
