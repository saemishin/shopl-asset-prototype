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

  function targetRowHtml() {
    if (!draft.leaderTargets.length) {
      return `<button type="button" class="perm-target-btn" data-target-open><span class="muted">선택</span><span class="chev">›</span></button>`;
    }
    const first = draft.leaderTargets[0];
    const chip = `${first}${draft.leaderTargets.length > 1 ? `<span class="chip-more">+${draft.leaderTargets.length - 1}</span>` : ""}`;
    return `
      <div class="perm-target-row">
        <button type="button" class="perm-target-chips" data-target-open>
          <span class="picker-avatar sm" style="background:${avatarColor(first)}">${first[0]}</span>
          <span class="perm-chip">${chip}</span>
        </button>
        <button type="button" class="perm-target-clear" data-target-clear aria-label="선택 해제">${CLOSE_ICON}</button>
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
      </div>
      <div class="settings-foot">
        <button class="btn primary" data-save${canSave() ? "" : " disabled"}>저장</button>
      </div>`;
  }

  let navigationGuardBound = false;
  function confirmNavigation(onLeave) {
    window.confirmAssetExit("navigate", () => {
      draft = { leaderMode: saved.leaderMode, leaderTargets: [...saved.leaderTargets] };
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
      if (!isDirty()) return;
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

    const saveBtn = body.querySelector("[data-save]");
    saveBtn.onclick = () => {
      if (saveBtn.disabled) return;
      saved = { leaderMode: draft.leaderMode, leaderTargets: [...draft.leaderTargets] };
      toast("저장되었습니다.");
      renderBody();
    };
  }

  if(window.PrototypeCases){
    const apply=key=>{draft={leaderMode:key,leaderTargets:key==='specific'?['이서연']:[]};renderBody();};
    window.PrototypeCases.fixture({id:'asset-settings',title:'설정 > 자산 관리',reference:'Web26',matches:()=>true,reset:()=>{draft={leaderMode:saved.leaderMode,leaderTargets:[...saved.leaderTargets]};renderBody();},cases:[
      ['none','관리자만','4·5번',()=>apply('none')],['all','모든 리더 포함','5-1번',()=>apply('all')],['specific','특정 리더 선택 완료','5-2번',()=>apply('specific')],['empty','특정 리더 선택 없음·저장 비활성','5-2·6번',()=>{draft={leaderMode:'specific',leaderTargets:[]};renderBody();}]
    ]});
  }
  window.SettingsScreen = { render };
})();
