// 공통14: 자산 선택. Web11 5-2는 같은 선택 로직을 쓰는 별도의 단일 목록이다.
(() => {
  const esc = value => window.AssetExtra.esc(value);
  const eligible = a => !!a && !a.deleted_at && a.status === 'stock' && !(a.assignments || []).length && window.AssetAccess.canView(a) && window.AssetAccess.canState(a);
  const thumb = a => {
    const photos = window.assetPhotos(a), photo = photos[a._primary || 0] || photos[0];
    const image = photo?.src ? `<img src="${esc(photo.src)}" alt="">` : '';
    const tint = !image && photo?.color ? ` style="background:${esc(photo.color)}"` : '';
    return `<span class="thumb${tint ? '' : ' empty'}"${tint} aria-hidden="true">${image}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 15 5-4 4 3 4-4 5 4"/></svg></span>`;
  };
  function open({assignedOnly = false, initial = [], excludeIds = [], maxSelection = Infinity, candidateFilter = eligible, showCategory = true, assignmentBadge = null, onApply}) {
    const selection = new Map(initial.map(a => [a.id, a])), initialCount = selection.size;
    const excluded = new Set(excludeIds), selector = document.createElement('div');
    const limited = Number.isFinite(maxSelection);
    let query = '', categoryScope = [], reviewEmpty = false;
    selector.className = 'modal-back';
    selector.style.zIndex = 350;
    const title = assignedOnly ? '배정된 자산 선택' : '자산 선택';
    const limit = !assignedOnly && limited ? `<span class="stock-limit" data-stock-limit><svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><path d="M10 6v5m0 2v1"/></svg>최대 ${maxSelection}개</span>` : '';
    const categoryBar = assignedOnly || !showCategory ? '' : `<div class="stock-filters">
      <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M3 5h2m4 0h8M3 10h8m4 0h2M3 15h2m4 0h8"/><circle cx="7" cy="5" r="2"/><circle cx="13" cy="10" r="2"/><circle cx="7" cy="15" r="2"/></svg>
      <button type="button" class="btn" data-stock-category>분류<span data-stock-scope-label></span></button>
    </div>`;
    const search = `<input type="text" class="picker-search" placeholder="${assignedOnly ? '품목명 또는 고유관리번호' : '품목명/고유관리번호'}" aria-label="품목명 또는 고유관리번호 검색" data-stock-search>`;
    const tools = assignedOnly ? `<div class="link-select-tools">${search}</div>` : `
      <div class="link-select-pane-head">전체 <b data-stock-total>0</b></div>
      <div class="link-select-tools">
        <div class="asset-picker-query"><svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="6.8"/><path d="m14 14 4 4"/></svg>${search}</div>
        <label class="stock-all"><input type="checkbox" data-stock-all>전체 선택</label>
      </div>`;
    const selectedPane = assignedOnly ? '' : `<section class="link-select-pane">
      <div class="link-select-pane-head">선택됨 <b data-stock-count>0</b></div>
      <div class="link-list link-select-scroll" data-stock-selected></div>
    </section>`;
    selector.innerHTML = `<div class="modal link-select-modal ${assignedOnly ? 'assigned-asset-picker' : 'asset-multi-picker'}" role="dialog" aria-modal="true" aria-label="${title}">
      <h3>${title}${limit}</h3>
      <div class="body">${categoryBar}<div class="link-select-columns">
        <section class="link-select-pane">${tools}<div class="link-list link-select-scroll" data-stock-results></div></section>
        ${selectedPane}
      </div></div>
      <div class="foot"><button type="button" class="btn" data-stock-cancel>취소</button><button type="button" class="btn primary" data-stock-apply>적용</button></div>
    </div>`;
    document.body.appendChild(selector);
    const find = key => selector.querySelector(`[data-stock-${key}]`);
    const results = find('results'), selected = find('selected'), category = find('category');
    const all = find('all'), input = find('search'), apply = find('apply');
    selector.addEventListener('error', e => {
      if (e.target.matches?.('.thumb img')) e.target.remove();
    }, true);
    const candidates = () => window.DATA.assets.filter(a => !excluded.has(a.id) && candidateFilter(a))
      .sort((a,b) => a.product.localeCompare(b.product,'ko') || String(a.assetNo).localeCompare(String(b.assetNo)));
    const assetInfo = a => {
      const badge = assignmentBadge?.(a);
      return `${thumb(a)}<span class="link-row-main"><span class="link-row-name">${esc(a.product)}</span><span class="link-row-no">${esc(a.assetNo)}</span></span>${badge ? `<span class="badge ${esc(badge.className)}">${esc(badge.label)}</span>` : ''}`;
    };
    const draw = () => {
      const rows = reviewEmpty ? [] : candidates().filter(a =>
        (!query || [a.product,a.assetNo].some(v => String(v || '').toLowerCase().includes(query))) &&
        (!categoryScope.length || categoryScope.includes(`${a.group}/${a.sub}`)));
      if (category) {
        const summary = categoryScope.length ? categoryScope[0].split('/').slice(1).join('/') + (categoryScope.length > 1 ? ` +${categoryScope.length - 1}` : '') : '';
        find('scope-label').textContent = summary;
        category.setAttribute('aria-label', `분류 ${summary || '전체'}`);
        category.classList.toggle('filtered', !!summary);
      }
      if (all) {
        find('total').textContent = rows.length;
        find('count').textContent = selection.size;
        // 검색 밖 선택도 상한에 포함하되, 이미 선택한 행을 두 번 세지 않는다.
        const missing = rows.filter(a => !selection.has(a.id));
        const checked = rows.length > 0 && !missing.length;
        all.checked = checked;
        all.indeterminate = !checked && missing.length < rows.length;
        all.disabled = !rows.length || (!checked && selection.size + missing.length > maxSelection);
        all.onchange = () => {
          if (all.disabled) return;
          if (checked) rows.forEach(a => selection.delete(a.id));
          else missing.forEach(a => selection.set(a.id, a));
          draw();
        };
      }
      const scroll = results.scrollTop, pickedScroll = selected?.scrollTop;
      results.innerHTML = rows.length ? rows.map(a => `<label class="link-cand${selection.has(a.id) ? ' on' : ''}"><input type="checkbox" data-pick="${esc(a.id)}"${selection.has(a.id) ? ' checked' : selection.size >= maxSelection ? ' disabled' : ''}>${assetInfo(a)}</label>`).join('') : `<p class="muted link-empty">${query || categoryScope.length ? '결과가 없습니다.' : '표시할 목록이 없습니다.'}</p>`;
      results.scrollTop = scroll;
      if (selected) {
        selected.innerHTML = selection.size ? [...selection.values()].map(a => `<div class="link-selected-row">${assetInfo(a)}<button type="button" class="link-selected-remove" data-stock-remove="${esc(a.id)}" aria-label="${esc(a.product)} ${esc(a.assetNo)} 선택 해제">×</button></div>`).join('') : '<p class="muted link-empty">선택된 자산이 없습니다.</p>';
        selected.scrollTop = pickedScroll;
      }
      apply.disabled = selection.size > maxSelection || (!selection.size && !initialCount);
    };
    results.onchange = e => {
      const c = e.target.closest('[data-pick]');
      if (!c) return;
      const a = window.DATA.assets.find(a => a.id === c.dataset.pick);
      if (a && c.checked && selection.size < maxSelection) selection.set(a.id,a);
      else if (a && !c.checked) selection.delete(a.id);
      draw();
    };
    if (selected) selected.onclick = e => {
      const b = e.target.closest('[data-stock-remove]');
      if (b) { selection.delete(b.dataset.stockRemove); draw(); }
    };
    input.oninput = () => { query = input.value.trim().toLowerCase(); results.scrollTop = 0; draw(); };
    if (category) category.onclick = () => {
      const categories = window.DATA.categories.filter(c => {
        const a = {group:c.group, sub:c.sub, status:'stock'};
        return window.AssetAccess.canView(a) && window.AssetAccess.canState(a);
      });
      window.openAssetCategoryScopeModal({categories, selected:categoryScope, onApply:values => {
        categoryScope = values;
        results.scrollTop = 0;
        draw();
      }});
    };
    find('cancel').onclick = () => selector.remove();
    apply.onclick = () => { if (!apply.disabled) { selector.remove(); onApply([...selection.values()]); } };

    const preview = (items, {empty = false, term = ''} = {}) => {
      reviewEmpty = empty;
      input.value = query = term;
      categoryScope = [];
      selection.clear();
      items.forEach(a => selection.set(a.id,a));
      results.scrollTop = 0;
      if (selected) selected.scrollTop = 0;
      draw();
    };
    const sampleSize = Math.min(candidates().length, limited ? maxSelection : 3);
    const cases = [
      ['asset-none','선택된 자산 없음',assignedOnly ? '5-2번' : '4·6번',()=>preview([])],
      ['asset-empty','후보 자산 없음',assignedOnly ? '5-2번' : '3-1번',()=>preview([], {empty:true})]
    ];
    if (sampleSize) {
      cases.push(['asset-full',limited && sampleSize === maxSelection ? '선택 상한 도달' : `자산 ${sampleSize}개 선택 예시`,assignedOnly ? '5-2번' : '3·4번',()=>preview(candidates().slice(0,sampleSize))]);
      if (all) cases.push(['asset-no-results','검색 결과 없음 · 기존 선택 유지','3-3·4·6번',()=>preview(selection.size ? [...selection.values()] : candidates().slice(0,1),{term:'검색결과없음-0000'})]);
    }
    // 공통14의 전체 선택은 후보 행이 아니다. 패널도 현재 결과와 상한을 기준으로 조작한다.
    const pickerCases = () => {
      const options = [['search-clear','검색어 없음','2번',()=>{ reviewEmpty = false; input.value = ''; input.oninput(); }]];
      if (candidates().length) options.push(['search-hit','일부 검색 결과','2·3번',()=>{
        const term = String(candidates()[0].assetNo).toLowerCase();
        preview([...selection.values()], {term});
      }]);
      const first = results.querySelector('[data-pick]:enabled:not(:checked)');
      if (first) options.push(['selection-one','후보 한 개 선택','3번',()=>results.querySelector('[data-pick]:enabled:not(:checked)')?.click()]);
      if (!all.disabled && !all.checked) options.push(['selection-all','현재 결과 전체 선택','3·4번',()=>all.click()]);
      if (all.checked || all.indeterminate) options.push(['selection-none','현재 목록 선택 해제','3·4번',()=>{
        results.querySelectorAll('[data-pick]:checked').forEach(c => selection.delete(c.dataset.pick));
        draw();
      }]);
      options.push(['search-empty','검색 결과 없음','2·3-3번',()=>{
        reviewEmpty = false; input.value = '일치하는 결과 없음 999'; input.oninput();
      }]);
      return [...options, ...cases];
    };
    window.DashboardCases?.attach(selector,{
      reference:assignedOnly ? 'Web11 · 5-2번' : 'Web 공통14', reset:()=>preview(initial),
      handlesSearch:!!all, handlesSelection:!!all, cases:all ? pickerCases : cases
    });
    draw();
    input.focus();
    return selector;
  }
  window.AssetPicker = {open, eligible, thumb};
})();
