// 공통16과 Web21 Case 10-1. 기본 인적 사항은 공통09에서 가져오고 권한 검수용 역할과 근무지를 부여한다.
(() => {
  const sites = ['본사', '판교점', '강남점', '역삼점'];
  const admins = new Set(['staff-01', 'staff-04']);
  const staff = new Set(['staff-08', 'staff-09', 'staff-12', 'staff-14', 'staff-15']);
  const directory = window.TargetPicker.listMembers().map((m, i) => ({
    ...m,
    role: admins.has(m.userId) ? 'admin' : staff.has(m.userId) ? 'staff' : 'leader',
    site: sites[i % sites.length],
    position: window.ASSET_MEMBER_JOB_TITLES[m.name] || ['매니저','팀장','주임'][i % 3]
  })).sort((a,b) => a.name.localeCompare(b.name,'ko'));
  const pageSize = 20;
  const normalize = value => value.trim().toLowerCase().replace(/\s+/g, '');
  const phone = value => normalize(value).replace(/-/g, '');
  const matches = (m, value) => {
    const q = normalize(value);
    return normalize(m.name).includes(q) || normalize(m.empNo).includes(q) ||
      (/^[\d-]+$/.test(q) && !!phone(q) && phone(m.phone).includes(phone(q)));
  };
  const same = (a,b) => a.size === b.size && [...a].every(id => b.has(id));
  const search = (label,attr) => `<input class="picker-search" type="search" autocomplete="off" aria-label="${label}" placeholder="이름/사번/휴대폰 번호" ${attr}>`;
  function dialog(title, cls, body) {
    const trigger = document.activeElement;
    const root = document.createElement('div');
    root.className = 'modal-back pm-back';
    root.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${title}" class="modal ${cls}">
      <h3>${title}</h3>${body}<div class="foot"><button class="btn" data-close>취소</button>
      <button class="btn primary" data-ok disabled>적용</button></div></div>`;
    document.body.append(root);
    const get = selector => root.querySelector(selector);
    const close = () => { root.remove(); trigger?.focus({preventScroll:true}); };
    get('[data-close]').onclick = close;
    return {root,get,close,ok:get('[data-ok]')};
  }

  function filterDialog(kind, members, filters, onApply) {
    const keys = kind === 'work' ? ['site'] : ['team','position'];
    const title = kind === 'work' ? '근무지 필터' : '구성원 필터';
    const tabs = {team:'그룹',position:'직무/직급',site:'근무지'};
    const {root,get,close,ok} = dialog(title,'pm-filter',`<div class="body">
      ${keys.map(key => `<fieldset><legend>${tabs[key]}</legend>
        ${[...new Set(members.map(m=>m[key]))].sort().map(value =>
          `<label><input type="checkbox" data-axis="${key}" value="${value}" ${filters[key].has(value)?'checked':''}>${value}</label>`).join('')}
      </fieldset>`).join('')}</div>`);
    const clear = document.createElement('button');
    clear.className = 'btn pm-reset';
    clear.textContent = '초기화';
    get('.foot').prepend(clear);
    const boxes = [...root.querySelectorAll('[data-axis]')];
    const values = key => new Set(boxes.filter(b=>b.dataset.axis===key && b.checked).map(b=>b.value));
    const sync = () => { ok.disabled = keys.every(k => same(values(k),filters[k])); };
    root.onchange = sync;
    clear.onclick = () => { boxes.forEach(b=>b.checked=false); sync(); };
    ok.onclick = () => { keys.forEach(k=>filters[k]=values(k)); close(); onApply(); };
    window.DashboardCases?.attach(root,{title, reference:'Web 공통16 · 1번', handlesSelection:true, cases:[
      ['filter-one','첫 조건 선택','Web 공통16 · 1번',()=>{clear.click(); boxes[0]?.click();}],
      ['filter-clear','조건 초기화','Web 공통16 · 1번',()=>clear.click()]
    ]});
  }

  function directAdd(allowed, onAdd) {
    const title = '직접 추가';
    const fields = {empNo:'사번',phone:'휴대폰 번호',name:'이름'};
    const {root,get,ok,close} = dialog(title,'pm-direct',`
      <div class="body">
        <p class="pm-guide">선택한 기준으로 한 줄에 한 명씩 입력해 주세요.</p>
        <div class="pm-identifiers">${Object.entries(fields).map(([key,label]) =>
          `<label><input type="radio" name="identity" value="${key}" ${key==='empNo'?'checked':''}>${label}</label>`).join('')}</div>
        <div class="pm-input-title"><span>전체 <b data-lines>0</b></span><button class="btn sm" data-clear>초기화</button></div>
        <textarea rows="8" aria-label="직접 추가 입력"></textarea>
      </div>`);
    const input = get('textarea');
    const field = () => get('[name=identity]:checked').value;
    function update() {
      input.placeholder = fields[field()] + ' 입력';
      get('[data-lines]').textContent = input.value.trim() ? input.value.split('\n').length : 0;
      ok.disabled = !input.value.trim();
    }
    input.oninput = update;
    root.onchange = update;
    get('[data-clear]').onclick = () => { input.value = ''; update(); input.focus(); };
    update();
    input.focus();
    function alertBox(heading, message, confirm) {
      const box = dialog(heading,'pm-alert','<div class="body" role="alert"></div>');
      box.get('.body').textContent = message;
      if (!confirm) box.get('[data-close]').remove();
      box.ok.textContent = '확인';
      box.ok.disabled = false;
      box.ok.onclick = () => { box.close(); if (confirm) confirm(); else input.focus(); };
      box.ok.focus();
      window.DashboardCases?.attach(box.root,{title:heading,reference:'Web 공통16 · 4번'});
    }
    ok.onclick = () => {
      const key = field();
      const clean = key === 'phone' ? phone : normalize;
      const entries = input.value.split('\n').map(s=>s.trim()).filter(Boolean);
      const unique = new Map(entries.map(value=>[clean(value),value]));
      const validate = () => {
        const invalid = [], users = [];
        // 현재 검색어와 무관하게 사용처의 역할·후보 범위로 일괄 검증한다.
        for (const [value,original] of unique) {
          const found = directory.filter(m=>clean(m[key])===value);
          if (found.length !== 1 || !allowed(found[0])) invalid.push(original);
          else users.push(found[0]);
        }
        if (invalid.length) {
          alertBox('업로드할 수 없는 데이터가 있습니다.', '일치하는 구성원이 없거나 선택할 수 없는 대상입니다.\n'+invalid.join('\n'));
          return;
        }
        close();
        onAdd(users);
      };
      if (unique.size !== entries.length) {
        alertBox('중복된 데이터가 있습니다.', `중복을 제외한 ${unique.size}건을 추가할까요?`, validate);
      } else validate();
    };
    const example = values => {
      get('[value=empNo]').click();
      input.value = values.join('\n');
      input.dispatchEvent(new Event('input',{bubbles:true}));
    };
    const valid = directory.filter(allowed).slice(0,2).map(m=>m.empNo);
    const invalid = directory.find(m=>!allowed(m));
    window.DashboardCases?.attach(root,{title,reference:'Web 공통16',handlesSelection:true,cases:[
      ['direct-valid','추가 가능한 사번','Case 4-1',()=>example(valid)],
      ['direct-duplicate','중복 입력','4번',()=>example([...valid,...valid])],
      ['direct-error','허용 범위 밖 인원 포함','Case 4-2',()=>example([...valid,invalid.empNo])]
    ]});
  }

  function open({initial, onApply, leadersOnly = false, restrict = null}) {
    const limited = restrict !== null;
    const title = leadersOnly ? '리더 선택' : '구성원 선택';
    const allowed = m => (m.role === 'leader' || (!leadersOnly && m.role === 'admin')) &&
      m.account !== '계정 탈퇴' && window.TargetPicker.available(m.name, m.userId) &&
      (!limited || restrict.has(m.name));
    const candidates = directory.filter(allowed);
    // 기존 소분류/설정 데이터는 고유 이름을 저장한다. 모달 내부의 합집합·비교 키는 userId다.
    const initialIds = new Set(initial.map(name => window.TargetPicker.idFor(name)).filter(Boolean));
    const byId = new Map(directory.map(m => [m.userId, m]));
    const selected = new Set(initialIds);
    const filters = {team:new Set(), position:new Set(), site:new Set()};
    const {root, get, close, ok} = dialog(title, 'picker-modal pm-picker ' + (limited ? 'pm-limited' : 'pm-full'), `
      ${limited ? '' : `<div class="pm-filters">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7Z"/></svg>
        <button class="btn sm" data-filter="member">구성원</button><button class="btn sm" data-filter="work">근무지</button>
        <div data-chips></div><button data-reset hidden>초기화</button>
      </div>`}
      <div class="pm-panels">
        <section class="pm-candidates" aria-label="후보 목록">
          ${limited ? '' : '<div class="pm-head"><span>전체 <b data-total></b></span></div>'}
          ${search('후보 검색','data-query')}
          ${limited ? '' : '<label class="pm-action"><input type="checkbox" data-select-all>전체 선택</label>'}
          <div class="picker-memberlist" data-list></div>
        </section>
        ${limited ? '' : `<section class="pm-selected" aria-label="선택됨">
          <div class="pm-head"><span>선택됨 <b data-count></b></span><button class="btn sm" data-direct-add><span aria-hidden="true">＋</span> 직접 추가</button></div>
          <div data-selected-tools>
            ${search('선택된 구성원 검색','data-selected-query')}
            <button class="pm-action" data-remove-all><span aria-hidden="true">−</span>전체 삭제</button>
          </div>
          <div class="picker-selected-list" data-selected-list></div>
        </section>`}
      </div>`);
    const query = get('[data-query]'), list = get('[data-list]'), all = get('[data-select-all]');
    const selectedQuery = get('[data-selected-query]'), chosenList = get('[data-selected-list]');
    const results = () => candidates.filter(m => matches(m,query.value) &&
      Object.entries(filters).every(([key,values]) => !values.size || values.has(m[key])));
    const visibleChosen = () => [...selected].map(id => byId.get(id)).filter(m => matches(m, selectedQuery.value));
    let limit = pageSize;
    function profile(m) {
      const role = m.role === 'admin' ? '관리자' : m.role === 'leader' ? '리더' : '';
      const color = m.role === 'admin' ? '#8f6ef0' : '#4dabf7';
      return window.pickerAvatarHtml(m.name, color, role) +
        `<span class="picker-member-info"><b>${m.name}</b><span>${m.team}</span></span>`;
    }
    function renderRows(rows, from = 0) {
      if (!from) list.replaceChildren();
      if (!rows.length) list.innerHTML = '<p class="pm-empty">검색 결과가 없습니다.</p>';
      for (const m of rows.slice(from, limit)) {
        list.insertAdjacentHTML('beforeend', `<label class="picker-member-row">
          <input type="checkbox" data-member="${m.name}" value="${m.userId}" ${selected.has(m.userId)?'checked':''}>${profile(m)}</label>`);
      }
    }
    function sync() {
      ok.disabled = same(selected, initialIds) || ![...selected].some(id => allowed(byId.get(id)));
      list.querySelectorAll('[data-member]').forEach(b => b.checked = selected.has(b.value));
      if (limited) return;
      const rows = results();
      all.disabled = rows.length === 0;
      all.checked = !!rows.length && rows.every(m => selected.has(m.userId));
      get('[data-total]').textContent = rows.length;
      get('[data-count]').textContent = selected.size;
      get('[data-selected-tools]').hidden = !selected.size;
      get('.pm-selected').classList.toggle('has-selection', !!selected.size);
      const shown = visibleChosen();
      get('[data-remove-all]').disabled = !shown.length;
      chosenList.innerHTML = shown.length ? shown.map(m =>
        `<div class="picker-selected-row">${profile(m)}<button class="picker-selected-remove" data-remove="${m.userId}" aria-label="${m.name} 선택 해제">−</button></div>`
      ).join('') : `<p class="pm-empty">${selected.size ? '검색 결과가 없습니다.' : '선택된 인원이 없습니다.'}</p>`;
    }
    function refresh() {
      limit = pageSize;
      list.scrollTop = 0;
      renderRows(results());
      sync();
    }
    function change(users, add) {
      for (const m of users) {
        if (add && allowed(m)) selected.add(m.userId);
        if (!add) selected.delete(m.userId);
      }
      if (!add && selectedQuery?.value && !visibleChosen().length) selectedQuery.value = '';
      sync();
    }
    list.onscroll = () => {
      if (list.scrollTop + list.clientHeight < list.scrollHeight - 4) return;
      const rows = results();
      if (limit >= rows.length) return;
      const from = limit;
      limit += pageSize;
      renderRows(rows,from);
    };
    query.oninput = refresh;
    list.onchange = event => change([byId.get(event.target.value)],event.target.checked);
    ok.onclick = () => {
      if (ok.disabled) return;
      close();
      onApply([...selected].map(id => byId.get(id).name));
    };
    function updateFilters() {
      const chips = get('[data-chips]');
      chips.replaceChildren();
      for (const [key, values] of Object.entries(filters)) {
        for (const value of values) {
          const chip = document.createElement('button');
          chip.textContent = value+' ×';
          chip.setAttribute('aria-label', value+' 필터 해제');
          chip.onclick = () => { values.delete(value); updateFilters(); };
          chips.append(chip);
        }
      }
      get('[data-reset]').hidden = !chips.childElementCount;
      get('[data-filter=member]').classList.toggle('active',!!(filters.team.size || filters.position.size));
      get('[data-filter=work]').classList.toggle('active',!!filters.site.size);
      refresh();
    }
    if (!limited) {
      root.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => filterDialog(b.dataset.filter,candidates,filters,updateFilters));
      get('[data-reset]').onclick = () => { Object.values(filters).forEach(values => values.clear()); updateFilters(); };
      all.onchange = () => change(results(), all.checked);
      selectedQuery.oninput = () => { chosenList.scrollTop = 0; sync(); };
      get('[data-remove-all]').onclick = () => change(visibleChosen(),false);
      chosenList.onclick = event => {
        const button = event.target.closest('[data-remove]');
        if (button) change([byId.get(button.dataset.remove)],false);
      };
      get('[data-direct-add]').onclick = () => directAdd(allowed, users => {
        selectedQuery.value = '';
        change(users,true);
        chosenList.scrollTop = chosenList.scrollHeight;
      });
    }
    refresh();
    query.focus({preventScroll:true});

    const reset = () => {
      selected.clear();
      initialIds.forEach(id => selected.add(id));
      query.value = '';
      if (limited) refresh();
      else { selectedQuery.value = ''; get('[data-reset]').click(); }
    };
    const type = value => {query.value = value; query.dispatchEvent(new Event('input',{bubbles:true}));};
    const ref = limited ? 'Web21 · Case 10-1' : 'Web 공통16';
    const cases = [
      ['search-clear','검색어 없음','1번',()=>type('')],
      ['search-hit','일부 검색 결과','1번',()=>type(candidates[0]?.empNo || '')],
      ['search-empty','검색 결과 없음','1번',()=>type('결과 없음')],
      ['selection-one','후보 한 명 선택','2번',()=>{selected.clear();sync();get('[data-member]')?.click();}],
      ['selection-none','선택 없음 · 적용 비활성','6번',()=>change([...selected].map(id=>byId.get(id)),false)],
      ['selection-same','초기 선택과 동일 · 적용 비활성','6번',reset]
    ];
    if (!limited) cases.push(
      ['selection-all','검색 결과 전체 선택','2번',()=>{selected.clear();type(candidates[0]?.name[0] || '');if(!all.disabled) all.click();}],
      ['selection-filter','선택된 인원에서 검색','3번',()=>{change(candidates.slice(0,3),true);selectedQuery.value=candidates[0]?.name||'';selectedQuery.dispatchEvent(new Event('input'));}],
      ['selection-direct','직접 추가','4번',()=>get('[data-direct-add]').click()]
    );
    window.DashboardCases?.attach(root, {title,reference:ref,handlesSelection:true,handlesSearch:true,reset,resetBeforeCase:true,
      cases:cases.map(([id,label,section,run]) => [id,label,limited ? ref : section,run])});
  }
  window.PermissionMembers = {open, directory};
})();
