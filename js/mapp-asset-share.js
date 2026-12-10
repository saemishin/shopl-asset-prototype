(() => {
  const buttonHtml = '<button type="button" class="mapp-asset-share" data-asset-share aria-label="자산 링크 공유"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m10 13 4-4m-6 3-1.5 1.5a3.2 3.2 0 0 0 4.5 4.5l3-3m-4-6 3-3a3.2 3.2 0 0 1 4.5 4.5L16 12"/></svg></button>';
  function preview(message) {
    const dialog = document.createElement('dialog');
    dialog.className = 'asset-share-preview';
    dialog.setAttribute('aria-label', '공유 내용 미리보기');
    dialog.innerHTML = '<h3>공유 내용 미리보기</h3><p></p><form method="dialog"><button class="btn primary">닫기</button></form>';
    dialog.querySelector('p').textContent = message;
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }
  async function share(asset) {
    const path = 'app.html?' + new URLSearchParams({ assetId: asset.id });
    const web = /^https?:$/.test(location.protocol);
    const url = web ? new URL(path, location.href).href : path;
    const title = '[자산] ' + asset.product + (asset.assetNo ? '(' + asset.assetNo + ')' : '');
    const text = title + '\n' + url;
    if (web && navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    preview(text);
  }
  function showAccessError(enabled, onConfirm) {
    const message = enabled ? '자산을 조회할 수 없습니다.' : '자산 관리 기능을 사용할 수 없습니다.';
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-back';
    backdrop.style.zIndex = '340';
    backdrop.innerHTML = `<div class="modal sm" style="width:300px" role="alertdialog" aria-modal="true" aria-label="${message}">
      <div class="body" style="padding-top:22px;font-size:14px;text-align:center">${message}</div>
      <div class="foot"><button type="button" class="btn primary" data-qr-ok style="flex:1;justify-content:center">확인</button></div>
    </div>`;
    document.body.append(backdrop);
    const ok = backdrop.querySelector('[data-qr-ok]');
    ok.onclick = () => {
      backdrop.remove();
      onConfirm?.();
    };
    ok.focus();
  }
  function enter(mode, state, assets, enabled, canView) {
    const id = new URLSearchParams(location.search).get('assetId');
    const key = 'mapp-asset-viewer-mode';
    if (id === null) {
      localStorage.setItem(key, mode);
      return;
    }
    if (mode === 'employee' && localStorage.getItem(key) === 'leader') {
      location.replace('leader.html?' + new URLSearchParams({ assetId: id }));
      return;
    }
    const asset = assets.find(a => a.id === id && !a.deleted_at);
    if (enabled && asset && canView(asset)) {
      Object.assign(state, { screen: 'asset-detail', detailAssetId: id, detailTarget: null, detailFrom: { screen: 'menu' } });
      if (mode === 'leader') state.directoryDetailFrom = 'menu';
    } else {
      showAccessError(enabled);
    }
  }
  window.AssetShare = { buttonHtml, share, enter, showAccessError };
})();
