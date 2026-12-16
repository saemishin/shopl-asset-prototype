// Shared by the employee and leader asset detail screens.
(() => {
  let detailId = null;
  let historyOrder = 'desc';

  function syncHistory(state) {
    observer?.disconnect();
    if (state.screen === 'asset-detail') {
      if (detailId !== state.detailAssetId) { historyOrder = 'desc'; historySelected = false; }
      detailId = state.detailAssetId;
    } else if (!['asset-history', 'asset-parties'].includes(state.screen) &&
               !(state.screen.startsWith('asset-add') && state.addOrigin === 'asset-detail')) {
      detailId = null;
      historySelected = false;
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

  function targetField(kind, value, avatarColor, closeIcon) {
    const label = kind === 'employee' ? '구성원' : '근무지';
    const esc = window.AssetExtra.esc;
    const avatar = value && kind === 'employee'
      ? `<span class="picker-avatar sm" aria-hidden="true" style="background:${avatarColor(value)}">${esc(value[0])}</span>` : '';
    return `<div class="mapp-assignment-target">
      <button type="button" data-target-open aria-label="${label} ${value ? esc(value) + ' 다시 선택' : '선택'}">
        ${avatar}<span class="target-value${value ? '' : ' muted'}">${value ? esc(value) : '선택'}</span>
        <span class="chev" aria-hidden="true">›</span>
      </button>
      ${value ? `<button type="button" class="aa-target-x" data-target-clear aria-label="${label} 선택 해제">${closeIcon}</button>` : ''}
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

  // The same history can be opened from either app and from a target-specific detail.
  function historyCard(entry, context, members, me, worksiteIcon) {
    const esc = AssetExtra.esc;
    const original = entry;
    const e = AssetMoves.forTarget(entry, context);
    const person = (name) => {
      const member = members.find(m => m.name === name) || {};
      const profile = DATA.historyProfiles?.[name] || {};
      const retired = ['retired', 'resigned'].includes(DATA.targetStatuses?.employee?.[name]);
      return {
        name: retired ? '[퇴사] ' + window.assetHistoryMaskedName(name) : name || '—',
        group: profile.team || member.team || '—',
        photo: !retired && profile.canViewPhoto !== false && (profile.photo || member.photo)
      };
    };
    const avatar = (p, cls) => '<span aria-hidden="true" class="' + cls + ' history-avatar"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M3 23a9 9 0 0 1 18 0Z"/></svg>' +
      (p.photo ? '<img src="' + esc(p.photo) + '" alt="" onerror="this.remove()">' : '') + '</span>';
    const joint = /^배정 관리: (?:반납|이동) \((.+?)(?:과|와) 함께\)$/.exec(original.script);
    let title = e.script;
    if (joint) {
      const source = window.assetHistoryCanView(original.originAssetId, joint[1], me) ? joint[1] : '조회 불가 자산';
      title = (e === original ? title.slice(0, title.indexOf(' (')) : title) + ' (' + source + '과 함께)';
    }
    const isLink = title.startsWith('자산 연결:');
    function value(side) {
      const v = e[side];
      if (e.photoValue) return window.assetPhotoThumbsHtml(v);
      if (e.script === '자산 정보 수정: 메모 수정') return MemoHistory.render(v);
      if (!v) return '없음';
      if (isLink) return window.assetHistoryCanView(e.relatedAssetId, v, me) ? esc(v) : '조회 불가 자산';
      const target = e.target || (e.assignmentMove && (side === 'before' ? e.previousTarget : e.nextTarget));
      if (!target) return esc(v);
      const member = target.employee && person(target.employee);
      const inactive = DATA.targetStatuses?.worksite?.[target.worksite] === 'inactive';
      const name = member ? member.name : (inactive ? '[비활성] ' : '') + (target.worksite || '');
      // Date changes carry two dates for the same target. Use each side's recorded date.
      const date = String(v).match(/(\d{4})[.-](\d{2})[.-](\d{2})(?:\([^)]+\))?$/);
      const display = date ? date.slice(1).join('.') : String(v);
      return (member ? avatar(member, 'hval-avatar') : worksiteIcon) + esc(name) + ' · ' + esc(display);
    }
    const actor = person(e.who);
    const diff = 'before' in e || 'after' in e ? '<div class="hcard-diff">' +
      ['before','after'].map((side,i) => '<div class="hcard-row"><span class="hcard-tag ' + (i?'new':'old') + '">' + (i?'변경':'기존') +
        '</span><span class="hcard-val">' + value(side) + '</span></div>').join('') + '</div>' : '';
    return '<article class="hcard"><time class="hcard-time">' + esc(fmtDateTime(e.d)) + '</time><div class="hcard-script">' +
      esc(title) + '</div><div class="hcard-head">' + avatar(actor,'hcard-avatar') + '<div><div class="hcard-who">' + esc(actor.name) +
      '</div>' + (actor.group ? '<div class="hcard-team">' + esc(actor.group) + '</div>' : '') + '</div></div>' + diff + '</article>';
  }

  let observer;
  let historySelected = false;
  function historyPanelHtml() {
    return sortHtml() + '<div data-history-list></div>';
  }
  function bindHistory(root, asset, context, activityLog, members, me, worksiteIcon) {
    const host = root.querySelector('[data-history-list]');
    if (!host) return;
    const screen = host.closest('.mapp-screen');
    const select = root.querySelector('[data-history-sort]');
    const tabs = root.querySelectorAll('[data-detail-tab]');
    function refresh() {
      observer?.disconnect();
      const entries = activityLog(asset).filter(e => AssetExtra.historyVisible(asset, e))
        .sort((a,b) => (historyOrder === 'asc' ? 1 : -1) * String(a.d).localeCompare(String(b.d)));
      host.innerHTML = '<div class="dtimeline"></div><div class="history-more" aria-hidden="true"></div>';
      const list = host.firstElementChild;
      const sentinel = host.lastElementChild;
      let offset = 0;
      function append() {
        const page = entries.slice(offset, offset + 20);
        list.insertAdjacentHTML('beforeend', page.map(e => historyCard(e, context, members, me, worksiteIcon)).join(''));
        offset += page.length;
        if (offset >= entries.length) sentinel.remove();
      }
      append();
      if (!sentinel.isConnected) return;
      const current = new IntersectionObserver(records => {
        if (!sentinel.isConnected) { current.disconnect(); return; }
        if (records.some(record => record.isIntersecting)) append();
        if (!sentinel.isConnected) current.disconnect();
      }, {root:screen});
      observer = current;
      current.observe(sentinel);
    }
    if (select) select.onchange = () => {
      if (select.value === historyOrder) return;
      historyOrder = select.value;
      if (screen) screen.scrollTop = 0;
      refresh();
    };
    for (const tab of tabs) tab.addEventListener('click', () => {
      historySelected = tab.dataset.detailTab === 'history';
      if (historySelected) refresh();
      else observer?.disconnect();
    });
    if (!tabs.length) refresh();
    else if (historySelected) root.querySelector('[data-detail-tab="history"]').click();
  }

  window.MappAssetDetail = {header, bindHeader, syncHistory, assignmentHeading, targetSegments, targetField, historyPanelHtml, bindHistory};
})();
