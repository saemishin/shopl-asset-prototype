// DC01 — shared employee and leader form behavior. No writes to saved photos until Save.
window.MappAssetForm = (() => {
  const data = window.DATA;
  const featureUnavailable = '자산 관리 기능을 사용할 수 없습니다.';
  const settings = '설정이 변경되었습니다. 잠시 후 다시 시도해주세요.';
  const denied = '자산 관리 권한이 없습니다.';
  const retry = '에러가 발생하였습니다. 잠시 후 다시 시도해보세요.';
  const month = () => MappCalendar.currentMonth;
  const pending = d => d.photos.some(p => p.upload);
  function changeEditCategory(draft, previous, next) {
    draft.untouchedFields ||= new Set();
    for (const {id} of AssetExtra.newlyEnabledFields(previous, next)) {
      draft.untouchedFields.add(id);
      if (AssetExtra.fixed.some(field => field.id === id)) draft[id] = '';
      else draft.extraValues[id] = '';
    }
    draft.category = next.group + '|' + next.sub;
  }
  function effectiveEditDraft(draft, original, category) {
    const result = {...draft, extraValues:{...original.extraValues}};
    for (const {id} of AssetExtra.fields()) {
      const preserve = draft.untouchedFields?.has(id) || !AssetExtra.visible(category, id);
      if (AssetExtra.fixed.some(field => field.id === id)) {
        if (preserve) result[id] = original[id];
      } else if (!preserve && (draft.extraValues[id] || id in original.extraValues)) {
        result.extraValues[id] = draft.extraValues[id] ?? '';
      }
    }
    return result;
  }
  function checkSave(d, category, me) {
    const scenario = d.saveCase;
    delete d.saveCase;
    const a = d.editingId && data.assets.find(item => item.id === d.editingId);
    if (!d.editingId && (!AssetAccess.managed() || scenario === 'manage-lost')) return 'manage-lost';
    if (d.editingId && (!a || a.deleted_at || scenario === 'deleted' || scenario === 'view-lost')) return 'access';
    if (d.editingId && scenario === 'feature-unavailable') return scenario;
    if (!category || scenario === 'category-lost') return 'settings';
    if (a) {
      if (!AssetAccess.canView(a,me)) return 'access';
      if (!AssetAccess.canInfo(a,me) || ['info-lost','disposed'].includes(scenario)) return 'settings';
      if (!AssetAccess.managed() && (d.managedAtOpen || d.category !== a.group+'|'+a.sub || d.product !== a.product || d.assetNo !== a.assetNo)) return 'settings';
    }
    if (scenario === 'error') return 'error';
    if (scenario === 'product-lost' && (!a || d.productId !== a.productId)) return scenario;
    const number = d.assetNo.trim();
    if (number && data.assets.some(x => !x.deleted_at && x.id !== d.editingId && x.assetNo === number)) {
      d.assetNoDupValue = number;
      return 'duplicate';
    }
    return null;
  }
  function blocked({draft,category,me,exit,toast,validate,root}) {
    const problem = checkSave(draft, category, me);
    if (!problem) return false;
    if (problem === 'product-lost') {
      // Preserve the displayed text as the search query, clearing only the invalid selection.
      draft.rejectedProductId = draft.productId;
      draft.productId = null;
      validate();
      toast('저장에 실패했습니다. 다시 시도해 주세요.');
      const input = root.querySelector('[data-add-field="product"]');
      input.scrollIntoView({block:'center',behavior:'instant'});
      requestAnimationFrame(() => { if (input.isConnected) input.focus({preventScroll:true}); });
    } else if (problem === 'duplicate') {
      validate();
      root.querySelector('[data-add-field="assetNo"]').focus();
    } else if (problem === 'feature-unavailable') toast(featureUnavailable);
    else if (problem === 'error') toast(retry);
    else exit(problem);
    return true;
  }
  function tagCheck(state, normalize, exit, toast, validate) {
    const scenario = state.tagSaveCase;
    delete state.tagSaveCase;
    if (!AssetAccess.managed() || scenario === 'manage-lost') { exit('manage-lost'); return false; }
    if (scenario === 'error') { toast(retry); return false; }
    const original = new Set(state.tagManageOriginals);
    const others = new Set(data.tags.filter(name => !original.has(name)).map(normalize));
    if (scenario === 'duplicate') {
      const changed = state.tagManageDraft.find(t => t.orig !== normalize(t.name));
      if (changed) others.add(normalize(changed.name));
    }
    for (const t of state.tagManageDraft) {
      if (others.has(normalize(t.name))) t.conflict = normalize(t.name);
    }
    validate();
    return !state.tagManageDraft.some(t => t.conflict);
  }
  function syncTags(draft, apply) {
    for (const d of [draft,...(draft._categoryDrafts?.values() || [])]) d.labels = apply(d.labels);
  }
  const gear = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M9 5l1-3h4l1 3 2 1 3-.5 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5L2 15l2-2v-2L2 9l2-3.5L7 6z"/></svg>';
  const uploadFailure = '파일 업로드에 실패하였습니다.'; // cm_uploaderror
  // Keep retry and delete independent of the viewer's thumbnail hit area.
  function photoStatus(photo, index) {
    if (!photo.upload) return '';
    if (photo.upload === 'loading') return '<span class="form-photo-status" role="status">업로드 중</span>';
    return '<span class="form-photo-status failed"><button type="button" data-photo-retry="'+index+'" aria-label="사진 '+(index+1)+' 업로드 재시도">'+
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
      '<path d="M20 4v6h-6M20 10A8 8 0 1 0 19 16"/></svg></button></span>';
  }
  function tiles(d) {
    return d.photos.map((p,i) => {
      const primary = d.primaryPhoto === i;
      const preview = p.upload
        ? '<span class="form-photo-preview" aria-hidden="true"></span>'
        : '<button type="button" class="form-photo-preview" data-form-view="'+i+'" aria-label="사진 보기 '+(i+1)+'"></button>';
      return '<div class="mapp-add-photo-tile'+(primary?' primary':'')+'">'+
        preview + (p.upload ? photoStatus(p,i) : primary ? '<span class="form-primary" role="img" aria-label="대표 사진">✓</span>' :
         '<button type="button" data-form-more="'+i+'" aria-label="사진 '+(i+1)+' 더보기">•••</button>')+
        '<button type="button" class="mapp-add-photo-delete" data-add-photo-delete="'+i+'" aria-label="사진 삭제">−</button></div>';
    }).join('');
  }
  // Shared camera/gallery picker. Each screen appends only to its own draft.
  function bindPhotoPicker({input,me,toast,active,hasRoom,onReading,onPhoto}) {
    input.onchange=async()=>{
      const files=Array.from(input.files);input.value='';
      if(!files.length||!active())return;
      onReading(true);
      let oversized=false,invalid=false,overflow=false;
      try{
        for(const file of files){
          if(!hasRoom()){overflow=true;break;}
          if(file.size>20*1024*1024){oversized=true;continue;}
          if(!file.type.startsWith('image/')||file.type==='image/svg+xml'){invalid=true;continue;}
          try{
            const src=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file);});
            const img=new Image();img.src=src;await img.decode();
            if(!active())return;
            const photo={id:window.assetPhotoId(),src,color:'#dde6ef',at:new Date().toLocaleString('sv-SE',{timeZone:'Asia/Seoul'}).slice(0,16),by:me};
            onPhoto(photo);
          }catch{invalid=true;}
        }
      }finally{
        onReading(false);
      }
      if(!active())return;
      if(oversized)toast('20MB가 넘는 파일은 첨부할 수 없습니다.');
      else if(invalid)toast(uploadFailure);
      else if(overflow)toast('사진은 최대 '+window.ASSET_PHOTO_MAX_COUNT+'개까지 등록할 수 있습니다.');
    };
    return key=>{
      if(!active())return;
      input.multiple=key==='gallery';
      if(input.multiple)input.removeAttribute('capture');else input.setAttribute('capture','environment');
      input.click();
    };
  }
  function bindPhotos({root,state,draft,me,avatar,toast,overlay,dropdown,sync,validate}) {
    const tray=root.querySelector('.mapp-add-photos');
    const add=root.querySelector('[data-add-photo]');
    const limit=window.ASSET_PHOTO_MAX_COUNT;
    const warn=()=>toast('사진은 최대 '+limit+'개까지 등록할 수 있습니다.');
    let onPhotoChange;
    function redraw(){
      if(!tray.isConnected)return;
      tray.querySelectorAll('.mapp-add-photo-tile').forEach(x=>x.remove());
      tray.insertAdjacentHTML('afterbegin',tiles(draft));
      bindTiles();
      validate();
      if(!draft.photos.some(p=>p.upload==='failed'))delete draft.failNextRetry;
      onPhotoChange?.();
    }
    function retryPhoto(photo) {
      if(photo?.upload !== 'failed' || !draft.photos.includes(photo))return;
      const fail = !!draft.failNextRetry;
      delete draft.failNextRetry;
      upload(photo,fail);
    }
    function bindTiles(){
      tray.querySelectorAll('[data-photo-retry]').forEach(button=>{
        const photo=draft.photos[Number(button.dataset.photoRetry)];
        button.onclick=()=>retryPhoto(photo);
      });
      tray.querySelectorAll('.form-photo-preview').forEach((button,i)=>{
        const p=draft.photos[i];
        button.style.backgroundColor=p.color || '#e6edf6';
        if (p.src || p.dataUrl || p.url) {
          const image=new Image(); image.src=p.src || p.dataUrl || p.url; image.alt=''; button.append(image);
        }
        if(p.upload)return;
        button.onclick=()=>{
          const ready=draft.photos.filter(item=>!item.upload);
          MappAssetMedia.openViewer({_photos:ready,_primary:ready.indexOf(p)},{me,avatar,overlay,draftOnly:true});
        };
      });
      tray.querySelectorAll('[data-form-more]').forEach(button=>{
        button.onclick=()=>{
          dropdown(button,[{key:'primary',label:'대표 사진으로 지정'}],()=>{
            draft.primaryPhoto=Number(button.dataset.formMore);redraw();
          });
          const menu=document.querySelector('.dropdown-menu:last-child');
          if(!menu)return;
          const anchor=button.getBoundingClientRect(),screen=tray.closest('.mapp-screen').getBoundingClientRect();
          const left=anchor.left+menu.offsetWidth>screen.right?anchor.right-menu.offsetWidth:anchor.left;
          menu.style.left=Math.max(screen.left,left)+'px';
        };
      });
      tray.querySelectorAll('[data-add-photo-delete]').forEach(button=>button.onclick=()=>{
        const i=Number(button.dataset.addPhotoDelete);
        draft.photos.splice(i,1);
        if (i===draft.primaryPhoto) draft.primaryPhoto=0;
        else if(i<draft.primaryPhoto) draft.primaryPhoto--;
        redraw();
      });
    }
    // A subcategory switch can copy a pending photo. Only update drafts that still contain it.
    function finishUpload(id,fail) {
      if(!state.addDraft)return;
      const drafts=[state.addDraft,...(state.addDraft._categoryDrafts?.values() || [])];
      for(const d of drafts)for(const photo of d.photos)if(photo.id===id){
        if(fail)photo.upload='failed';else delete photo.upload;
      }
      if(state.addDraft.photos.some(x=>x.id===id)){
        if(fail)toast(uploadFailure);
        if(tray.isConnected)redraw();
        else if(state.screen==='asset-add')state.refreshPhotos?.();
      }
    }
    function upload(p,fail){
      p.upload='loading';redraw();
      setTimeout(()=>finishUpload(p.id,fail),650);
    }
    state.refreshPhotos=redraw;
    bindTiles();
    const input=document.createElement('input');
    input.type='file';input.hidden=true;input.accept='image/*';input.dataset.formFiles='';
    tray.append(input);
    const pick=bindPhotoPicker({
      input,me,toast,active:()=>tray.isConnected&&state.addDraft===draft,
      hasRoom:()=>draft.photos.length<limit,
      onReading:busy=>{
        add.disabled=busy;
        if(busy)draft.readingFiles=true;else delete draft.readingFiles;
        if(tray.isConnected){validate();onPhotoChange?.();}
      },
      onPhoto:photo=>{
        draft.photos.push(photo);
        upload(photo,!!draft.failNextUpload);
        delete draft.failNextUpload;
      }
    });
    add.onclick=()=>{
      if(draft.photos.length>=limit){warn();return;}
      sync();
      dropdown(add,[{key:'camera',label:'카메라로 촬영하기'},{key:'gallery',label:'갤러리에서 불러오기'}],pick);
    };
    return {retryPhoto, finishUpload, onChange(fn){onPhotoChange=fn;}};
  }
  function photoImage(photo) {
    if (!photo || !photo.src?.startsWith('data:image/')) return '';
    return '<img alt="" src="'+AssetExtra.esc(photo.src)+'">';
  }

  function expiryLabel(value) {
    if (!value) return '선택';
    const date = value.replaceAll('-', '.');
    const [y,m,d] = date.split('.').map(Number);
    const day = new Date(y,m-1,d).getDay();
    return Number.isNaN(day) ? date : `${date}(${'일월화수목금토'[day]})`;
  }
  function bindCategories(root) {
    const input = root.querySelector('[data-add-category-search]');
    if (!input) return;
    const groups = [...root.querySelectorAll('[data-add-category-group]')];
    for (const group of groups) {
      const head = group.querySelector('h2');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.groupToggle = '';
      button.textContent = head.textContent;
      button.setAttribute('aria-expanded','true');
      head.replaceChildren(button);
      button.onclick = () => {
        const closed = group.classList.toggle('is-collapsed');
        button.setAttribute('aria-expanded',String(!closed));
      };
    }
    input.oninput = () => {
      const term = input.value.trim().toLowerCase();
      for (const group of groups) {
        group.classList.remove('is-collapsed');
        group.querySelector('[data-group-toggle]').setAttribute('aria-expanded','true');
        const match = group.dataset.groupName.toLowerCase().includes(term);
        const rows = [...group.querySelectorAll('[data-add-category-pick]')];
        for (const row of rows) row.hidden = !match && !row.dataset.subName.toLowerCase().includes(term);
        group.hidden = rows.every(row=>row.hidden);
      }
      root.querySelector('[data-add-category-empty]').hidden = groups.some(group=>!group.hidden);
    };
  }
  function tagChipsHtml(labels) {
    const esc = window.AssetExtra.esc;
    return labels.map(tag => `<span class="tag-chip">
      <span>${esc(tag)}</span>
      <button type="button" data-add-tag-remove="${esc(tag)}" aria-label="${esc(tag)} 태그 제거">
        <svg aria-hidden="true" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="7" fill="#eee"/>
          <path d="m4.5 4.5 5 5m0-5-5 5" stroke="#999" stroke-width="1.3" stroke-linecap="round"/>
        </svg>
      </button>
    </span>`).join('');
  }
  function bindSearchPopup(input, menu, wrap, dismiss) {
    input.enterKeyHint = 'done';
    input.addEventListener('keydown', event => {
      // Some mobile keyboards send keyCode 229 for the Enter that commits IME text.
      if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229 || menu.hidden) return;
      event.preventDefault();
      input.blur();
    });
    const body = wrap.closest('.mapp-add-body');
    const dismissOutside = event => {
      if (!menu.hidden && !wrap.contains(event.target)) dismiss();
    };
    body.parentElement.addEventListener('pointerdown', dismissOutside, true);
    body.parentElement.addEventListener('focusin', dismissOutside);
    body.addEventListener('scroll', () => { if (!menu.hidden) dismiss(); }, {passive:true});
  }
  function bindProductPopup(input, menu) {
    bindSearchPopup(input, menu, menu.parentElement, () => {
      menu.hidden = true;
      input.blur();
    });
  }
  function bindTagPicker(root, draft, validate) {
    const input = root.querySelector('[data-add-tag-search]');
    if (!input) return;
    const wrap = input.closest('.mapp-add-tag-picker');
    const menu = wrap.querySelector('[data-add-tag-menu]');
    const chips = root.querySelector('[data-add-tag-chips]');
    const limit = window.ASSET_TAG_MAX_COUNT;

    const clear = document.createElement('button');
    clear.type = 'button';
    clear.textContent = '×';
    clear.hidden = true;
    clear.dataset.tagClear = '';
    clear.setAttribute('aria-label', '검색어 지우기');
    input.after(clear);
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '×';
    close.dataset.tagClose = '';
    close.setAttribute('aria-label', '태그 검색 닫기');
    menu.before(close);

    function updateOptions() {
      for (const option of menu.querySelectorAll('[data-add-tag-pick]')) {
        const selected = draft.labels.includes(option.dataset.addTagPick);
        option.setAttribute('aria-pressed', String(selected));
        option.disabled = !selected && draft.labels.length >= limit;
      }
    }
    function toggle(name) {
      if (draft.labels.includes(name)) {
        draft.labels = draft.labels.filter(tag => tag !== name);
      } else if (draft.labels.length < limit) {
        draft.labels.push(name);
      } else {
        return;
      }
      chips.innerHTML = tagChipsHtml(draft.labels);
      updateOptions();
      validate();
    }
    function show() {
      wrap.classList.add('searching');
      clear.hidden = !input.value;
      const term = input.value.trim().toLowerCase();
      const options = data.tags.filter(name => name.toLowerCase().includes(term))
        .sort((a, b) => a.localeCompare(b, 'ko'));
      menu.replaceChildren();
      if (!options.length) menu.innerHTML = '<div class="mapp-add-suggest-empty">결과가 없습니다.</div>';
      for (const name of options) {
        const option = document.createElement('button');
        option.type = 'button';
        const label = document.createElement('span');
        label.textContent = name;
        option.appendChild(label);
        option.dataset.addTagPick = name;
        menu.appendChild(option);
      }
      updateOptions();
      menu.scrollTop = 0;
      menu.hidden = false;
    }
    function dismiss() {
      menu.hidden = true;
      input.blur();
      if (!input.value) wrap.classList.remove('searching');
    }
    function endSearch() {
      input.value = '';
      clear.hidden = true;
      dismiss();
    }
    input.onfocus = input.oninput = show;
    input.onclick = () => { if (menu.hidden) show(); };
    // Keep the search keyboard and list position while tapping successive tags.
    menu.onmousedown = event => { if (event.target.closest('button')) event.preventDefault(); };
    menu.onclick = event => {
      const option = event.target.closest('[data-add-tag-pick]');
      if (option && !option.disabled) toggle(option.dataset.addTagPick);
    };
    chips.onclick = event => {
      const remove = event.target.closest('[data-add-tag-remove]');
      if (remove) toggle(remove.dataset.addTagRemove);
    };
    clear.onclick = () => { input.value = ''; input.focus({preventScroll:true}); show(); };
    close.onclick = endSearch;
    wrap.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.stopPropagation(); endSearch(); }
    });
    bindSearchPopup(input, menu, wrap, dismiss);
  }
  // Only the first category assignment may consume an unedited AI suggestion.
  function matchAi(draft,category) {
    const name=draft.product.trim();
    draft.productId=null;
    delete draft.aiPendingName;
    if (!name) return;
    if (!category) {draft.aiPendingName=name;return;}
    const results=AssetProducts.search(name,category).filter(p=>p.name===name);
    if(results.length===1) {
      draft.productId=results[0].id;
      draft.product=results[0].name;
    }
  }

  function openProducts({draft,category,canView,overlay,categoryHtml,confirmExit,toast,exit,draw}) {
    if(!AssetAccess.managed())return;
    const catalog=window.AssetProducts;
    const esc=window.AssetExtra.esc;
    const root=overlay('mapp-fullpage-back dc01-products',130);
    const q=selector=>root.querySelector(selector);
    let current, original, rows, sequence=0, adding='', conflict=new Map(), simulated='';
    const dirty=()=>catalog.draftChanged(original,rows);
    const inUse=id=>catalog.assetsOf(id).length>0;
    const leave=action=>dirty()?confirmExit(action,true):action();
    const close=()=>{root.remove();window.PrototypeCases?.refresh();};
    function load(cat){
      current=cat;
      original=catalog.list(cat.group,cat.sub).map(p=>({id:p.id,name:p.name}));
      rows=original.map(p=>({...p}));
      adding='';conflict.clear();simulated='';
      render();
    }
    function categoryPicker(){
      const picker=overlay('mapp-fullpage-back',140);
      picker.innerHTML=categoryHtml({});
      bindCategories(picker);
      window.MobileCases?.attach(picker,{id:'product-category',title:'분류 선택',reference:'App(E,L)01 · 15번',sections:[]});
      const dismiss=()=>{picker.remove();window.PrototypeCases?.refresh();};
      picker.querySelector('[data-add-category-close]').onclick=dismiss;
      for(const button of picker.querySelectorAll('[data-add-category-pick]'))button.onclick=()=>{
        const cat=data.categories.find(c=>c.group+'|'+c.sub===button.dataset.addCategoryPick);
        dismiss();
        if(cat&&canView(cat)&&cat!==current)leave(()=>load(cat));
      };
    }
    function validate(){
      const names=rows.map(r=>catalog.normalize(r.name));
      const name=catalog.normalize(adding), duplicate=!!name&&names.includes(name);
      q('[data-pm-input]').setAttribute('aria-invalid',String(duplicate));
      q('[data-pm-add-error]').hidden=!duplicate;
      q('[data-pm-add]').disabled=!name||duplicate;
      let invalid=false;
      root.querySelectorAll('[data-pm-name]').forEach((el,i)=>{
        const value=names[i];
        const repeated=conflict.get(rows[i].id)===value||names.indexOf(value)!==names.lastIndexOf(value);
        const error=!value?'명칭은 필수로 입력해야 합니다.':repeated?'동일한 명칭이 존재합니다.':'';
        el.setAttribute('aria-invalid',String(!!error));
        el.nextElementSibling.textContent=error;
        el.nextElementSibling.hidden=!error;
        if(error)invalid=true;
      });
      q('[data-pm-save]').disabled=invalid||!dirty();
    }
    function render(){
      root.innerHTML=`<div class="mapp-add-category-popup" role="dialog" aria-label="품목 관리" aria-modal="true">
        <div class="mapp-topbar mapp-add-category-head"><span class="mapp-topbar-title">품목 관리</span><button type="button" class="mapp-add-category-close" aria-label="닫기" data-pm-cancel>×</button></div>
        <div class="mapp-add-tag-manage-body">
          <div class="mapp-add-field"><label>소분류</label><button type="button" data-pm-category class="mapp-add-select selected">${esc(current.group)} › ${esc(current.sub)}<span>›</span></button></div>
          <div class="mapp-add-tag-create"><input data-pm-input maxlength="50" aria-label="추가할 품목명" placeholder="입력" value="${esc(adding)}"><button type="button" aria-label="품목 추가" data-pm-add>✓</button></div>
          <p class="field-err" data-pm-add-error hidden>동일한 명칭이 존재합니다.</p>
          <div class="mapp-add-tag-manage-list" data-pm-list>${rows.map(r=>{
            const locked=inUse(r.id);
            return `<div class="mapp-add-tag-manage-row"><div class="tag-manage-name-field"><input data-pm-name="${esc(r.id)}" aria-label="품목명" maxlength="50" value="${esc(r.name)}"><p class="field-err" hidden></p></div>
              <button type="button" data-pm-delete="${esc(r.id)}" aria-label="${esc(r.name)} 삭제" ${locked?'disabled title="등록된 자산이 있어 삭제할 수 없습니다."':''}>×</button></div>`;
          }).join('')||'<p class="mapp-empty">등록된 품목이 없습니다.</p>'}</div>
        </div>
        <div class="mapp-add-foot"><button class="btn primary" type="button" data-pm-save disabled>저장</button></div></div>`;
      q('[data-pm-category]').onclick=categoryPicker;
      q('[data-pm-cancel]').onclick=()=>leave(close);
      q('[data-pm-input]').oninput=e=>{adding=e.target.value;validate();};
      q('[data-pm-add]').onclick=()=>{
        rows.unshift(catalog.createDraftRow(original,rows,adding,()=> 'pm-draft-'+ ++sequence));
        adding='';render();
      };
      root.querySelectorAll('[data-pm-name]').forEach((el,i)=>{
        el.oninput=()=>{rows[i].name=el.value;conflict.delete(rows[i].id);validate();};
      });
      root.querySelectorAll('[data-pm-delete]').forEach((b,i)=>{
        b.onclick=()=>{if(b.disabled)return;conflict.delete(rows[i].id);rows.splice(i,1);render();};
      });
      q('[data-pm-save]').onclick=save;
      validate();
    }
    function save(){
      if(q('[data-pm-save]').disabled)return;
      const test=simulated;simulated='';
      if(!AssetAccess.managed()||test==='permission'){close();exit('manage-lost');return;}
      if(test==='error'){toast(retry);return;}
      if(test==='duplicate'){conflict.set(rows[0].id,catalog.normalize(rows[0].name));validate();return;}
      try {
        catalog.save(current.group,current.sub,original,rows);
      } catch(e) {
        if(e.code==='PERMISSION'){close();exit('manage-lost');return;}
        if(e.code==='DUPLICATE'){
          const row=rows.find(r=>r.id===e.id);
          if(row)conflict.set(row.id,catalog.normalize(row.name));
          validate();return;
        }
        if(e.code==='IN_USE'){
          const row=original.find(r=>r.id===e.id);
          if(row){rows.push({...row});render();}
        }
        toast(['IN_USE','CHANGED','CATEGORY_CHANGED'].includes(e.code)?settings:retry);
        return;
      }
      const selected=draft.productId&&catalog.byId(draft.productId);
      if(draft.productId){
        if(!selected||selected.deleted){draft.productId=null;draft.product='';}
        else draft.product=selected.name;
      }
      close();draw();toast('저장되었습니다.');
    }
    const first=category&&canView(category)?category:data.categories.find(canView);
    if(!first){close();return;}
    load(first);
    window.MobileCases?.attach(root,{id:'dc01-products',title:'품목 관리',reference:'App(E,L)01 · 17번',
      sections:[{title:'품목 저장 시점',items:[
        {id:'pm-restore',label:'저장 전 같은 이름 재추가 · 기존 품목 복원',reference:'17-2·17-4번',run:()=>{
          load(current);
          let saved=original.find(r=>!inUse(r.id));
          if(!saved){
            let name='검토용 품목';
            while(original.some(row=>row.name===name))name+='1';
            saved={id:'pm-example-0',name,example:true};
            original.push(saved);
            rows.push({...saved});
            render();
          }
          const index=rows.findIndex(r=>r.id===saved.id);
          root.querySelectorAll('[data-pm-delete]')[index].click();
          q('[data-pm-input]').value=saved.name;
          q('[data-pm-input]').dispatchEvent(new Event('input'));
          q('[data-pm-add]').click();
        }},
        ...[
          ['duplicate','다른 사용자와 품목명 중복','17-4-2번'],
          ['permission','자산 관리 권한 상실','17-4-5번'],
          ['error','일시 오류 · 재시도','17-4-6번']
        ].map(([key,label,reference])=>({id:'pm-'+key,label,reference,run:()=>{
          load(current);
          let name='추가 품목';
          while(rows.some(r=>r.name===name))name+='1';
          rows.unshift({id:'pm-draft-'+ ++sequence,name});
          simulated=key;
          render();
        }}))
      ]}]
    });
  }

  return {changeEditCategory,effectiveEditDraft,bindPhotoPicker,tagChipsHtml,bindTagPicker,bindProductPopup,bindCategories,openProducts,expiryLabel,matchAi,photoImage,photoStatus,uploadFailure,gear,settings,denied,retry,featureUnavailable,month,pending,blocked,tagCheck,syncTags,tiles,bindPhotos};
})();
