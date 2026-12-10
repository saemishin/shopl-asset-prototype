// Shared by the employee and leader asset detail screens.
(() => {
  let detailId = null;
  let historyOrder = 'desc';

  function syncHistory(state) {
    if (state.screen === 'asset-detail') {
      if (detailId !== state.detailAssetId) historyOrder = 'desc';
      detailId = state.detailAssetId;
    } else if (!['asset-history', 'asset-parties'].includes(state.screen) &&
               !(state.screen.startsWith('asset-add') && state.addOrigin === 'asset-detail')) {
      detailId = null;
      historyOrder = 'desc';
    }
  }

  function header(asset, photos, thumbnail, badge, moreIcon, showMore) {
    const escape = window.AssetExtra.esc;
    return `<header class="mapp-detail-header">
      <div class="mapp-topbar">
        <button class="mapp-back" data-mapp-back aria-label="뒤로">←</button>
        <span class="mapp-topbar-title">자산 상세</span>
        ${AssetShare.buttonHtml}
        ${showMore ? `<button class="mapp-more" data-more-open aria-label="더보기">${moreIcon}</button>` : ''}
      </div>
      <div class="mapp-asset-summary">
        <div class="mapp-hero-wrap"><button class="mapp-hero-img" data-hero-viewer aria-label="사진 보기"${photos.length ? '' : ' disabled'}>${thumbnail}</button>
          ${photos.length > 1 ? `<span class="mapp-hero-count">+${photos.length - 1}</span>` : ''}</div>
        <div class="mapp-summary-badge">${badge}</div>
        <h1>${escape(asset.product)}</h1>
        <div class="mapp-summary-number" aria-label="고유관리번호">${escape(asset.assetNo)}</div>
      </div>
      ${window.AssetExtra.tabs()}
    </header>`;
  }

  function bindHeader(root) {
    const header = root.querySelector('.mapp-detail-header');
    if (!header) return;
    const screen = header.closest('.mapp-screen');
    screen.addEventListener('scroll', () => {
      if (screen.scrollTop >= 64 && !header.classList.contains('is-compact')) {
        const expanded = header.offsetHeight;
        header.classList.add('is-compact');
        // Preserve scroll range when the header shrinks near the bottom of short tabs.
        screen.style.setProperty('--summary-difference', (expanded - header.offsetHeight) + 'px');
      } else if (screen.scrollTop < 2 && header.classList.contains('is-compact')) {
        header.classList.remove('is-compact');
        screen.style.removeProperty('--summary-difference');
      }
    }, {passive: true});
  }

  function assignmentHeading(canAssign) {
    return `<div class="mapp-party-header">
      <h2 class="mapp-party-head">배정 현황</h2>
      ${canAssign ? '<button type="button" class="mapp-party-add" data-assign-open aria-label="배정">+</button>' : ''}
    </div>`;
  }

  function targetSegments(picked) {
    return `<div class="mapp-target-segments" role="radiogroup" aria-label="대상 종류">
      <label><input type="radio" name="form-kind" value="employee"${picked === 'employee' ? ' checked' : ''}><span>구성원</span></label>
      <label><input type="radio" name="form-kind" value="worksite"${picked === 'worksite' ? ' checked' : ''}><span>근무지</span></label>
    </div>`;
  }

  function sortHtml() {
    return `<select data-history-sort class="mapp-history-sort" aria-label="이력 정렬">
      <option value="desc"${historyOrder === 'desc' ? ' selected' : ''}>최신순</option>
      <option value="asc"${historyOrder === 'asc' ? ' selected' : ''}>오래된 순</option>
    </select>`;
  }

  function bindSort(root, renderList) {
    const select = root.querySelector('[data-history-sort]');
    if (!select) return;
    select.onchange = () => {
      if (select.value === historyOrder) return;
      historyOrder = select.value;
      root.querySelector('[data-history-list]').innerHTML = renderList();
      root.querySelector('.mapp-screen').scrollTop = 0;
    };
  }

  window.MappAssetDetail = {header, bindHeader, syncHistory, assignmentHeading, targetSegments, sortHtml, bindSort, get order() { return historyOrder; }};
})();
