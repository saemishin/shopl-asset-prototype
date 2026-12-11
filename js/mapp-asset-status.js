// 직원·리더 자산 상세 DC05. 메뉴를 열 때와 저장할 때 같은 상태 전이 기준을 사용한다.
(() => {
  const actions = {
    'repair-start': {
      section: 3, title: '수리/점검을 접수하시겠습니까?',
      body: '수리/점검을 접수하면 기존 배정은 유지되고 자산 상태가 수리/점검 중으로 변경됩니다.',
      activity: '수리/점검 접수', next: 'repair', success: '수리/점검이 접수되었습니다.'
    },
    'lost-report': {
      section: 4, title: '분실 신고하시겠습니까?',
      body: '분실 신고 시 기존 배정은 유지된 채 상태만 분실로 변경됩니다.',
      activity: '분실 신고', next: 'lost', success: '분실 신고되었습니다.'
    },
    'repair-done': {
      section: 5, title: '수리/점검을 완료하시겠습니까?',
      body: '수리/점검을 완료하면 현재 배정 여부에 따라 자산 상태가 배정 중 또는 배정 가능 상태로 변경됩니다.',
      activity: '수리/점검 완료', success: '수리/점검이 완료되었습니다.'
    },
    'lost-recover': {
      section: 6, title: '분실 회수 처리하시겠습니까?',
      body: '분실 회수 시 배정 여부에 따라 배정 중 또는 배정 가능 상태로 돌아갑니다.',
      activity: '분실 회수', success: '분실 회수되었습니다.'
    },
    dispose: {
      section: 7, title: '폐기 처리하시겠습니까?',
      body: '기존 배정은 자동으로 종료되며, 이후 배정·자산 수정이 제한됩니다. 자산 관리 권한자는 배정 대상이 없는 ‘배정 가능’ 상태로 다시 복구시킬 수 있습니다.',
      activity: '폐기 처리', next: 'disposed', success: '폐기 처리되었습니다.'
    },
    'dispose-restore': {
      section: 8, title: '폐기 자산을 복구하시겠습니까?',
      body: '배정이 없는 배정 가능 상태로 복구됩니다. 기존 배정은 복원되지 않습니다.',
      success: '자산이 복구되었습니다.'
    },
    delete: {
      section: 9, title: '삭제하시겠습니까?',
      body: '삭제하면 복구할 수 없으니 신중하게 결정해주세요.', success: '삭제되었습니다.'
    }
  };

  function canRead(asset, state, me) {
    if (!asset || asset.deleted_at) return false;
    if (window.AssetAccess.canView(asset, me)) return true;
    const params = new URLSearchParams(location.search);
    const external = params.get('assetId') === asset.id || ['qr-assigned', 'qr-stock'].includes(params.get('qa'));
    const self = state.detailTarget?.type === 'employee' && state.detailTarget.value === me;
    return !state.linkedDetailBack && (external || self) && asset.assignments?.some(row => row.employee === me);
  }

  function open(key, id, ctx) {
    const action = actions[key];
    if (!action) return false;
    const isDelete = key === 'delete';
    const typed = isDelete || key === 'dispose';
    const canRun = asset => isDelete
      ? !ctx.state.detailTarget && window.hasPrototypeAssetManagePermission()
      : ctx.statusActions(asset).some(item => item.key === key);
    const current = () => window.DATA.assets.find(asset => asset.id === id);
    if (!canRead(current(), ctx.state, ctx.me) || !canRun(current())) return true;

    const back = document.createElement('div');
    back.className = 'modal-back mapp-status-back';
    back.dataset.statusSection = action.section;
    const label = isDelete ? '삭제' : '확인';
    const inputHtml = typed ? `<div class="field"><input type="text" data-del-input aria-label="확인 문자" placeholder="입력"></div>
      <p class="muted">박스에 DELETE를 입력하면 [${label}] 버튼이 활성화됩니다.</p>` : '';
    const warningIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 9v4M12 16.5h.01M10.3 3.9 2.5 17.5a1.7 1.7 0 0 0 1.47 2.55h16.06a1.7 1.7 0 0 0 1.47-2.55L13.7 3.9a1.7 1.7 0 0 0-2.94 0z"/></svg>';
    back.innerHTML = `<div class="modal mapp-status-dialog" role="dialog" aria-modal="true" aria-label="${action.title}">
      <h3>${action.title}</h3>
      <div class="body"><div class="${typed ? 'danger-note' : 'hint'}">${typed ? warningIcon : ''}<span>${action.body}</span></div>${inputHtml}</div>
      <div class="foot"><button type="button" class="btn" data-cclose>취소</button>
        <button type="button" class="btn${isDelete ? ' status-delete' : ''}" data-cok${typed ? ' disabled' : ''}>${label}</button></div>
    </div>`;
    const cancel = back.querySelector('[data-cclose]');
    const save = back.querySelector('[data-cok]');
    const input = back.querySelector('[data-del-input]');
    if (key === 'dispose-restore') {
      cancel.dataset.restoreCancel = '';
      save.dataset.restoreConfirm = '';
    }
    const confirmed = () => !input || input.value.trim().toUpperCase() === 'DELETE';
    if (input) input.oninput = () => { save.disabled = !confirmed(); };
    cancel.onclick = () => back.remove();
    const leave = () => ctx.root.querySelector('[data-mapp-back]').click();
    save.onclick = () => {
      if (!back.isConnected || save.disabled || !confirmed()) return;
      const asset = current();
      if (!canRead(asset, ctx.state, ctx.me)) {
        back.remove();
        const screen = ctx.root.querySelector('.mapp-screen');
        screen.style.visibility = 'hidden';
        window.AssetShare.showAccessError(true, () => {
          screen.style.visibility = '';
          leave();
        });
        return;
      }
      if (!canRun(asset)) {
        back.remove();
        ctx.after();
        const permissionLost = (isDelete || key === 'dispose-restore') && !window.hasPrototypeAssetManagePermission();
        ctx.toast(permissionLost ? '자산 관리 권한이 없습니다.' : '설정이 변경되었습니다. 잠시 후 다시 시도해주세요.');
        return;
      }
      save.disabled = true;
      try {
        ctx.activityLog(asset);
        if (isDelete) {
          window.MappLinks.detachAll(asset, ctx.log, '삭제', () => window.archiveDeletedAsset(asset, ctx.me));
        } else if (key === 'dispose-restore') {
          window.restoreDisposedAsset(asset, ctx.me);
        } else {
          const next = action.next || ctx.activeStatus(asset);
          const changeStatus = () => {
            ctx.log(asset, {
              script: '상태 변경: ' + action.activity,
              before: ctx.labels[asset.status][0], after: ctx.labels[next][0]
            });
            asset.status = next;
            if (key === 'dispose') asset.assignments = [];
          };
          if (key === 'dispose') window.MappLinks.detachAll(asset, ctx.log, '폐기', changeStatus);
          else changeStatus();
        }
      } catch {
        save.disabled = !confirmed();
        ctx.toast('에러가 발생하였습니다. 잠시 후 다시 시도해보세요.');
        return;
      }
      back.remove();
      if (isDelete) leave();
      else ctx.after();
      ctx.toast(action.success);
    };
    document.body.appendChild(back);
    (input || cancel).focus();
    return true;
  }

  window.MappAssetStatus = { open, canRead };
})();
