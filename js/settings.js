/* 설정 — 자산관리 권한 설정(설정-1, 구조설계안 4.1). 다른 Shopl 설정 화면(할 일 설정하기 > 템플릿 생성 권한) 패턴 참조:
   관리자(고정 포함, 비활성) + 리더 체크 시 전체/특정 리더 라디오, 특정 리더는 대상 선택(관리자 제외, 리더만 노출) + 변경 있을 때만 저장 활성화 */
(function () {
  function toast(msg) {
    const t = document.createElement("div");
    t.textContent = msg;
    t.style.cssText = "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#1b1d1f;color:#fff;padding:10px 16px;border-radius:8px;font-size:12.5px;z-index:300";
    document.body.appendChild(t); setTimeout(() => t.remove(), 1800);
  }
  const CLOSE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
  const AVATAR_COLORS = ["#5b8def", "#8f6ef0", "#eb7f8b", "#3fb37f", "#e0a63c", "#4dabf7"];
  function avatarColor(name) {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 997;
    return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
  }
  // leaderMode: "none"(관리자만) | "all"(관리자 및 모든 리더) | "specific"(관리자 및 특정 리더)
  let saved = { leaderMode: "none", leaderTargets: [] };
  let draft = { leaderMode: "none", leaderTargets: [] };

  let recipients = [], savedRecipients = [];
  let failNext = null;
  const byId = id => PermissionMembers.directory.find(m => m.userId === id);
  const changed = (a,b) => a.length !== b.length || a.some(id => !b.includes(id));
  const currentMember = m => m && m.account !== '계정 탈퇴' && TargetPicker.available(m.name,m.userId);
  const inLeaderScope = (m,permission) => permission.leaderMode === 'all' ||
    (permission.leaderMode === 'specific' && permission.leaderTargets.includes(m.name));
  const canReceive = (m,permission) => currentMember(m) &&
    (m.role === 'admin' || (m.role === 'leader' && inLeaderScope(m,permission)));
  const candidates = permission => PermissionMembers.directory.filter(m=>canReceive(m,permission));
  // Web26 Case 8-3. 직원으로 변경된 기존 수신자는 지정만 유지한다. 새 후보·발송 대상에서는 제외한다.
  function validRecipients(ids,permission) {
    return ids.filter(id=>{
      const m=byId(id);
      return canReceive(m,permission) || (currentMember(m) && m.role==='staff' &&
        savedRecipients.includes(id) && inLeaderScope(m,permission));
    });
  }
  function fail(kind) {
    if(failNext!==kind)return false;
    failNext=null;
    toast('에러가 발생하였습니다. 잠시 후 다시 시도해보세요.');
    return true;
  }
  function isDirty() {
    if (draft.leaderMode !== saved.leaderMode) return true;
    if (draft.leaderMode !== "specific") return false;
    const a = [...draft.leaderTargets].sort(), b = [...saved.leaderTargets].sort();
    return a.length !== b.length || a.some((v, i) => v !== b[i]);
  }

  // 특정 리더를 선택했는데 대상이 0명이면 저장 불가
  function canSave() {
    if (draft.leaderMode === "specific" && draft.leaderTargets.length === 0) return false;
    return isDirty();
  }

  function targetRowHtml(names = draft.leaderTargets, field = "target") {
    if (!names.length) {
      return `<button type="button" class="perm-target-btn" data-${field}-open><span class="muted">선택</span><span class="chev">›</span></button>`;
    }
    const first = names[0];
    const chip = `${first}${names.length > 1 ? `<span class="chip-more">+${(names.length - 1).toLocaleString()}</span>` : ""}`;
    return `
      <div class="perm-target-row">
        <button type="button" class="perm-target-chips" data-${field}-open>
          <span class="picker-avatar sm" style="background:${avatarColor(first)}">${first[0]}</span>
          <span class="perm-chip">${chip}</span>
        </button>
        <button type="button" class="perm-target-clear" data-${field}-clear aria-label="선택 해제">${CLOSE_ICON}</button>
      </div>`;
  }

  function bodyHtml() {
    const leaderOn = draft.leaderMode !== "none";
    return `
      <div class="settings-card">
        <h4>자산 관리 권한</h4>
        <ul class="settings-hint-list">
          <li>자산을 분류하는 대분류·소분류 구조를 관리할 수 있습니다. 분류는 [분류] 화면에서 설정할 수 있습니다. <a href="category.html" target="_blank" rel="noopener">바로가기</a></li>
          <li>자산을 등록, 수정, 폐기, 삭제할 수 있습니다.</li>
          <li>모든 자산을 조회하고 배정·상태를 변경할 수 있습니다.</li>
          <li>자산 관리 권한이 없는 구성원은 소분류별로 설정되는 조회·정보 수정·배정 및 상태 관리 권한에 따라 자산을 관리할 수 있게 됩니다.</li>
        </ul>
        <label class="opt is-disabled"><input type="checkbox" checked disabled><span>관리자</span></label>
        <label class="opt"><input type="checkbox" data-toggle-leader${leaderOn ? " checked" : ""}><span>리더</span></label>
        ${leaderOn ? `
          <label class="opt child"><input type="radio" name="leader-mode" value="all"${draft.leaderMode === "all" ? " checked" : ""}><span>전체 리더</span></label>
          <label class="opt child"><input type="radio" name="leader-mode" value="specific"${draft.leaderMode === "specific" ? " checked" : ""}><span>특정 리더</span></label>
          ${draft.leaderMode === "specific" ? `<div class="perm-target-wrap" style="margin-left:44px">${targetRowHtml()}</div>` : ""}
        ` : ""}
        <div class="settings-foot">
          <button class="btn primary" data-save${canSave() ? "" : " disabled"}>저장</button>
        </div>
      </div>
      <section class="settings-card" style="margin-top:16px" aria-labelledby="recipient-heading">
        <h4 id="recipient-heading">알림 수신자</h4>
        <p class="hint" style="font-size:13px;line-height:1.6">구성원이 퇴사하거나 근무지가 비활성화된 후에도 배정된 자산이 남아있으면 알림이 발송됩니다. 관리자와 자산 관리 권한이 있는 리더 중에서 수신자를 선택할 수 있습니다.</p>
        ${targetRowHtml(recipients.map(id=>byId(id).name), "recipient")}
        <div class="settings-foot"><button class="btn primary" data-save-recipients${changed(recipients,savedRecipients) ? "" : " disabled"}>저장</button></div>
      </section>`;
  }

  let navigationGuardBound = false;
  function confirmNavigation(onLeave) {
    window.confirmAssetExit("navigate", () => {
      draft = { leaderMode: saved.leaderMode, leaderTargets: [...saved.leaderTargets] };
      recipients = [...savedRecipients];
      onLeave();
    });
  }
  function bindNavigationGuard() {
    if (navigationGuardBound) return;
    navigationGuardBound = true;
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (link.hasAttribute('download') || (link.target && link.target.toLowerCase() !== '_self')) return;
      const destination = new URL(link.href, window.location.href);
      if (!['http:', 'https:'].includes(destination.protocol)) return;
      if (destination.origin === window.location.origin && destination.pathname === window.location.pathname && destination.search === window.location.search) return;
      if (!isDirty() && !changed(recipients,savedRecipients)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      confirmNavigation(() => window.location.assign(destination.href));
    }, true);
  }

  function render() {
    bindNavigationGuard();
    const c = document.getElementById("content");
    c.innerHTML = `
      <div class="tabs">
        <a href="assets.html">현황</a>
        <a href="category.html">분류</a>
        <a class="active">설정</a>
      </div>
      <div class="settings-head">
        <h3>자산 관리</h3>
        <button class="btn sm" data-guide>사용 가이드 보기</button>
      </div>
      <div id="settings-body"></div>`;
    c.querySelector("[data-guide]").onclick = () => toast("사용 가이드 페이지 — 이후 URL 정의 예정");
    renderBody();
  }

  function renderBody() {
    const body = document.getElementById("settings-body");
    body.innerHTML = bodyHtml();

    body.querySelector("[data-toggle-leader]").onchange = e => {
      draft.leaderMode = e.target.checked ? "all" : "none";
      draft.leaderTargets = [];
      renderBody();
    };
    body.querySelectorAll('input[name="leader-mode"]').forEach(r => r.onchange = () => {
      draft.leaderMode = r.value;
      if (r.value === "all") draft.leaderTargets = [];
      renderBody();
    });
    const openBtn = body.querySelector("[data-target-open]");
    if (openBtn) openBtn.onclick = () => PermissionMembers.open({
      leadersOnly: true, initial: draft.leaderTargets,
      onApply: names => { draft.leaderTargets = names; renderBody(); }
    });
    const clearBtn = body.querySelector("[data-target-clear]");
    if (clearBtn) clearBtn.onclick = () => { draft.leaderTargets = []; renderBody(); };

    body.querySelector('[data-recipient-open]').onclick = () => openRecipients(candidates(saved));
    const clear = body.querySelector('[data-recipient-clear]');
    if(clear) clear.onclick = () => { recipients=[]; renderBody(); };
    body.querySelector('[data-save-recipients]').onclick = () => {
      if(!changed(recipients,savedRecipients) || fail('recipients'))return;
      recipients = validRecipients(recipients,saved);
      savedRecipients = [...recipients];
      toast("저장되었습니다.");
      renderBody();
    };
    const saveBtn = body.querySelector("[data-save]");
    saveBtn.onclick = () => {
      if (saveBtn.disabled || fail("permission")) return;
      savedRecipients = validRecipients(savedRecipients,draft);
      recipients = validRecipients(recipients,draft);
      saved = { leaderMode: draft.leaderMode, leaderTargets: [...draft.leaderTargets] };
      toast("저장되었습니다.");
      renderBody();
    };
  }

  function openRecipients(people) {
    const selected = new Set(recipients);
    const root = document.createElement('div');
    root.className='modal-back';
    root.innerHTML=`<div class="modal picker-modal" role="dialog" aria-modal="true" aria-label="알림 수신자" style="width:680px">
      <h3>알림 수신자</h3>
      <div class="picker-split">
        <div class="picker-split-left">
          <input type="search" class="picker-search" placeholder="이름 검색" aria-label="이름 검색">
          <div class="picker-toolbar"><label class="picker-check"><input type="checkbox" data-select-all>전체 선택</label>
          <span class="right">전체 <b data-total></b></span></div>
          <div class="picker-memberlist" data-list></div>
        </div>
        <div class="picker-split-right">
          <div class="picker-selected-head"><span>선택됨 <b data-count></b></span></div>
          <div class="picker-selected-list" data-selected-list></div>
        </div>
      </div>
      <div class="foot"><button class="btn" data-close>취소</button><button class="btn primary" data-ok>적용</button></div>
    </div>`;
    document.body.append(root);
    const el = q => root.querySelector(q);
    const query=el('input[type=search]'), all=el('[data-select-all]'), ok=el('[data-ok]');
    const matches=()=>people.filter(m=>m.name.includes(query.value.trim()));
    function refresh(){
      const rows=matches();
      const chosen=rows.filter(m=>selected.has(m.userId));
      all.disabled=!rows.length;
      all.checked=!!rows.length && chosen.length===rows.length;
      all.indeterminate=!!chosen.length && !all.checked;
      el('[data-total]').textContent=rows.length.toLocaleString();
      el('[data-count]').textContent=selected.size.toLocaleString();
      ok.disabled=!changed([...selected],recipients);
      el('[data-list]').innerHTML=rows.map(m=>`<label class="picker-member-row">
        <input type="checkbox" data-member="${m.userId}" ${selected.has(m.userId)?'checked':''}>
        ${window.pickerAvatarHtml(m.name,avatarColor(m.name),m.role==='admin'?'관리자':'리더')}
        <span class="picker-member-info"><b>${m.name}</b><span>${m.team} · ${m.role==='admin'?'관리자':'리더'}</span></span>
      </label>`).join('')||'<p class="muted" style="padding:16px">검색 결과가 없습니다.</p>';
      el('[data-selected-list]').innerHTML=[...selected].map(id=>`<div class="picker-selected-row">
        <span class="picker-avatar sm" style="background:${avatarColor(byId(id).name)}">${byId(id).name[0]}</span>
        <span>${byId(id).name}</span><button class="picker-selected-remove" data-remove="${id}" aria-label="${byId(id).name} 제거">${CLOSE_ICON}</button>
      </div>`).join('')||'<p class="muted" style="padding:16px">선택된 인원이 없습니다.</p>';
    }
    function select(id,on){ if(on)selected.add(id);else selected.delete(id); }
    query.oninput=refresh;
    all.onchange=()=>{matches().forEach(m=>select(m.userId,all.checked));refresh();};
    el('[data-list]').onchange=e=>{if(e.target.dataset.member){select(e.target.dataset.member,e.target.checked);refresh();}};
    el('[data-selected-list]').onclick=e=>{const button=e.target.closest('[data-remove]');if(button){selected.delete(button.dataset.remove);refresh();}};
    el('[data-close]').onclick=()=>{root.remove();document.querySelector('[data-recipient-open]').focus();};
    ok.onclick=()=>{recipients=[...selected];root.remove();renderBody();document.querySelector('[data-recipient-open]').focus();};
    const search=value=>{query.value=value;refresh();};
    const reset=()=>{selected.clear();recipients.forEach(id=>selected.add(id));search('');};
    window.DashboardCases?.attach(root,{title:'알림 수신자',reference:'Web26 · 8-1번',handlesSearch:true,handlesSelection:true,reset,cases:[
      ['recipient-search','후보 이름 검색','8-1번',()=>search(people[0]?.name || '')],
      ['recipient-none','검색 결과 없음','8-1번',()=>search('없는 구성원')],
      ['recipient-clear','모두 해제','8-1번',()=>{selected.clear();search('');}],
      ['recipient-all','후보 전체 선택','8-1번',()=>{people.forEach(m=>selected.add(m.userId));search('');}],
      ['recipient-same','기존 선택 유지 · 적용 비활성','8-1번',reset]
    ]});
    refresh();query.focus();
  }

  if(window.PrototypeCases){
    const restore=()=>{draft=structuredClone(saved);recipients=[...savedRecipients];failNext=null;renderBody();};
    // 두 패널 항목 사이에는 저장한 변경을 유지하고 다른 사례로 전환하면 가상 지위 변경을 되돌린다.
    const roleMember=byId('staff-02');
    let beforeRoleCase=null;
    function leaveRoleCase(){
      if(!beforeRoleCase)return;
      roleMember.role=beforeRoleCase.role;
      saved=beforeRoleCase.permission;
      savedRecipients=beforeRoleCase.ids;
      recipients=[...savedRecipients];
      beforeRoleCase=null;
    }
    function roleCase(role){
      if(!beforeRoleCase){
        beforeRoleCase={role:roleMember.role,permission:structuredClone(saved),ids:[...savedRecipients]};
        saved={leaderMode:'all',leaderTargets:[]};
        savedRecipients=['staff-01',roleMember.userId];
      }
      roleMember.role=role;
      restore();
    }
    function roleSummary(){
      if(!beforeRoleCase)return '';
      const designation=savedRecipients.includes(roleMember.userId);
      const state=!designation?'수신자 지정 해제':canReceive(roleMember,saved)?'다음 정기 발송 대상':'지정 유지 · 발송 중단';
      return roleMember.name+' ('+(roleMember.role==='leader'?'리더':'직원')+') · '+state;
    }
    const apply=key=>{leaveRoleCase();draft={leaderMode:key,leaderTargets:key==='specific'?['이서연']:[]};failNext=null;renderBody();};
    const sample=key=>{
      leaveRoleCase();
      const leader=['selected','revoke','clear'].includes(key);
      saved={leaderMode:leader?'specific':'none',leaderTargets:leader?['이서연']:[]};
      savedRecipients=leader?['staff-01','staff-02']:[];
      restore();
      if(key==='revoke')draft={leaderMode:'none',leaderTargets:[]};
      if(key==='clear')recipients=[];
      if(['both','permission-error','mail-error'].includes(key)){
        draft.leaderMode='all';recipients=['staff-01'];
        if(key!=='both')failNext=key==='permission-error'?'permission':'recipients';
      }
      renderBody();
    };
    window.PrototypeCases.fixture({id:'asset-settings',title:'설정 > 자산 관리',reference:'Web26',matches:()=>true,summary:roleSummary,reset:()=>{leaveRoleCase();restore();},cases:[
      ['recipients-empty','수신자 없음 · 관리자만 후보','Case 8-1',()=>sample('empty')],
      ['recipients-selected','관리자·권한 리더 수신','Case 8-2',()=>sample('selected')],
      ['recipients-paused','이서연 직원 전환 · 수신자 지정 유지','Case 8-3',()=>roleCase('staff')],
      ['recipients-resumed','이서연 리더 복귀 · 수신 자격 재확인','Case 8-3',()=>roleCase('leader')],
      ['recipients-both','두 영역 변경 · 개별 저장','6·9번',()=>sample('both')],
      ['recipients-revoke','권한 회수 · 저장 시 수신자 제외','Case 6-3',()=>sample('revoke')],
      ['recipients-clear','전체 해제 · 저장 가능','Case 9-1',()=>sample('clear')],
      ['permission-error','권한 저장 실패 · 저장 클릭','Case 6-2',()=>sample('permission-error')],
      ['mail-error','수신자 저장 실패 · 저장 클릭','Case 9-2',()=>sample('mail-error')],
      ['none','관리자만','4·5번',()=>apply('none')],['all','모든 리더 포함','5-1번',()=>apply('all')],['specific','특정 리더 선택 완료','5-2번',()=>apply('specific')],['empty','특정 리더 선택 없음·저장 비활성','5-2·6번',()=>{leaveRoleCase();draft={leaderMode:'specific',leaderTargets:[]};renderBody();}]
    ]});
  }
  window.SettingsScreen = { render };
})();
