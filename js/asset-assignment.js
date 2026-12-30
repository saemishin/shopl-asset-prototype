// 공통15 자산 배정. 네 경로에서 입력·확인과 저장 검증을 공유한다.
(() => {
  const esc = value => window.AssetExtra.esc(value), TODAY = '2026-09-04';
  const earliest = (+TODAY.slice(0,4)-100)+'-01-01';
  const validDate = value => {
    const digits = String(value).replace(/\D/g,'');
    if (digits.length !== 8) return null;
    const y = +digits.slice(0,4), m = +digits.slice(4,6), d = +digits.slice(6,8), date = new Date(y,m-1,d), iso = `${digits.slice(0,4)}-${digits.slice(4,6)}-${digits.slice(6,8)}`;
    return iso >= earliest && date.getFullYear() === y && date.getMonth() === m-1 && date.getDate() === d && iso <= TODAY ? iso : null;
  };
  function assignBatch(items,record,{fixedAsset,initialHistory} = {}) {
    // 전부 검사한 뒤 한 번에 반영한다. 상태/기록 저장 중 예외도 전부 되돌린다.
    const eligible = fixedAsset
      ? items.length === 1 && items[0] === fixedAsset && canAssignFixed(fixedAsset)
      : items.every(a => window.DATA.assets.includes(a) && window.AssetPicker.eligible(a));
    const targetValid = record.employee
      ? window.TargetPicker.available(record.employee,record.employeeId)
      : window.TargetPicker.worksiteAvailable(record.worksite,record.worksiteId);
    if (!items.length || !eligible || !validDate(record.since) || !targetValid ||
        !!record.employee === !!record.worksite || new Set(items.map(a=>a.id)).size !== items.length)
      throw new Error('ASSET_CHANGED');
    const stamp = `${TODAY} ${new Date().toTimeString().slice(0,8)}`, snapshots = items.map(a => ({a,status:a.status,assignments:a.assignments,updatedAt:a.updatedAt,log:a._activityLog}));
    try {
      items.forEach(a => {
        const prior = a._activityLog || initialHistory?.(a);
        a.assignments = [{...record}];
        if (a.status === 'stock') a.status = 'assigned';
        a.updatedAt = stamp;
        const entry = {d:stamp,who:'dana',script:'배정 관리: 신규 배정',target:{...record},before:'',after:window.fmtDate(record.since)};
        // 배정 가능 시드 자산의 이전 등록/메모 이력도 보존한다.
        const initial = prior || [{d:`${a.createdAt || a.purchaseDate || '2024-01-01'} 09:00`,who:'dana',script:'자산 등록'}, ...(a.note ? [{d:'2026-06-02 09:00',who:'dana',script:'자산 정보 수정: 메모 수정',before:'',after:a.note}] : [])].sort((x,y)=>x.d < y.d ? 1 : -1);
        a._activityLog = [entry,...initial];
      });
    } catch (error) {
      snapshots.forEach(({a,...old}) => {a.status=old.status; a.assignments=old.assignments; for(const [key,value] of [['updatedAt',old.updatedAt],['_activityLog',old.log]]) value === undefined ? delete a[key] : a[key]=value;});
      throw error;
    }
  }
  const watchAsset = asset => ({ asset, id:asset.id, group:asset.group, sub:asset.sub });
  const unchanged = item => item.asset.id === item.id && item.asset.group === item.group && item.asset.sub === item.sub;
  const canAssignFixed = a => window.DATA.assets.includes(a) && !a.deleted_at &&
    ['stock','lost','repair'].includes(a.status) && !a.assignments?.length &&
    window.AssetAccess.canView(a) && window.AssetAccess.canState(a);
  const siteIcon = '<span class="acard-avatar ws"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 20V9.5L12 4l8 5.5V20"/><path d="M9.5 20v-5h5v5"/></svg></span>';
  const calendarIcon = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  const avatar = (name, color) => `<span class="picker-avatar" aria-hidden="true" style="background:${esc(color || '#5b8def')}">${esc(name[0])}</span>`;
  const summary = (icon, name, sub, attr) => `<div class="aa-asset-summary" ${attr}>${icon}
    <div class="aa-asset-summary-main"><strong>${esc(name)}</strong>${sub ? `<span>${esc(sub)}</span>` : ''}</div></div>`;

  // 공통15와 Web13은 같은 입력·붙여넣기·달력 및 날짜 범위를 사용한다.
  function dateField() {
    return `<section class="move-date">
          <label for="assign-date">배정일</label>
          <div class="dfield">
            <input type="text" id="assign-date" data-assignment-date data-dtext inputmode="numeric" placeholder="입력" aria-describedby="assign-date-error">
            <span class="dfield-pick">${calendarIcon}<input type="date" min="${earliest}" max="${TODAY}" data-assignment-calendar data-dnative aria-label="배정일 달력"></span>
          </div>
          <p id="assign-date-error" class="field-err" data-assignment-date-error data-date-err hidden>유효한 날짜가 아닙니다.</p>
        </section>`;
  }
  function bindDate(root,refresh) {
    const find = s => root.querySelector(s), date = find('#assign-date');
    const native = find('[data-assignment-calendar]'), error = find('#assign-date-error');
    const since = () => validDate(date.value);
    function showError(on) {
      error.hidden = !on;
      date.classList.toggle('has-err',on);
      date.setAttribute('aria-invalid', String(on));
    }
    // 필드가 바뀌어도 날짜 입력 요소와 오류 상태를 유지한다.
    date.oninput = () => {
      const d = date.value.replace(/\D/g,'').slice(0,8);
      date.value = [d.slice(0,4),d.slice(4,6),d.slice(6)].filter(Boolean).join('.');
      native.value = since() || '';
      showError(false);
      refresh();
    };
    date.onblur = () => showError(!!date.value && !since());
    native.onchange = () => {
      date.value = native.value.replace(/-/g,'.');
      showError(!!date.value && !since());
      refresh();
    };

    return since;
  }

  function open({worksites = {}, fixedTarget = null, fixedAsset = null, checkAccess, initialHistory, onSaved, onChanged, toast}) {
    const picker = window.TargetPicker;
    let chosen = fixedAsset ? [watchAsset(fixedAsset)] : [];
    let kind = fixedTarget?.type || null;
    const targets = {};
    const validTarget = () => {
      const t = targets[kind];
      if (!t?.id) return false;
      if (kind === 'employee') return picker.getMember(t.id)?.name === t.name && picker.available(t.name, t.id);
      return picker.worksiteAvailable(t.name, t.id, worksites);
    };
    let card = '';
    if (fixedAsset) {
      card = summary(window.AssetPicker.thumb(fixedAsset),fixedAsset.product,fixedAsset.assetNo,'data-current-asset');
    } else if (fixedTarget) {
      const name = fixedTarget.value, employee = kind === 'employee';
      const id = employee ? picker.idFor(name, fixedTarget.employeeId) : picker.worksiteIdFor(name, fixedTarget.worksiteId);
      targets[kind] = {name,id};
      if (!validTarget()) { toast('설정이 변경되었습니다. 잠시 후 다시 시도해주세요.'); return; }
      card = summary(employee ? avatar(name,fixedTarget.color) : siteIcon, name,
        employee ? picker.getMember(id).team : fixedTarget.subtitle, 'data-fixed-target');
    }

    const back = document.createElement('div');
    back.className = 'modal-back assignment-action asset-assign';
    back.style.zIndex = 320;
    const radioName = fixedAsset ? 'aa-kind' : 'assignment-kind';
    back.innerHTML = `<div class="modal scroll-body" role="dialog" aria-modal="true" aria-label="자산 배정">
      <h3>자산 배정</h3><div class="body" data-assignment-body>${card}
        ${fixedAsset ? '' : '<section class="assign-assets"><strong>자산</strong><div class="move-target" data-asset-field></div></section>'}
        ${fixedTarget ? '' : `<fieldset class="move-kind"><legend>배정 대상</legend>
          <label><input type="radio" name="${radioName}" value="employee">구성원</label>
          <label><input type="radio" name="${radioName}" value="worksite">근무지</label>
        </fieldset>`}
        ${dateField()}
      </div>
      <div class="foot"><button class="btn" data-assignment-cancel data-close>취소</button><button class="btn primary" data-assignment-save data-save disabled>저장</button></div>
    </div>`;
    document.body.appendChild(back);
    const find = s => back.querySelector(s);
    const save = find('[data-assignment-save]'), date = find('#assign-date');
    const since = bindDate(back,refresh);
    function refresh() {
      save.disabled = !chosen.length || !targets[kind] || !since();
    }
    // 본문은 재선택, 호버 시 나타나는 별도 버튼은 현재 필드만 해제한다.
    function selection(field, name, value, openList, clear, isAsset = false) {
      const title = name + (value ? ' 다시 선택' : ' 선택');
      field.innerHTML = `<button type="button" data-target-open ${isAsset ? 'data-assignment-assets' : 'data-assignment-target'}
          aria-label="${title}" aria-haspopup="dialog">${value || '<span class="muted">선택</span>'}</button>
        <span class="move-open" aria-hidden="true">›</span>
        ${value ? `<button type="button" data-target-clear ${isAsset ? 'data-assignment-assets-clear' : 'data-assignment-clear'}
          aria-label="${name} 선택 해제">×</button>` : ''}`;
      const trigger = field.querySelector('[data-target-open]');
      if (value) trigger.setAttribute('aria-label', title + ' · ' + trigger.textContent.trim());
      trigger.onclick = openList;
      const reset = field.querySelector('[data-target-clear]');
      if (reset) reset.onclick = () => {
        clear();
        field.querySelector('[data-target-open]').focus({preventScroll:true});
      };
      refresh();
    }
    function drawAssets() {
      const field = find('[data-asset-field]');
      const count = chosen.length > 1 ? `<span class="assign-count">+${chosen.length-1}</span>` : '';
      const value = chosen.length ? `<span>${esc(chosen[0].asset.product)}</span>${count}` : '';
      selection(field,'자산',value,() => window.AssetPicker.open({
        initial:chosen.map(item=>item.asset),
        onApply:items=>{
          // 같은 선택을 다시 적용해도 최초 적용 이후의 소분류 변경을 놓치지 않는다.
          const previous = new Map(chosen.map(item=>[item.id,item]));
          chosen = items.map(a=>previous.get(a.id) || watchAsset(a));
          drawAssets();
        }
      }), () => { chosen = []; drawAssets(); }, true);
    }
    const field = document.createElement('div');
    field.className = 'move-target';
    function drawTarget() {
      const t = targets[kind], employee = kind === 'employee';
      let value = '';
      if (t) {
        const team = employee && picker.getMember(t.id)?.team;
        const code = t.code ?? worksites[t.name];
        value = employee
          ? `${avatar(t.name)}<span>${esc(t.name)}${team ? ' · ' + esc(team) : ''}</span>`
          : `<span>${esc(t.name)}${code ? ' ('+esc(code)+')' : ''}</span>`;
      }
      selection(field,employee ? '구성원' : '근무지',value,() => picker.open({
        kind, worksites, initial:t?.name, initialId:t?.id,
        onApply:(name,id,code)=>{ targets[kind]={name,id,code}; drawTarget(); }
      }),()=>{ delete targets[kind]; drawTarget(); });
    }
    if (!fixedAsset) drawAssets();
    back.querySelectorAll('input[type=radio]').forEach(radio => radio.onchange = () => {
      kind = radio.value;
      radio.parentElement.after(field);
      drawTarget();
    });
    find('[data-assignment-cancel]').onclick = () => {
      if ((!fixedAsset && chosen.length) || (!fixedTarget && kind) || date.value)
        window.confirmAssetExit('create', () => back.remove());
      else back.remove();
    };

    let trial = new URLSearchParams(location.search).get('assignmentError');
    save.onclick = () => {
      if (save.disabled) return;
      save.disabled = true;
      const confirm = document.createElement('div');
      confirm.className = 'modal-back assignment-action-confirm';
      confirm.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="assign-question">
        <h3 id="assign-question">배정하시겠습니까?</h3>
        <div class="foot"><button class="btn" data-confirm-cancel>취소</button><button class="btn primary" data-confirm-ok data-cok>확인</button></div></div>`;
      document.body.appendChild(confirm);
      const cancel = confirm.querySelector('[data-confirm-cancel]'), ok = confirm.querySelector('[data-confirm-ok]');
      cancel.onclick = () => { confirm.remove(); trial = ''; refresh(); save.focus(); };
      ok.onclick = () => {
        if (ok.disabled || !confirm.isConnected) return;
        ok.disabled = cancel.disabled = true;
        const example = trial;
        trial = '';
        confirm.remove();
        if (fixedAsset && !checkAccess(() => back.remove(), example === 'deleted' || example === 'view' ? example : null)) return;
        if (!fixedAsset && example === 'unknown') {
          // Preview the caller refresh without assuming an assignment outcome.
          back.remove();
          onChanged();
          toast('저장 결과를 확인할 수 없습니다. 입력한 내용이 반영되었는지 확인해 주세요.');
          return;
        }
        try {
          const t = targets[kind];
          if (example === 'changed' || !chosen.every(unchanged) || !validTarget()) throw new Error('ASSET_CHANGED');
          if (example === 'system') throw new Error('SYSTEM_ERROR');
          const record = {employee:null, worksite:null, [kind]:t.name, [kind+'Id']:t.id, since:since()};
          if (kind === 'worksite' && t.code != null) record.worksiteCode = t.code;
          assignBatch(chosen.map(x=>x.asset),record,{fixedAsset,initialHistory});
        } catch (e) {
          if (e.message === 'ASSET_CHANGED') {
            back.remove();
            onChanged();
            toast('설정이 변경되었습니다. 잠시 후 다시 시도해주세요.');
          } else {
            refresh();
            save.focus();
            toast('에러가 발생하였습니다. 잠시 후 다시 시도해보세요.');
          }
          return;
        }
        back.remove();
        onSaved();
        toast('배정되었습니다.');
      };
      const cases = [
        ['assign-success','배정 성공','Web 공통15 · Case 2-2-1',()=>{trial='';}],
        ['assign-changed','저장 전 다른 배정·소분류 변경','Web 공통15 · Case 2-2-3',()=>{trial='changed';}],
        ['assign-system','배정 실패 확인 · 작성값 유지 후 재시도','Web 공통15 · Case 2-2-4',()=>{trial='system';}]
      ];
      if (!fixedAsset) cases.push(['assign-unknown','응답 유실 · 배정 결과 불명','Web 공통15 · Case 2-2-5',()=>{trial='unknown';}]);
      if (fixedAsset) cases.splice(1,0,
        ['assign-deleted','현재 자산 삭제','Web 공통15 · Case 2-2-2',()=>{trial='deleted';}],
        ['assign-view','현재 자산 조회 권한 상실','Web 공통15 · Case 2-2-2',()=>{trial='view';}]);
      window.DashboardCases?.attach(confirm,{title:'배정 확인',reference:'Web 공통15 · 2번',
        summary:'결과를 선택하고 [확인]을 누르세요. 시스템 오류는 한 번만 발생합니다.',cases});
      cancel.focus({preventScroll:true});
    };
    find('[data-assignment-assets],input[type=radio]').focus({preventScroll:true});
    return back;
  }
  window.AssetAssignment = {open,assignBatch,validDate,dateField,bindDate,TODAY};
})();
