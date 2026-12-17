// Company product administration, scoped to a single subcategory.
(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const REMOVE = '<svg aria-hidden="true" viewBox="0 0 20 20"><circle fill="currentColor" cx="10" cy="10" r="8"/><path d="M7 7l6 6m0-6l-6 6" stroke="white" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const DUPLICATE = '동일한 명칭이 존재합니다.';
  function toast(text) {
    const node=document.createElement('div');
    node.className='product-manage-toast';
    node.textContent=text;
    document.body.appendChild(node);
    setTimeout(()=>node.remove(),1800);
  }
  window.openAssetProductManageModal = function(onSaved, initialCategory, onPermissionLost=onSaved) {
    if (!window.hasPrototypeAssetManagePermission()) return;
    const catalog=window.AssetProducts;
    const availableCategories = window.DATA.categories.filter(c => window.AssetAccess.canView(c));
    const firstCategory = availableCategories[0] || null;
    const seedCategory = availableCategories.find(c => c.group === initialCategory?.group && c.sub === initialCategory?.sub) || firstCategory;
    let category, original=[],draft=[],serial=0,simulateLoss=false;
    const serverDuplicates=new Set();
    const back=document.createElement('div');
    back.className='modal-back';
    back.dataset.productManage='';
    back.innerHTML=`
      <div class="modal sm tag-manager product-manager" role="dialog" aria-modal="true" aria-label="품목 관리">
        <h3>품목 관리</h3>
        <div class="body">
          <p class="tpl-manage-desc">소분류별 품목을 추가하고 관리합니다.</p>
          <div class="field product-manage-category"><label>소분류</label><button type="button" class="perm-target-btn" data-pm-category></button></div>
          <div class="tag-manage-add">
            <input type="text" class="cat-manage-input" data-pm-input placeholder="품목 입력" maxlength="50" aria-label="추가할 품목명" aria-describedby="pm-add-error">
            <button type="button" aria-label="품목 추가" data-pm-add disabled>
              <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M3 10h14M10 3v14" stroke="currentColor" stroke-width="1.8"/></svg>
            </button>
          </div>
          <p class="field-err" id="pm-add-error" data-pm-add-error hidden>${DUPLICATE}</p>
        </div>
        <div class="tag-manage-list" data-pm-list></div>
        <div class="foot"><button type="button" class="btn" data-pm-cancel>취소</button><button type="button" class="btn primary" data-pm-save disabled>저장</button></div>
      </div>
      <span class="tm-tooltip" role="tooltip" id="pm-delete-tip" hidden>등록된 자산이 있어 삭제할 수 없습니다.</span>`;
    document.body.appendChild(back);
    const input=back.querySelector('[data-pm-input]'),add=back.querySelector('[data-pm-add]'),save=back.querySelector('[data-pm-save]'),list=back.querySelector('[data-pm-list]'),field=back.querySelector('[data-pm-category]');
    const tip=back.querySelector('#pm-delete-tip');
    const dirty=()=>catalog.draftChanged(original,draft);
    function showTip(e) {
      const target=e.target.closest('.product-delete-wrap[tabindex]');
      if(!target) return;
      const r=target.getBoundingClientRect();
      tip.hidden=false;
      tip.style.left=Math.max(4,r.right-tip.offsetWidth)+'px';
      tip.style.top=(r.bottom+tip.offsetHeight+6<innerHeight?r.bottom+6:r.top-tip.offsetHeight-6)+'px';
    }
    for(const type of ['mouseover','focusin']) list.addEventListener(type,showTip);
    for(const type of ['mouseout','focusout','scroll','click']) list.addEventListener(type,()=>tip.hidden=true);
    function validate() {
      const counts=new Map();
      const names=draft.map(row=>catalog.normalize(row.name));
      for(const name of names) counts.set(name,(counts.get(name)||0)+1);
      const q=catalog.normalize(input.value),addDup=!!q&&counts.has(q);
      input.disabled=!category;
      add.disabled=!category||!q||addDup;
      input.classList.toggle('has-err',addDup);
      input.setAttribute('aria-invalid',String(addDup));
      back.querySelector('[data-pm-add-error]').hidden=!addDup;
      let invalid=false;
      list.querySelectorAll('[data-pm-name]').forEach((el,i)=>{
        const name=names[i],conflict=counts.get(name)>1||serverDuplicates.has(draft[i].id);
        const error=!name?'명칭은 필수로 입력해야 합니다.':conflict?DUPLICATE:'';
        el.classList.toggle('has-err',!!error);
        el.setAttribute('aria-invalid',String(!!error));
        el.nextElementSibling.hidden=!error;
        el.nextElementSibling.textContent=error;
        if(error)invalid=true;
      });
      save.disabled=!category||invalid||!dirty();
    }
    function draw() {
      tip.hidden=true;
      field.innerHTML=category?`<span>${esc(category.group)} › ${esc(category.sub)}</span><span>›</span>`:'<span class="muted">선택</span><span>›</span>';
      if (!category) {
        list.innerHTML = '<p class="tag-manage-empty">선택할 수 있는 소분류가 없습니다.</p>';
        validate();
        return;
      }
      list.innerHTML=draft.length?draft.map((p,i)=>{
        const locked=catalog.assetsOf(p.id).length>0;
        return `<div class="cat-manage-row">
          <div class="tag-manage-name-field">
            <input type="text" class="cat-manage-name-input" data-pm-name="${esc(p.id)}" value="${esc(p.name)}" maxlength="50" aria-label="품목명" aria-describedby="pm-err-${i}">
            <p class="field-err" id="pm-err-${i}" hidden></p>
          </div>
          <div class="cat-manage-row-acts"><span class="product-delete-wrap"${locked?' tabindex="0" aria-describedby="pm-delete-tip"':''}>
            <button type="button" class="cat-manage-icon" data-pm-delete="${esc(p.id)}" aria-label="${esc(p.name)} 삭제"${locked?' disabled':''}>${REMOVE}</button>
          </span></div>
        </div>`;
      }).join(''):'<p class="tag-manage-empty">등록된 품목이 없습니다.</p>';
      list.querySelectorAll('[data-pm-name]').forEach((el,i)=>el.oninput=()=>{
        draft[i].name=el.value;
        el.closest('.cat-manage-row').querySelector('button').setAttribute('aria-label',el.value+' 삭제');
        serverDuplicates.delete(draft[i].id);
        validate();
      });
      list.querySelectorAll('[data-pm-delete]').forEach(button=>button.onclick=()=>{
        if(button.disabled||catalog.assetsOf(button.dataset.pmDelete).length)return;
        draft=draft.filter(p=>p.id!==button.dataset.pmDelete);
        serverDuplicates.delete(button.dataset.pmDelete);
        draw();
      });
      validate();
    }
    function load(next, rows) {
      category=next;
      original=rows??(next?catalog.list(next.group,next.sub).map(({id,name})=>({id,name})):[]);
      draft=original.map(p=>({...p}));
      serverDuplicates.clear();
      simulateLoss=false;
      input.value='';
      list.scrollTop=0;
      draw();
    }
    field.onclick=()=>{
      window.openAssetCategoryPickModal(availableCategories,category?`${category.group}|${category.sub}`:null,value=>{
        const next=availableCategories.find(c=>`${c.group}|${c.sub}`===value);
        if(!next||next===category)return;
        dirty() ? window.confirmAssetExit("edit", () => load(next)) : load(next);
      });
      const picker=document.querySelector('.modal-back:last-child');if(picker)picker.style.zIndex=390;
    };
    function addRow(){
      if(add.disabled)return;
      draft.unshift(catalog.createDraftRow(original,draft,input.value,()=>`draft-${++serial}`));
      input.value='';
      draw();
      list.scrollTop=0;
    }
    input.oninput=validate;
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();addRow();}};
    add.onclick=addRow;
    back.querySelector('[data-pm-cancel]').onclick=()=>dirty() ? window.confirmAssetExit("edit", () => back.remove()) : back.remove();
    save.onclick=()=>{
      validate();
      if(save.disabled)return;
      if(simulateLoss)window.DashboardCases.access('view');
      try {
        catalog.save(category.group,category.sub,original,draft);
      } catch(e) {
        if(e.code==='PERMISSION'){back.remove();toast('자산 관리 권한이 없습니다.');onPermissionLost?.();return;}
        if(e.code==='DUPLICATE'){serverDuplicates.add(e.id);validate();return;}
        if(e.code==='IN_USE'){
          const p=original.find(p=>p.id===e.id);
          if(p&&!draft.some(x=>x.id===p.id))draft.push({...p});
          draw();
        }
        toast(['IN_USE','CATEGORY_CHANGED','CHANGED'].includes(e.code)?'설정이 변경되었습니다. 잠시 후 다시 시도해주세요.':'에러가 발생하였습니다. 잠시 후 다시 시도해보세요.');
        return;
      }
      back.remove();
      toast('저장되었습니다.');
      onSaved?.();
    };
    load(seedCategory);
    if(window.DashboardCases){
      function samples(count) {
        const names=new Set(original.map(row=>row.name));
        let number=0;
        return Array.from({length:count},(_,i)=>{
          let name;
          do {name='검토용 품목 '+String(++number).padStart(2,'0');} while(names.has(name));
          return {id:'pm-example-'+i,name,example:true};
        });
      }
      function emptyCategory(){
        const products=catalog.all();
        return availableCategories.find(c=>!products.some(p=>p.group===c.group&&p.sub===c.sub))||seedCategory;
      }
      function reset(id) {
        load(seedCategory);
        if(!category)return;
        const min=id==='product-rename-duplicate'?2:['product-required','product-duplicate'].includes(id)?1:0;
        if(original.length<min)load(category,[...original,...samples(min-original.length)]);
      }
      function unused() {
        if(!category)return;
        if(!original.some(p=>!catalog.assetsOf(p.id).length))load(category,[...original,...samples(1)].sort((a,b)=>a.name.localeCompare(b.name,'ko')));
      }
      window.DashboardCases.attach(back,{reference:'Web 공통17',reset,resetBeforeCase:true,cases:[
        ['product-category-first','사전 선택 없음 · 첫 소분류','1·3번',()=>load(firstCategory)],
        ['product-category-none','선택 가능한 소분류 없음','1·3번',()=>load(null)],
        ['product-list-empty','처음부터 등록된 품목 없음','3-2번',()=>load(emptyCategory(),[])],
        ['product-unused','삭제 가능한 0건 품목','3-1-2번',unused],
        ['product-delete-last','마지막 품목 삭제 · 저장 가능','3-2·5번',()=>{
          load(emptyCategory(),samples(1));
          list.querySelector('[data-pm-delete]')?.click();
        }],
        ['product-restore','저장 전 같은 이름 재추가 · 기존 품목 복원','2·3-1·5번',()=>{
          unused();
          const button=list.querySelector('[data-pm-delete]:enabled');
          if(!button)return;
          const row=original.find(p=>p.id===button.dataset.pmDelete);
          button.click();
          window.DashboardCases.input(back,'[data-pm-input]',row.name);
          add.click();
        }],
        ['product-long','품목이 많은 경우 · 목록만 스크롤','3번',()=>load(seedCategory,samples(40))],
        ['product-permission','저장 시 자산 관리 권한 상실','5-5번',()=>{
          let name='권한 확인용 품목';
          while(draft.some(p=>p.name===name))name+='1';
          window.DashboardCases.input(back,'[data-pm-input]',name);
          add.click();
          simulateLoss=true;
        }]
      ]});
    }
    return back;
  };
})();
