// 앱 공통01. 미저장 여부와 폐기 범위는 각 화면의 닫기 핸들러가 판단한다.
(() => {
  function confirm(onLeave, editing = false) {
    if (document.querySelector('.mapp-exit')) return;
    const title = editing ? '수정을 취소하시겠습니까?' : '취소하시겠습니까?';
    const message = editing ? '취소할 경우 수정한 내용이 저장되지 않습니다.' : '취소 시 편집한 내용이 저장되지 않습니다.';
    const previous = document.activeElement;
    const layer = document.createElement('div');
    layer.className = 'modal-back mapp-exit';
    layer.dataset.exitCase = editing ? '1' : '2';
    layer.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="exit-title" aria-describedby="exit-body">
      <h3 id="exit-title">${title}</h3>
      <div id="exit-body" class="body">${message}</div>
      <div class="foot"><button type="button" data-exit-stay>취소</button><button type="button" data-exit-leave>확인</button></div>
    </div>`;
    const [stay, leave] = layer.querySelectorAll('button');
    const align = () => {
      const r = document.querySelector('#app .mapp-screen').getBoundingClientRect();
      layer.style.left = r.left + window.scrollX + 'px';
      layer.style.top = r.top + window.scrollY + 'px';
      layer.style.width = r.width + 'px';
      layer.style.height = r.height + 'px';
    };
    const close = () => {
      window.removeEventListener('resize', align);
      layer.remove();
    };
    stay.onclick = () => { close(); previous?.focus({preventScroll:true}); };
    leave.onclick = () => { close(); onLeave(); };
    layer.onkeydown = event => {
      if (event.key === 'Tab') {
        event.preventDefault();
        (event.target === stay ? leave : stay).focus();
      }
    };
    document.body.appendChild(layer);
    align();
    window.addEventListener('resize', align);
    stay.focus({preventScroll:true});
  }

  // 작성 화면과 그 위에 열린 선택 화면을 한 묶음으로 보호한다.
  // 상세 메모 편집은 AssetMemo에서 자체적으로 뒤로가기를 처리한다.
  const forms = '[data-add-save],[data-add-tag-manage-close],[data-add-category-close],[data-pm-cancel],[data-form-back],[data-ma-back],[data-la-back],.mapp-calendar,[data-subcategory-filter]';
  const layers = '.modal-back,.mapp-sheet-back,.mapp-fullpage-back,.mapp-viewer-back,.asset-memo-link-back,.mapp-asset-filter,body:has(.member-picker) > .mapp-plan-dialog-back';
  const closeControls = [
    '[data-exit-stay]', '[data-link-cancel]', '[data-vclose]', '[data-cal-cancel]',
    '[data-filter-cancel]', '.mapp-plan-dialog-foot button:only-child', '[data-add-month-cancel]', '[data-picker-close]', '[data-sp-close]', '[data-pk-back]',
    '[data-link-back]', '[data-cclose]', '[data-no]', '[data-add-category-close]',
    '[data-add-tag-manage-close]', '[data-pm-cancel]', '[data-form-back]', '[data-ma-back]',
    '[data-la-back]', '[data-mapp-back]'
  ].join(',');
  function requestBack() {
    // 닫을 수 없는 하위 팝업이 있으면 그 뒤의 작성 화면까지 닫지 않는다.
    const overlays = [...document.body.children].filter(el => el.matches(layers) && el.getClientRects().length);
    const top = overlays.sort((a,b) => (Number(getComputedStyle(a).zIndex)||0) - (Number(getComputedStyle(b).zIndex)||0)).at(-1);
    const root = top || document.getElementById('app');
    const link = root.querySelector('.asset-memo-link-row [data-link-cancel]');
    (link || root.querySelector(closeControls))?.click();
  }

  // 하나의 이력만 사용한다. 화면 버튼으로 종료한 경우에도 이전 페이지로 가는 길을 비운다.
  let armed = false;
  function sync() {
    const active = !!document.querySelector(forms);
    if (active === armed) return;
    armed = active;
    if (active) {
      if (!history.state?.mappForm) history.pushState({...history.state, mappForm:true}, '');
    } else if (history.state?.mappForm) {
      history.back();
    }
  }
  window.addEventListener('popstate', () => {
    if (!armed || history.state?.mappForm) return;
    armed = false;
    requestBack();
    sync();
  });
  // 두 모드는 #app을 다시 그리거나 body에 전체 화면을 추가한다.
  const observer = new MutationObserver(sync);
  observer.observe(document.getElementById('app'), {childList:true});
  observer.observe(document.body, {childList:true});
  window.MappExit = {confirm};
})();
