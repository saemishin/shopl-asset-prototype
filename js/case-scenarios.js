/* 현재 페이지/열린 모달에 한정된 디자인 케이스 패널. 다른 화면으로 이동하지 않는다. */
(() => {
  const providers = new Map();
  let panel, body, lastSignature = '', lastContextId = '', scheduled = false;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function source(p,item){
    if(/^(Web|Policy|App)/.test(item.reference))return item.reference;
    const ref=/^(명세|Case|\d)/.test(item.reference)?p.reference.split(' · ')[0]:p.reference;
    return ref+' · '+item.reference;
  }
  function context() {
    const overlays = [...document.querySelectorAll('.modal-back,.asset-memo-back,.asset-memo-discard,.asset-memo-link-back'+(window.MobileCases?',.mapp-sheet-back,.mapp-fullpage-back,.mapp-plan-dialog-back,.mapp-viewer-back,.mapp-ai-back,.mapp-asset-filter':''))].filter(el => el.getClientRects().length);
    const top = overlays.map((el, i) => ({el, i, z:Number(getComputedStyle(el).zIndex)||0})).sort((a,b) => b.z-a.z || b.i-a.i)[0]?.el;
    for (const [id,p] of providers) if (p.root && !p.root.isConnected) providers.delete(id);
    const list = [...providers.values()];
    if (top) return list.find(p => p.root === top) || window.MobileCases?.modal(top) || window.DashboardCases?.modal(top) || {id:'unprepared-modal',title:'현재 열린 모달',reference:'출처 확인 필요',sections:[],summary:'이 모달의 명세 연결을 확인해야 합니다.'};
    return list.find(p => !p.root && p.matches()) || {id:'unprepared-page',title:'현재 화면',reference:'자산 화면 밖',sections:[],summary:'자산 대시보드 화면으로 이동하면 해당 화면의 케이스가 표시됩니다.'};
  }
  function refresh() {
    if (!panel) return;
    const p=context();let sections=typeof p.sections==='function'?p.sections():p.sections;
    const extraCases=!p.root?window.DashboardCases?.extrasFor(p.reference):null;
    if(extraCases?.length)sections=[...sections,{title:'목록 조건',items:extraCases.map(([id,label,reference,run])=>({id,label,reference,run}))}];
    const summary=typeof p.summary==='function'?p.summary():p.summary;
    const signature=JSON.stringify([p.id,p.title,p.reference,p.active,summary,sections.map(s=>[s.title,s.items.map(i=>[i.id,i.disabled])])]);
    if (signature===lastSignature) return;
    const contextChanged=p.id!==lastContextId;
    lastContextId=p.id;lastSignature=signature;
    body.innerHTML=`<div class="case-scenarios-context"><strong>${esc(p.title)}</strong><span>${esc(p.reference)}</span></div><p class="case-scenarios-summary">${esc(summary||'')}</p>${sections.map(s=>`<details open><summary>${esc(s.title)}</summary><div class="case-scenarios-options">${s.items.map(item=>`<button type="button" data-case-id="${esc(item.id)}" aria-pressed="${p.active===item.id}"${item.disabled?' disabled':''}>${esc(item.label)}${item.reference?`<small>${esc(source(p,item))}</small>`:''}</button>`).join('')}</div></details>`).join('')}<p class="case-scenarios-note">현재 페이지의 임시 데이터에만 적용됩니다. 모달은 화면에서 직접 열어주세요. 새로고침하면 원래 데이터로 돌아갑니다.</p>${p.reset?'<button type="button" class="case-scenarios-reset">기본 상태로</button>':''}`;
    if(contextChanged)body.scrollTop=0;
    body.querySelectorAll('[data-case-id]').forEach(button=>button.onclick=()=>{
      const item=sections.flatMap(s=>s.items).find(i=>i.id===button.dataset.caseId);
      if(!item||item.disabled)return;
      p.active=item.id;
      item.run();
      refresh();
    });
    body.querySelector('.case-scenarios-reset')?.addEventListener('click',()=>{p.active='default';p.reset();refresh();});
  }
  function schedule() {
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;refresh();});
  }
  // Exercise the real paste handlers without touching the system clipboard.
  function memoPasteCases(root, reference) {
    function paste(mixed) {
      const field=root.querySelector('[data-memo-content][contenteditable="true"]');
      if(!field)return;
      field.scrollIntoView({block:'center'});
      field.focus();
      const image='<img src="about:blank#memo-image" alt="예시 이미지">';
      const data=new DataTransfer();
      data.setData('text/html',mixed?'<p><strong>인수 시</strong> '+image+'외관 확인</p>':image);
      if(mixed){
        data.setData('text/plain','인수 시 외관 확인');
        const source=field.closest('.asset-memo-editor').previousElementSibling;
        window.AssetMemo.mountTextarea(source).editor.commands.selectAll();
      }
      field.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));
    }
    return [
      ['memo-image-only','이미지만 붙여넣기 · 본문 유지',reference,()=>paste(false)],
      ['memo-mixed','글과 이미지 붙여넣기 · 글과 서식만 반영',reference,()=>paste(true)]
    ];
  }
  // Use real category settings and registered products so the sample can also be saved.
  function categoryRevealPath(current) {
    if (!current) return [];
    const candidates = window.DATA.categories.filter(cat => !cat.deleted && !cat.deleted_at &&
      cat.type === current.type && window.AssetProducts.search('', cat).length);
    for (const from of [current, ...candidates.filter(cat => cat !== current)]) {
      const to = candidates.find(cat => window.AssetExtra.newlyEnabledFields(from, cat).length);
      if (to) return from === current ? [to] : [from, to];
    }
    return [];
  }
  // 자산 연결 폼에서 선택한 케이스는 다음 [저장] 한 번에만 적용한다.
  function linkChanges(asset, seed, ref, scoped = false, allowFresh = false) {
    const links = window.AssetLinks;
    let pending = null;
    // A fixture local to the prototype. Keep actual asset IDs and assignments intact.
    const prefix = 'CASE-CAP-' + asset.id + '-';
    function example(key, product, assigned = true) {
      const id = prefix + key, existing = window.DATA.assets.find(b => b.id === id);
      if (existing) return existing;
      const b = {...JSON.parse(JSON.stringify(asset)), id, assetNo: id, product,
        status: assigned ? 'assigned' : 'stock', _activityLog: []};
      if (!assigned) b.assignments = [];
      window.DATA.assets.push(b);
      return b;
    }
    function stageLimit() {
      const extra = window.DATA.assets.find(b => b.id === prefix + 'other');
      if (extra && links.linked(asset.id, extra.id)) links.remove(asset, extra);
      const slots = links.MAX - links.count(asset.id);
      for (let i = 0; i < slots - 2; i++) links.add(asset, example(i, '연결 예시 ' + (i+1)));
      pending = 'limit';
      seed({same: example('same', '배정 중인 모니터'), fresh: example('fresh', '새로 배정할 충전기', false)});
    }
    function stage(action) {
      pending = action;
      seed();
    }
    return {
      cases: [
        ...(allowFresh && links.count(asset.id) <= links.MAX - 2
          ? [['link-limit-changed', '저장 직전 연결 48→49개 · 선택 2개 유지', ref + '-2', stageLimit]] : []),
        ['link-move', '저장 직전 다른 대상에게 이동', ref + (scoped ? '-4' : '-2'), () => stage('move')],
        ['link-return', '저장 직전 반납', ref + '-4', () => stage('return')],
        ['link-renew', '저장 직전 같은 대상에게 재배정', ref + '-2', () => stage('renew')]
      ],
      reset() { pending = null; },
      beforeSave() {
        const action = pending;
        pending = null;
        if (!action || !links.targetKey(asset)) return;
        if (action === 'limit') {
          links.add(asset, example('other', '다른 관리자가 연결한 자산'));
          return;
        }
        const old = asset.assignments[0];
        if (action === 'return') {
          asset.assignments = [];
          if (asset.status === 'assigned') asset.status = 'stock';
        } else {
          const other = window.DATA.assets.find(b => links.targetKey(b) && links.targetKey(b) !== links.targetKey(asset));
          if (action === 'move' && !other) return;
          asset.assignments = [{...(action === 'move' ? other.assignments[0] : old)}];
        }
        for (const b of links.partners(asset.id)) {
          if (!links.targetKey(asset) || links.targetKey(asset) !== links.targetKey(b)) links.remove(asset,b);
        }
      }
    };
  }
  window.PrototypeCases={
    linkChanges,
    categoryRevealPath, memoPasteCases,
    register(p){providers.set(p.id,p);schedule();},
    refresh:schedule,
    fixture(p){const items=p.cases.map(([id,label,reference,run])=>({id,label,reference,run}));p.sections=p.groups?p.groups.map(([title,ids])=>({title,items:items.filter(x=>ids.includes(x.id))})):[{title:'표현 케이스',items}];p.matches ||= ()=>false;this.register(p);return p;}
  };
  function mount(){
    panel=document.createElement('aside');panel.id='case-scenarios';panel.className='case-scenarios';panel.setAttribute('aria-label','케이스 시나리오');
    panel.innerHTML='<header><strong>케이스 시나리오</strong><div class="case-scenarios-header-actions"><button type="button" data-panel-side aria-label="케이스 패널 위치 전환">⇄</button><button type="button" data-panel-toggle aria-label="케이스 시나리오 접기" aria-expanded="true">−</button></div></header><div class="case-scenarios-body"></div>';
    document.body.appendChild(panel);body=panel.querySelector('.case-scenarios-body');
    const toggle=panel.querySelector('[data-panel-toggle]');
    panel.querySelector('[data-panel-side]').onclick=()=>{const left=panel.dataset.side!=='left';panel.dataset.side=left?'left':'right';panel.style.left=left?'16px':'';panel.style.right=left?'auto':'';};
    toggle.onclick=()=>{body.hidden=!body.hidden;toggle.textContent=body.hidden?'+':'−';toggle.setAttribute('aria-expanded',String(!body.hidden));toggle.setAttribute('aria-label',body.hidden?'케이스 시나리오 펼치기':'케이스 시나리오 접기');};
    new MutationObserver(records=>{
      if(records.some(r=>!panel.contains(r.target)&&!r.target.closest?.('#prototype-qa')))schedule();
    }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','aria-current']});
    refresh();
  }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',mount,{once:true}):mount();
})();
