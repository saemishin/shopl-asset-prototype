/* 앱 리더·직원 디자인 검토용. 일시 오류와 기능 사용 불가를 구분해 상세 진입·재조회·수정 실패를 확인한다. */
(() => {
  const D=window.DATA, clone=x=>JSON.parse(JSON.stringify(x)), attached=new WeakMap(), activeByRoot=new WeakMap();
  const baseline=clone({assets:D.assets,categories:D.categories,emptyGroups:D.emptyGroups,links:D.links,tags:D.tags,extraFields:D.extraFields});
  const demoUploader='김하나';
  const initialProfiles=clone(D.historyProfiles), initialStatuses=clone(D.targetStatuses);
  const originalManage=window.hasPrototypeAssetManagePermission;
  const api=window.MobileCases={plan:null,featureUse:null,managed:null};
  window.hasPrototypeAssetManagePermission=()=>api.managed===null?originalManage():api.managed;
  const item=(id,label,reference,run,disabled=false)=>({id,label,reference,run,disabled});
  const group=(title,items)=>({title,items});
  const setInput=(root,selector,value)=>{
    const input=root.querySelector(selector);if(!input||input.disabled||input.readOnly)return;
    input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
  };
  function restoreEntry(current, initial, key) {
    if (Object.prototype.hasOwnProperty.call(initial, key)) current[key] = clone(initial[key]);
    else delete current[key];
  }
  function restore() {
    for (const [key, value] of Object.entries(baseline)) {
      if (Array.isArray(D[key])) D[key].splice(0, D[key].length, ...clone(value));
    }
    for (const name of [demoUploader, '오세훈']) {
      restoreEntry(D.historyProfiles, initialProfiles, name);
      restoreEntry(D.targetStatuses.employee, initialStatuses.employee, name);
    }
    restoreEntry(D.targetStatuses.worksite, initialStatuses.worksite, '강남점');
    api.plan = api.featureUse = api.managed = null;
  }
  api.attach=(root,provider)=>{attached.set(root,provider);window.PrototypeCases?.refresh();};
  api.fixture=(root,title,reference,cases,reset)=>api.attach(root,{id:'mobile-'+title,title,reference,sections:[group('표현 케이스',cases.map(c=>item(...c)))],reset});
  api.memberPicker=(root,run)=>api.fixture(root,'구성원 선택',common(3),[
    ['member-filters','필터 적용 · 그룹 2개와 근무지','1-1·1-2번',()=>run('filter')],
    ['member-grade-off','등급 미사용','1-1번',()=>run('grade-off')],
    ['member-twins','동명이인 · 김다은','2·3번',()=>run('twins')],
    ['member-pages','20명씩 추가 조회','3번',()=>run('')],
    ['member-scope','조회 범위 · 개발팀','3번',()=>run('scope')],
    ['member-account','미가입 장민호 · 계정 탈퇴 임하늘','3번',()=>run('accounts')],
    ['member-roles','관리자·리더 배지','3번',()=>run('roles')],
    ['member-unregistered','등록된 구성원 없음','Case 3-1',()=>run('unregistered')],
    ['member-excluded','제외 조건 적용 후 후보 없음','Case 3-2',()=>run('excluded')],
    ['member-expire','다음 선택 직전 조회 범위 축소 · 남은 후보 0명','3번 · Case 3-2',()=>run('selection-lost')],
    ['member-noresult','검색 결과 없음','Case 3-2',()=>run('search')]
  ],()=>run(''));
  api.worksitePicker=(root,run)=>api.fixture(root,'근무지 선택',common(4),[
    ['ws-filter','필터 적용 · 도시 2개와 도·근무지 그룹','1-1·1-2번',()=>run('filter')],
    ['ws-region-off','근무지 그룹 미사용','1-1번',()=>run('region-off')],
    ['ws-detail','상세주소 검색 · 기획동','2번',()=>run('detail')],
    ['ws-android','Android · 최근 즐겨찾기와 상세주소','3번',()=>run('android')],
    ['ws-ios','iOS · 즐겨찾기 내 거리순과 기본 주소','3번',()=>run('ios')],
    ['ws-no-location','현재 위치 없음 · 거리 생략','3번',()=>run('no-location')],
    ['ws-twins','같은 이름 · 본사 두 곳','3번',()=>run('twins')],
    ['ws-pages','20곳씩 추가 조회','3번',()=>run('pages')],
    ['ws-scope','조회 범위 · 강남구만','3번',()=>run('scope')],
    ['ws-unregistered','등록된 근무지 없음','Case 3-1',()=>run('unregistered')],
    ['ws-excluded','제외 조건 적용 후 후보 없음','Case 3-2',()=>run('excluded')],
    ['ws-noresult','검색 결과 없음','Case 3-2',()=>run('search')]
  ],()=>run(''));
  api.calendar=(root,{title,monthly,limited,choose,today,currentMonth,reset,week,jump,min,beforeMin})=>{
    const rows=[['date-empty','선택 전 · 확인 비활성','3·5번',()=>choose('')]];
    if (monthly) {
      rows.push(['month-picked','현재 연월 선택','2·3·5번',()=>choose(currentMonth)],
        ['month-limit','다음 해·미래 월 비활성','2-1·2-2번',()=>choose('')]);
    } else {
      rows.push(['date-picked','오늘 날짜 선택','1-2·3번',()=>choose(today)],
        ['date-jump','연·월 이동','1-1번',jump],
        ['date-monday','월요일 시작','1-2번',()=>week(1)],
        ['date-sunday','일요일 시작','1-2번',()=>week(0)]);
      if(min)rows.push(['date-min','배정일 시작일 선택','1-2·5번',()=>choose(min)],
        ['date-before-min','시작일 이전 달 · 선택 불가','1-2·5번',beforeMin]);
      if(limited)rows.push(['date-future','미래 날짜 비활성','1-2번',()=>choose('')]);
      else rows.push(['date-expiry-future','미래 유효기한 선택','1-2·3번',()=>choose('2027-03-10')]);
    }
    api.fixture(root,title+' 선택',common(2)+' · Case '+(monthly?'2':'1'),rows,reset);
  };
  const ref=(mode,n)=>`App(${mode==='leader'?'L':'E'})${String(n).padStart(2,'0')}`;
  const common=n=>`App 공통${String(n).padStart(2,'0')}`;
  const shared=n=>`App(E,L)${String(n).padStart(2,'0')}`;
  api.bind=({mode,state,draw,toast,me,setDirectory,directoryTarget,worksites,worksitePhotos})=>{
    const defaultWorksitePhotos = {...worksitePhotos};
    let originalHistoryTarget;
    const detailError=()=>toast('에러가 발생하였습니다. 잠시 후 다시 시도해보세요.');
    // 목록에서 다음 상세 진입 한 번만 실패시킨다. 목록을 다시 그리지 않아 검색 조건과 스크롤이 유지된다.
    const initialFailure='detail-first-fail';
    const featureDenied='detail-first-unavailable';
    const firstRequestArmed=()=>provider.active===initialFailure || provider.active===featureDenied;
    const armFirstRequest=()=>{pendingList=document.querySelector('#app .mapp-screen');};
    let pendingList=null;
    api.failDetailOnce=()=>{
      if(!firstRequestArmed() || !pendingList?.isConnected)return false;
      const denied=provider.active===featureDenied;
      pendingList=null;
      provider.active='default';
      if(denied) window.AssetShare.showAccessError(false);
      else detailError();
      window.PrototypeCases.refresh();
      return true;
    };
    const asset=()=>D.assets.find(a=>a.id===state.detailAssetId);
    const tab=()=>state.screen==='asset-detail'?(document.querySelector('#app [data-detail-tab].active')?.dataset.detailTab||'assignment'):null;
    function redraw(){const selectedTab=tab();draw();if(selectedTab)document.querySelector('#app [data-detail-tab="'+selectedTab+'"]')?.click();window.PrototypeCases.refresh();}
    function reset(){
      pendingList=null;
      AssetThumbnail.failedOnce.clear();
      if (worksitePhotos) {
        for (const site of Object.keys(worksitePhotos)) delete worksitePhotos[site];
        Object.assign(worksitePhotos, defaultWorksitePhotos);
      }
      if (originalHistoryTarget && originalHistoryTarget.id === state.detailAssetId) state.detailTarget = originalHistoryTarget.target;
      originalHistoryTarget = null;
      restore();setDirectory?.(null);if(state.popupFilters)state.popupFilters=MappAssetFilter.empty();if(state.wsFilters)state.wsFilters=MappAssetFilter.empty();state.statusFilter='all';state.subSearch=state.wsSearch='';redraw();}
    function permissions(kind){
      api.managed=kind==='manage';
      for(const c of D.categories){c.view='회사의 모든 구성원';c.edit=['info','both'].includes(kind)?'회사의 모든 구성원':'관리자만';c.assign=['state','both'].includes(kind)?'회사의 모든 구성원':'관리자만';}
      redraw();
    }
    const featureCases=()=>group('요금제·기능 사용',[
      item('pro-on','Pro 이상 · 사용 ON',shared(10)+' · 1·2번',()=>{api.plan='Pro';api.featureUse=true;redraw();}),
      item('pro-off','Pro 이상 · 사용 OFF',shared(10)+' · 2번',()=>{api.plan='Pro';api.featureUse=false;redraw();}),
      item('lite','하위 요금제 · 업그레이드 안내',shared(10)+' · 1·2번',()=>{api.plan='Lite';api.featureUse=false;redraw();})]);
    const permissionCases=()=>group('권한',[
      ['manage','자산 관리 권한'],['info','조회·정보 수정만'],['state','조회·배정 및 상태 관리만'],['both','조회·정보 수정·배정 및 상태 관리'],['view','조회만']
    ].map(([id,label])=>item(id,label,shared(2)+' · 2번 / '+shared(5)+' · 2번',()=>permissions(id))));
    function detailCases(){
      const a=asset();if(!a)return[];
      const status=group('자산 상태',['assigned','stock','repair','lost','disposed'].map((s,i)=>item('status-'+s,['배정 중','배정 가능 · 배정 없음','수리/점검 중','분실','폐기'][i],shared(5)+' · 1·2번',()=>{
        a.status=s;if(s==='stock'||s==='disposed'){a.assignments=[];D.links.splice(0,D.links.length,...D.links.filter(p=>!p.includes(a.id)));state.detailTarget=null;}
        else if(!a.assignments?.length)a.assignments=[{employee:me,worksite:null,since:'2026-10-01'}];
        redraw();
      })));
      function links(count,excludedCount=0,saveCase){
        a.status='assigned';if(!a.assignments?.length)a.assignments=[{employee:me,worksite:null,since:'2026-10-01'}];
        const sampleIds=new Set(D.assets.filter(b=>b!==a && b.id.startsWith('MCASE-LINK-')).map(b=>b.id));
        D.links.splice(0,D.links.length,...D.links.filter(pair=>!pair.includes(a.id) && !pair.some(id=>sampleIds.has(id))));
        D.assets.splice(0,D.assets.length,...D.assets.filter(b=>!sampleIds.has(b.id)));
        D.categories.splice(0,D.categories.length,...D.categories.filter(c=>c.sub===a.sub || !c.sub.startsWith('연결 검토')));
        if(excludedCount){api.managed=false;const current=window.AssetExtra.category(a);current.view=current.assign='회사의 모든 구성원';}
        // 패널에서 만든 자산의 상세에서도 현재 자산과 다른 ID를 사용한다.
        const sampleId=suffix=>a.id==='MCASE-LINK-'+suffix?a.id+'-peer':'MCASE-LINK-'+suffix;
        function sample(suffix,product,status,assignments=status==='assigned'?a.assignments:[]){
          const b={...clone(a),id:sampleId(suffix),assetNo:'CASE-'+suffix,product,status,
            assignments:clone(assignments),_activityLog:[]};
          D.assets.push(b);
          return b;
        }
        let center=a;
        if(saveCase==='selection-limit'){
          sample('ASSIGNED','배정 중인 모니터','assigned');
          sample('LOST','분실된 태블릿','lost',a.assignments);
          sample('REPAIR','점검 중인 노트북','repair',a.assignments);
        }
        if(saveCase==='peer-limit'){
          center=sample('FULL','연결 50건인 자산','assigned');
          sample('ROOM','연결 여유가 있는 자산','assigned');
          sample('STOCK','새로 배정할 자산','stock');
        }
        if(saveCase==='unassigned'){
          sample('LOST','배정 없는 분실 자산','lost');
          sample('REPAIR','배정 없는 수리/점검 중 자산','repair');
          sample('STOCK','새로 배정할 자산','stock');
        }
        for(let i=0;i<count;i++){
          const excluded=i<excludedCount;
          const hidden=excluded && i===0;
          const c=clone(window.AssetExtra.category(a));c.sub=`연결 검토 ${i+1}`;c.view=hidden?'관리자만':'회사의 모든 구성원';c.assign=excluded?'관리자만':'회사의 모든 구성원';
          D.categories.push(c);
          const product=hidden?'보안 단말':excluded?'배정 및 상태 관리 제한 디스플레이':'연결 자산';
          const b={...clone(a),id:sampleId(i),assetNo:'CASE-'+String(i+1).padStart(3,'0'),sub:c.sub,product:`${product} ${i+1}`,_activityLog:[]};
          D.assets.push(b);D.links.push([center.id,b.id]);
        }redraw();
      }
      return [status,permissionCases(),group('연결된 자산',[
        item('links-none','연결 없음',shared(4)+' · 3번',()=>links(0)),
        item('links-many','6건 · 전체 보기',shared(4)+' · 3·4·4-1번',()=>links(6)),
        item('links-mixed','함께 처리 1건 · 제외 2건(조회 불가 1건 포함)',shared(4)+' · 5·8-1·8-3번',()=>links(3,2)),
        item('links-excluded-only','함께 처리 0건 · 제외 자산 2건',shared(4)+' · 8-3번',()=>links(2,2)),
        item('links-excluded-three','함께 처리 0건 · 제외 자산 3건',shared(4)+' · 8-3번',()=>links(3,3)),
        item('links-limit','50건 · 연결 상한',shared(4)+' · 2번',()=>links(50)),
        item('links-selection-limit','2건 더 선택 가능 · 미선택 카드 비활성',shared(4)+' · 6-2번',()=>links(window.AssetLinks.MAX-2,0,'selection-limit')),
        item('links-peer-limit','상대 자산 50건 · 일괄 저장 실패',shared(4)+' · Case 6-6-2',()=>links(50,0,'peer-limit')),
        item('links-unassigned','분실·수리/점검 중 · 신규 배정과 연결',shared(4)+' · 6-3번 / Case 6-6-1',()=>links(0,0,'unassigned'))]),
      group('사진·정보',[
        item('photos-none','사진 없음',shared(6)+' · 1번',()=>{a._photos=[];a.photoCount=0;a.photo=null;redraw();}),
        item('photos-ten','사진 10장',shared(6)+' · 1·2번',()=>{a._photos=Array.from({length:10},(_,i)=>({id:'mobile-photo-'+i,color:['#4b7bec','#20bf6b','#8854d0'][i%3],at:'2026-11-05 10:00',by:me}));a.photoCount=10;a._primary=0;redraw();}),
        item('photos-retired','사진 1장 · 퇴사 업로더',shared(6)+' · 2번',()=>{
          D.targetStatuses.employee[demoUploader]='retired';D.historyProfiles[demoUploader]={masked:false};
          a._photos=[{id:'mobile-retired-photo',color:'#4b7bec',at:'2026-11-24 10:15',by:demoUploader}];a._primary=0;a.photoCount=1;a.photo=a._photos[0].color;redraw();
        }),
        item('note-empty','메모 없음',shared(6)+' · 3번',()=>{a.note='';redraw();}),
        item('private','비공개 기본 정보 · 관리 권한 없음',shared(1)+' · 8~12번',()=>{api.managed=false;window.AssetExtra.category(a).privateFields=['expiry','manufactured','purchaseDate','purchasePrice'];redraw();})])];
    }
    function formCases(formState=state,render=redraw){
      const d=formState.addDraft;if(!d)return[];
      const productField = '[data-add-field="product"]';
      function showProducts(empty) {
        const input = document.querySelector(productField);
        if (!input || input.readOnly || input.disabled) return;
        const category = D.categories.find(c=>c.group+'|'+c.sub===d.category);
        const products = window.AssetProducts.search('',category);
        // Search the current category through the same input the user edits.
        const prefix = products.find(p=>p.name.startsWith('맥'))?.name || products[0]?.name || '';
        const query = empty ? '검색결과없는품목' : Array.from(prefix)[0] || '';
        input.focus();
        setInput(document,productField,query);
      }
      function openTagSearch() {
        const input = document.querySelector('[data-add-tag-search]');
        if (!input) return;
        input.scrollIntoView({block:'center'});
        requestAnimationFrame(() => input.focus({preventScroll:true}));
      }
      function setTagCount(count) {
        const draft = baseline.tags.slice(0, count).map(name => ({name, orig:name}));
        let i=1;
        while(draft.length<count){const name='디자인 태그 '+String(i++).padStart(3,'0');if(!draft.some(tag=>tag.name===name))draft.push({name,orig:name});}
        D.tags.splice(0,D.tags.length,...draft.map(tag=>tag.name));
        formState.tagManageOriginals=[...D.tags];formState.tagManageDraft=draft;render();
        let nextName='새 태그',suffix=1;
        while(draft.some(tag=>tag.name===nextName))nextName='새 태그 '+suffix++;
        setInput(document,'[data-add-tag-create]',nextName);
      }
      // Arm a save response only for this draft. Opening the form must not change permission fixtures.
      const arm=(key,tag=false)=>{
        if(tag){
          formState.tagSaveCase=key;
          if(!formState.tagManageDraft.some(t=>t.orig!==t.name)){
            const names=new Set(formState.tagManageDraft.map(t=>t.name));
            let name='추가 예시',i=1;
            while(names.has(name))name='추가 예시 '+i++;
            if(names.size>=window.ASSET_COMPANY_TAG_MAX_COUNT)formState.tagManageDraft[0].name=name;
            else formState.tagManageDraft.unshift({name,orig:null});
          }
        }else{
          d.saveCase=key;
          if(d.editingId) d.note='<p>인수 시 외관 확인 완료</p>';
          else if(!AssetProducts.matches(d.productId,d.product,D.categories.find(c=>c.group+'|'+c.sub===d.category))){
            const selected=D.categories.find(c=>c.group+'|'+c.sub===d.category);
            const pick=AssetProducts.search('',selected).find(p=>p.id!==d.rejectedProductId);
            if(pick){d.category=pick.group+'|'+pick.sub;d.productId=pick.id;d.product=pick.name;}
          }
        }
        render();
      };
      if(formState.screen==='asset-add-tags')return[group('태그 저장 시점',[
        item('form-tag-conflict','다른 사용자가 같은 태그 등록',shared(1)+' · 16-3-2번',()=>arm('duplicate',true)),
        item('form-tag-denied','자산 관리 권한 상실',shared(1)+' · 16-3-3번',()=>arm('manage-lost',true)),
        item('form-tag-error','일시 오류 · 재시도',shared(1)+' · 16-3-4번',()=>arm('error',true))
      ]),group('태그 목록',[
        item('tags-99','99개 · 추가 가능',shared(1)+' · 16-1번',()=>setTagCount(99)),
        item('tags-limit','100개 · 추가 불가',shared(1)+' · 16-1번',()=>setTagCount(window.ASSET_COMPANY_TAG_MAX_COUNT)),
        item('tags-concurrent-limit','동시 추가 · 저장 시 상한 초과',shared(1)+' · 16-3-5번',()=>{setTagCount(99);formState.tagManageDraft.unshift({name:'내가 추가한 태그',orig:null});D.tags.push('다른 사용자가 추가한 태그');render();}),
        item('tags-name-required','태그명 미입력 · 저장 비활성',shared(1)+' · 16-2번',()=>{
          setInput(document,'[data-add-tag-rename]','');
        },!formState.tagManageDraft.length),
        item('tags-deleted-all','기존 태그 전체 삭제 · 저장 활성',shared(1)+' · 16-2번',()=>{
          formState.tagSaveCase=null;formState.tagManageDraft=[];render();
        },!formState.tagManageOriginals.length),
        item('tags-none','처음부터 등록 태그 없음 · 저장 비활성',shared(1)+' · 16-2번',()=>{
          D.tags.splice(0);
          formState.tagSaveCase=null;formState.tagManageOriginals=[];formState.tagManageDraft=[];render();
        }),
        item('tags-restore','저장 전 동일 명칭으로 복원',shared(1)+' · 16-4-1번',()=>{
          const names=[...D.tags], rows=names.map(name=>({name,orig:name}));
          const [removed]=rows.splice(Math.max(0,names.indexOf('개발팀')),1);
          if(removed)window.AssetTagDraft.add(rows,names,removed.name);
          formState.tagSaveCase=null;formState.tagManageOriginals=names;formState.tagManageDraft=rows;render();
        },!D.tags.length),
        item('tags-duplicate','기등록 태그명 중복',shared(1)+' · 16번',()=>{const t=formState.tagManageDraft;if(t.length<2)return;t[1].name=t[0].name;render();},formState.tagManageDraft.length<2)])];
      if(formState.screen==='asset-add-category')return[group('분류 후보',[
        item('cat-none','선택 가능한 분류 없음',shared(1)+' · 15-2번',()=>{api.managed=false;D.categories.forEach(c=>c.view='관리자만');render();})])];
      const canSearch = !d.editingId || window.hasPrototypeAssetManagePermission();
      return[group('입력 상태',[
        ...(d.editingId && canSearch ? [item('edit-category-reveal','소분류 변경 · 새로 켜진 항목 미입력',shared(1)+' · 2-2번',()=>{
          let previous = D.categories.find(cat => cat.group+'|'+cat.sub === d.category);
          for (const category of window.PrototypeCases.categoryRevealPath(previous)) {
            MappAssetForm.changeEditCategory(d, previous, category);
            const product = window.AssetProducts.search('', category)[0];
            d.productId = product.id;
            d.product = product.name;
            previous = category;
          }
          render();
        }, !window.PrototypeCases.categoryRevealPath(D.categories.find(cat => cat.group+'|'+cat.sub === d.category)).length)] : []),
        item('form-product-search','품목 검색 · 후보 목록',shared(1)+' · 3번',()=>showProducts(false),!canSearch),
        item('form-product-none','품목 검색 · 결과 없음',shared(1)+' · 3번',()=>showProducts(true),!canSearch),
        item('form-photo0','사진 없음',shared(1)+' · 4번',()=>{d.photos=[];d.primaryPhoto=0;render();}),
        item('form-upload-error','사진 업로드 실패 · 재시도 아이콘',shared(1)+' · 4-2번',()=>{
          delete d.failNextRetry;
          d.photos=[{id:assetPhotoId(),color:'#607db8',at:'2026-12-12 10:00',by:me},{id:assetPhotoId(),color:'#9278cc',at:'2026-12-12 10:01',by:me,upload:'failed'}];
          d.primaryPhoto=0;render();
        }),
        item('form-retry-error','다음 재시도 1회 실패',shared(1)+' · 4-2번',()=>{d.failNextRetry=true;},!d.photos.some(p=>p.upload==='failed')),
        item('form-upload-next','다음 첨부 1장 업로드 실패',shared(1)+' · 4-2번',()=>{d.failNextUpload=true;render();},d.photos.length>=10),
        item('form-photo10','사진 10장',shared(1)+' · 4번',()=>{d.photos=Array.from({length:10},(_,i)=>({id:'form-photo-'+i,color:'#4b7bec',at:'2026-11-05 10:00',by:me}));d.primaryPhoto=0;render();}),
        item('form-expiry','유효기한 선택 · 초기화',shared(1)+' · 8번',()=>{d.untouchedFields?.delete('expiry');d.expiry='2027.03.10';render();}),
        item('form-months','제조·구매연월 각각 초기화',shared(1)+' · 9번',()=>{
          for(const k of ['manufactured','purchaseDate'])d.untouchedFields?.delete(k);
          d.manufactured='2024-01';d.purchaseDate='2024-03';render();
        }),
        item('form-price','구매가격 직접 입력',shared(1)+' · 10번',()=>{d.purchasePrice=window.formatPurchasePriceInput('1234567');render();}),
        item('form-tag-search','태그 검색 · 즉시 선택과 해제',shared(1)+' · 6번',openTagSearch),
        item('form-tag-limit','태그 10개 선택 · 추가 제한과 해제',shared(1)+' · Case 6-3',()=>{
          d.labels=D.tags.slice(0,window.ASSET_TAG_MAX_COUNT);
          render();
          openTagSearch();
        },D.tags.length<window.ASSET_TAG_MAX_COUNT),
        item('form-number','고유관리번호 미입력',shared(1)+' · 5번',()=>{if(!d.editingId){d.assetNo='';render();}},!!d.editingId),
        ...window.PrototypeCases.memoPasteCases(document,shared(1)+' · 11번').map(args=>item(...args)),
        ...[500,501].map(n=>item(n===500?'form-note':'form-note-over',n===500?'메모 500자':'메모 501자 · 저장 불가',shared(1)+' · 11·14번',()=>{
          d.note='<p>'+'가'.repeat(n)+'</p>';render();
          document.querySelector('.mapp-add-body .asset-memo-app-editor')?.scrollIntoView({block:'center'});
        }))
      ]),group('저장 시점',[
        ...(d.editingId?[
          item('form-save-unavailable','수정 후 다음 저장 시 기능 사용 불가 · 1회',shared(1)+' · 14번 / '+shared(2)+' · 5번',()=>{d.saveCase='feature-unavailable';}),
          item('form-info-lost','정보 수정 권한 상실',shared(1)+' · 14-5번',()=>arm('info-lost')),
          item('form-disposed','자산 폐기',shared(1)+' · 14-5번',()=>arm('disposed')),
          item('form-deleted','자산 삭제',shared(1)+' · 14-6번',()=>arm('deleted')),
          item('form-view-lost','조회 권한 상실',shared(1)+' · 14-6번',()=>arm('view-lost'))
        ]:[item('form-manage-lost','자산 관리 권한 상실',shared(1)+' · 14-4번',()=>arm('manage-lost'))]),
        item('form-category-lost','소분류 삭제',shared(1)+' · 14-5번',()=>arm('category-lost')),
        item('form-save-error','일시 오류 · 재시도',shared(1)+' · 14-7번',()=>arm('error')),
        ...(d.editingId && canSearch ? [item('form-product-lost','새로 고른 품목 무효 · 저장 후 재선택',shared(1)+' · Case 14-11',()=>{
          d.saveCase='product-lost';
          const original=D.assets.find(a=>a.id===d.editingId)?.productId;
          if(d.productId && d.productId!==original)return;
          const category=D.categories.find(c=>c.group+'|'+c.sub===d.category);
          const other=category && AssetProducts.search('',category).find(p=>p.id!==original && p.id!==d.rejectedProductId);
          if(other){d.productId=other.id;d.product=other.name;render();}
          else document.querySelector(productField)?.focus();
        })] : []),
        ...(!d.editingId ? [item('form-product-lost','저장 시 품목 삭제 · 다시 선택',shared(1)+' · Case 14-9',()=>arm('product-lost'))] : [])
      ])];
    }
    api.formCases=formCases;
    function registration(a){return clone((a._activityLog||[]).find(e=>e.script==='자산 등록')||{d:(a.createdAt||'2026-09-01')+' 09:00',who:me,script:'자산 등록'});}
    function showMoveHistory(side) {
      const a = asset();
      if (!originalHistoryTarget || originalHistoryTarget.id !== a.id) {
        originalHistoryTarget = {id: a.id, target: state.detailTarget};
      }
      const previous = {employee: '박지훈', since: '2026-05-02'};
      const next = {worksite: '본사', since: '2026-08-20'};
      const event = {
        d: '2026-08-20 14:30', who: '김하나', script: '배정 관리: 이동', assignmentMove: true,
        previousTarget: previous, nextTarget: next,
        before: previous.employee + ' · ' + window.fmtDate(previous.since),
        after: next.worksite + ' · ' + window.fmtDate(next.since)
      };
      a.status = 'assigned';
      a.assignments = [next];
      a._assignmentHistory = [{...previous, endedAt: '2026-08-20'}];
      a._activityLog = [event, {d: '2026-05-01 09:00', who: '김하나', script: '자산 등록'}];
      state.detailTarget = side === 'previous' ? {type: 'employee', value: previous.employee}
                                              : {type: 'worksite', value: next.worksite};
      redraw();
    }
    function historyCases(){return[group('이력 목록',[
      item('move-previous','이전 대상 · 반납 (이동)',shared(7)+' · Case 2-1-3',()=>showMoveHistory('previous')),
      item('move-next','새 대상 · 신규 배정 (이동)',shared(7)+' · Case 2-1-3',()=>showMoveHistory('next')),
      item('history-memo','메모 변경 전후 · 본문과 링크',shared(7)+' · Case 2-1-5',()=>{asset()._activityLog=[{d:'2026-08-28 14:10',who:'dana',script:'자산 정보 수정: 메모 수정',before:'<p><strong>금요일 반납</strong></p>',after:'<p>월요일 반납</p><p><a href="https://example.com/guide">안내</a></p>'}];redraw();}),
      item('history-registration','자산 등록 이력만',shared(7)+' · 2번',()=>{const a=asset(),event=registration(a);a.status='stock';a.assignments=[];a._assignmentHistory=[];D.links.splice(0,D.links.length,...D.links.filter(p=>!p.includes(a.id)));state.detailTarget=null;a._activityLog=[event];redraw();}),
      item('history-profile','퇴사 수행자·비활성 근무지',shared(7)+' · 2-1번',()=>{
        const a=asset(), who='오세훈', site='강남점';
        D.targetStatuses.employee[who]='retired'; D.targetStatuses.worksite[site]='inactive';
        D.historyProfiles[who]={team:'영업팀',photo:'images/member-profile-sample.png'};
        a._activityLog=[{d:'2026-08-20 14:30',who,script:'배정 관리: 신규 배정',target:{worksite:site},before:'',after:'2026.08.20'},registration(a)];redraw();
      }),
      item('history-hidden','조회 불가 자산 · 이동 → 연결 해제',shared(7)+' · 1번 · Case 2-1-2·3·7 / 정책09 4.1절',()=>{
        const a=asset(), who='김하나', name='검토용 자산 · CASE-07', id='MCASE-HISTORY-UNAVAILABLE';
        const target={employee:'박지훈',since:'2026-08-01'}, next={worksite:'본사',since:'2026-08-20'};
        a._activityLog=[
          {d:'2026-08-21 10:30',who,script:'배정 관리: 반납 ('+name+'과 함께)',originAssetId:id,target:next,before:'2026.08.20',after:''},
          {d:'2026-08-20 14:30',who,script:'배정 관리: 이동 ('+name+'과 함께)',originAssetId:id,assignmentMove:true,previousTarget:target,nextTarget:next,before:'2026.08.01',after:'2026.08.20'},
          {d:'2026-08-20 14:30',who,script:'자산 연결: 연결 해제(이동)',relatedAssetId:id,before:name,after:''},registration(a)];
        redraw();
      }),
      item('history-photo','사진 변경과 대표 사진 변경',shared(7)+' · Case 2-1-6',()=>{
        const a=asset(), first={id:'history-photo-gray',color:'#8b99a9'}, next={id:'history-photo-real',src:'images/worksite-hq.png',color:'#9cacc9'};
        a._photos=[first,next]; a._primary=1; a.photoCount=2; a.photo=next.color;
        a._activityLog=[...window.assetPhotoActivities([first],0,[first,next],1).map(e=>({...e,who:'김하나',d:'2026-08-20 14:30'})),registration(a)];redraw();
      }),
      item('history-long','이력 다수 · 20건씩 스크롤',shared(7)+' · 1·2번',()=>{
        const a=asset(),event=registration(a);
        const base=Date.parse(event.d.slice(0,10)+'T09:00:00Z');
        a._activityLog=[...Array.from({length:44},(_,i)=>({
          d:new Date(base+(i+1)*86400000).toISOString().slice(0,16).replace('T',' '),
          who:'김하나',script:'자산 정보 수정: 메모 수정',before:'점검 '+i,after:'점검 '+(i+1)
        })),event];redraw();
      })])];}
    // Each data scenario starts from a stable seed, including after an empty/permission scenario.
    function memberProfileCase(key) {
      restore();
      const other = key.startsWith('other');
      setDirectory(other ? 'other' : 'self');
      state.directoryTab = 'info';
      api.plan = key === 'plan' ? 'Standard' : 'Pro';
      api.featureUse = key !== 'off';
      api.managed = false;
      for (const cat of D.categories) {
        cat.view = key === 'other-view' ? '회사의 모든 구성원' : '관리자만';
        cat.assign = cat.edit = '관리자만';
      }
      if (key === 'empty') {
        for (const asset of D.assets) {
          asset.assignments = (asset.assignments || []).filter(row => row.employee !== me);
        }
      }
      redraw();
    }
    function restoreCategories(){
      D.categories.splice(0,D.categories.length,...clone(baseline.categories));
      D.emptyGroups.splice(0,D.emptyGroups.length,...baseline.emptyGroups);
    }
    function listData(many){
      const selected = state.screen === 'directory-worksite-assets' ? state.directoryCategory
        : state.screen === 'worksite-detail' ? {group: state.wsDetailGroup, sub: state.wsDetailSub}
        : state.screen === 'sub-detail' ? {group: state.subGroup, sub: state.sub} : null;
      const selectedCategory = selected && D.categories.find(c=>c.group===selected.group && c.sub===selected.sub);
      restoreCategories();
      if(selectedCategory && !D.categories.some(c=>c.group===selected.group && c.sub===selected.sub)) {
        D.categories.push(clone(selectedCategory));
      }
      D.assets.splice(0,D.assets.length,...clone(baseline.assets));
      D.links.splice(0,D.links.length,...clone(baseline.links));
      api.managed=null;
      if(state.popupFilters)state.popupFilters=MappAssetFilter.empty();
      if(state.wsFilters)state.wsFilters=MappAssetFilter.empty();
      state.statusFilter='all';state.subSearch=state.wsSearch=state.directorySearch='';
      state.collapsedGroups?.clear();
      if(!many){D.assets.splice(0);D.links.splice(0);redraw();return;}
      const s=state.screen,hub=mode==='leader'&&s==='assets',member=s.includes('member'),directory=s.includes('profile')||s.startsWith('directory-');
      const target=directory?directoryTarget(member?'member':'worksite'):s==='worksite-detail'?{type:'worksite',value:state.wsDetail}:mode==='employee'?state.assetTab==='mine'?{type:'employee',value:me}:{type:'worksite',value:worksites().fixed||worksites().assigned[0]}:null;
      const sub=s==='sub-detail'?state.sub:s==='worksite-detail'?state.wsDetailSub:s==='directory-worksite-assets'?state.directoryCategory?.sub:null;
      const tree=hub||s==='worksite-profile'||(mode==='employee'&&s==='assets'&&state.assetTab==='worksite');
      const category=selectedCategory||D.categories.find(c=>c.sub===sub)||D.categories.find(c=>window.AssetAccess.scope(c,'view',me))||D.categories[0];
      if(!category){redraw();return;}
      const base=clone(baseline.assets.find(a=>a.group===category.group&&a.sub===category.sub&&!a.deleted_at)||baseline.assets.find(a=>!a.deleted_at));
      D.assets.splice(0);D.links.splice(0);
      for(let i=0;i<30;i++){
        const c=tree?{...clone(category),group:hub?'스크롤 확인용 분류':category.group,sub:'스크롤 확인 '+String(i+1).padStart(2,'0')}:category;
        if(tree)D.categories.push(c);
        D.assets.push({...clone(base),id:'MCASE-LIST-'+i,assetNo:'SCROLL-'+String(i+1).padStart(3,'0'),product:'스크롤 확인 자산 '+String(i+1).padStart(2,'0'),group:c.group,sub:c.sub,deleted_at:null,status:target?'assigned':'stock',assignments:target?[{employee:target.type==='employee'?target.value:null,worksite:target.type==='worksite'?target.value:null,since:'2026-09-01'}]:[],_activityLog:undefined});
      }
      redraw();
    }
    const descriptor=()=>{
      const s=state.screen;
      if(s==='menu')return['메뉴',ref(mode,1)];
      if(s==='asset-detail')return tab()==='history'?['자산 상세 · 이력',shared(7)]:tab()==='info'?['자산 상세 · 정보',shared(6)]:['자산 상세 · 배정',shared(3)+' / '+shared(4)];
      if(s==='asset-history')return['자산 이력',shared(7)];
      if(s?.startsWith('asset-add'))return[s==='asset-add-category'?'분류 선택':s==='asset-add-tags'?'태그 관리':state.addDraft?.editingId?'자산 수정':'자산 추가',shared(1)];
      if(s==='member-profile'||s==='directory-member-assets')return['구성원 상세 · 자산',shared(8)];
      if(s==='worksite-profile'||s==='directory-worksite-assets')return['근무지 상세 · 자산',shared(9)];
      if(s==='plan-features'||s==='asset-feature'||s==='asset-plan-guide')return['요금제 및 기능 · 자산 관리',shared(10)];
      if(s==='worksite-detail')return['근무지 자산 · 소분류',ref(mode,3)];
      if(s==='sub-detail')return['소분류 상세',ref(mode,3)];
      if(s==='asset-parties')return['배정 현황',shared(3)];
      return[mode==='leader'?'자산 허브':state.assetTab==='mine'?'내 자산':'근무지 자산',ref(mode,2)];
    };
    const provider={get id(){return 'mobile-page-'+state.screen+'-'+(state.assetTab||'')+'-'+(tab()||'');},get title(){return descriptor()[0];},get reference(){return descriptor()[1];},matches:()=>true,
      summary:'현재 화면에서 확인할 조건을 선택하세요. 다른 화면이나 팝업으로 이동하지 않습니다.',reset,
      sections:()=>{
        const s=state.screen;
        if(pendingList && (!pendingList.isConnected || !firstRequestArmed())){
          pendingList=null;
          if(firstRequestArmed())provider.active='default';
        }
        if(s==='menu'||s==='plan-features'||s==='asset-feature'||s==='asset-plan-guide')return[featureCases()];
        if(s==='asset-detail'){
          const groups=tab()==='history'?historyCases():tab()==='info'?detailCases().filter(g=>g.title!=='연결된 자산'):detailCases();
          return [...groups,group('자산 상세 조회',[
            item('detail-reload-fail','일시적인 재조회 실패 · 현재 정보 유지',shared(2)+' · Case 4',detailError),
            item('detail-reload-unavailable','재조회 시 기능 사용 불가 · 화면 유지',shared(2)+' · 5번 상세 표시 후',()=>toast(MappAssetForm.featureUnavailable))
          ]),group('상단 헤더',[
            item('share-asset','자산 링크 공유',shared(2)+' · 1-2번',()=>document.querySelector('#app [data-asset-share]')?.click()),
            item('summary-long','긴 품목명·고유관리번호',shared(2)+' · 3번',()=>{
              const a=asset();a.product='LG 그램 16 울트라슬림 노트북 (2024년형 화이트 에디션)';
              a.assetNo='IT-2024-0012-SEOUL-HQ-EXTRA-LONG-0001-A2B3';redraw();
            })
          ])];
        }
        if(s==='asset-parties')return detailCases();
        if(s==='asset-history')return historyCases();
        if(s?.startsWith('asset-add'))return formCases();
        // App(L)_dc_03 9·10번: 소분류 선택 버튼 노출과 같은 대분류 소분류 선택 시트 후보.
        const baseCats=()=>{D.categories.splice(0,D.categories.length,...clone(baseline.categories));api.managed=null;};
        const directory=s?.includes('profile')||s?.startsWith('directory-'),member=s?.includes('member');
        const listRef=directory?shared(member?8:9)+' · '+(member?'4·6번':'4·5번'):s==='assets'?ref(mode,2)+' · '+(mode==='leader'?'2·3번':state.assetTab==='mine'?'3번':'4번'):ref(mode,3)+' · '+(mode==='leader'?'5·6번':'6번');
        const hub=mode==='leader'&&s==='assets';
        const sections=[group(hub?'분류 트리 데이터':'목록 데이터',[
          item('list-empty',hub?'자산 0건 · 분류별 건수 0':s==='directory-member-assets'?'마지막 배정 종료 · 검색창과 건수 숨김':'표시할 자산 없음',
            s==='directory-member-assets'?shared(8)+' · 6-3번':listRef,()=>listData(false)),
          ...(hub ? [item('no-categories','등록된 분류 없음',ref(mode,2)+' · Case 2-4',()=>{
            D.categories.splice(0);D.emptyGroups.splice(0);redraw();
          })] : []),
          item('list-long',hub?'분류 다수 · 스크롤':s==='member-profile'?'배정 자산 다수 · 전체 보기':'자산 다수 · 스크롤',listRef,()=>listData(true))
        ])];
        if (s==='sub-detail' || s==='worksite-detail' || s==='directory-worksite-assets' ||
            (mode==='employee' && s==='assets' && state.assetTab==='mine')) {
          const thumbnailRef=(s==='sub-detail'||s==='worksite-detail')?ref(mode,3)+' · 6번':
            s==='directory-worksite-assets'?shared(9)+' · 5-3-1번':ref(mode,2)+' · 3-4번';
          const preview=kind=>{
            const first=[...document.querySelectorAll('#app .mapp-card [data-thumb-id]')].find(el=>el.getClientRects().length);
            const a=D.assets.find(x=>x.id===first?.dataset.thumbId);
            if (!a) return;
            AssetThumbnail.failedOnce.delete(a.id);
            a._photos=[];a._primary=0;a.photo=null;a.photoCount=0;
            delete a.defaultThumbnail;
            if (kind==='empty') a.defaultThumbnail=null;
            if (kind==='retry') AssetThumbnail.failedOnce.add(a.id);
            redraw();
          };
          if(document.querySelector('#app .mapp-card [data-thumb-id]')) sections.push(group('첫 자산의 썸네일',[
            item('thumb-default','첨부 사진 없음 · 웹 기본 이미지',thumbnailRef,()=>preview('default')),
            item('thumb-empty','이미지 경로 없음',thumbnailRef,()=>preview('empty')),
            item('thumb-retry','불러오기 실패 · 재시도 시 성공',thumbnailRef,()=>preview('retry'))
          ]));
        }
        if (s === 'directory-worksite-assets' || (mode === 'employee' && s === 'worksite-detail')) {
          const site = directory ? directoryTarget('worksite').value : state.wsDetail;
          const photoRef = directory ? shared(9)+' · 5번' : ref(mode,3)+' · 3번';
          sections.push(group('근무지 사진', [
            item('worksite-photo-on','사진 있음',photoRef,()=>{worksitePhotos[site]=defaultWorksitePhotos.본사;redraw();}),
            item('worksite-photo-off','사진 없음',photoRef,()=>{delete worksitePhotos[site];redraw();})
          ]));
        }
        if(mode==='employee' && s==='assets' && state.assetTab==='worksite'){
          sections.push(group('근무지 카드 빈 상태',[
            item('ws-no-assignments','실제 배정 0건',listRef+' · 카드 4-3',()=>listData(false)),
            item('ws-hidden-assignments','배정 있음 · 조회 가능 0건',ref(mode,2)+' · 4-3번',()=>{
              const sites=worksites(), ws=sites.fixed||sites.assigned[0];
              const asset=clone(baseline.assets.find(a=>!a.deleted_at));
              asset.status='assigned';
              asset.assignments=[{worksite:ws,employee:null,since:'2026-09-01'}];
              D.assets.splice(0,D.assets.length,asset);
              D.links.splice(0);
              D.categories.splice(0,D.categories.length,...clone(baseline.categories));
              D.categories.forEach(c=>{c.view='관리자만';});
              api.managed=false;
              redraw();
            },!(worksites().fixed||worksites().assigned.length))
          ]));
        }
        if(!directory&&mode==='leader')sections.push(group('소분류 조회 범위',[
          item('view-none','조회 가능한 소분류 없음',ref(mode,2)+' · 2번',()=>{restoreCategories();api.managed=false;D.categories.forEach(c=>c.view='관리자만');redraw();}),
          item('view-partial','일부 소분류만 조회',ref(mode,2)+' · 2번',()=>{restoreCategories();api.managed=false;D.categories.forEach((c,i)=>c.view=i<2?'회사의 모든 구성원':'관리자만');redraw();})]));
        if(s==='sub-detail'&&mode==='leader')sections.push(group('소분류 선택 버튼',[
          item('switch-many','같은 대분류 후보 2개 이상',ref(mode,3)+' · Case 9-1',()=>{baseCats();redraw();}),
          item('switch-single','같은 대분류 후보가 현재 소분류 하나뿐',ref(mode,3)+' · Case 9-2',()=>{baseCats();api.managed=false;const g=D.categories.find(c=>c.sub===state.sub)?.group;D.categories.forEach(c=>{if(c.group===g)c.view=c.sub===state.sub?'회사의 모든 구성원':'관리자만';});redraw();}),
          item('switch-long','같은 대분류 소분류 다수 · 시트 스크롤',ref(mode,3)+' · 10번',()=>{baseCats();const base=D.categories.find(c=>c.sub===state.sub)||D.categories[0];for(let i=0;i<20;i++)D.categories.push({...clone(base),sub:'스크롤 확인 '+String(i+1).padStart(2,'0')});redraw();})]));
        if (s === 'member-profile') {
          const profile = (key,label,ref) => item('profile-'+key,label,shared(8)+' · Case '+ref,()=>memberProfileCase(key));
          sections.unshift(group('구성원 상세 · 자산 카드 노출',[
            profile('empty','본인 · 조회 권한 없음 · 배정 0건','1-4 · 4-2'),
            profile('self','본인 · 조회 권한 없음 · 배정 있음','1-4 · 4-1'),
            profile('other-view','다른 구성원 · 조회 가능','1-5'),
            profile('other-none','다른 구성원 · 조회 권한 없음','1-6'),
            profile('off','본인 · 자산 기능 OFF','1-7'),
            profile('plan','본인 · 요금제 미충족','1-7')
          ]));
        }
        if (mode === 'leader' && (s === 'member-profile' || s === 'worksite-profile')) {
          const foldSelector = '#app [data-directory-fold="asset"]';
          if (document.querySelector(foldSelector)) {
            const cardRef = shared(member ? 8 : 9) + ' · 1·2번';
            const showState = expanded => {
              const fold = document.querySelector(foldSelector);
              if (fold && fold.getAttribute('aria-expanded') !== String(expanded)) fold.click();
            };
            sections.push(group('자산 카드', [
              item('asset-card-expanded', '카드 펼침', cardRef, () => showState(true)),
              item('asset-card-collapsed', '카드 접힘 · 배정 버튼 숨김', cardRef, () => showState(false))
            ]));
          }
        }
        if(directory)sections.push(group('대상 상태',[
          item('target-active','재직 구성원 / 활성 근무지',shared(member?8:9)+' · 2번',()=>{setDirectory(null);redraw();}),
          ...(mode==='leader' && s==='worksite-profile' ? [
            item('ma-site-fixed','본사 · 고정 근무지',ref('leader',4)+' · Case 2',()=>{setDirectory('fixed');redraw();}),
            item('ma-site-assigned','강남점 · 담당 근무지',ref('leader',4)+' · Case 2',()=>{setDirectory(null);redraw();})
          ] : []),
          item('target-inactive',member?'퇴사 구성원':'비활성 근무지',shared(member?8:9)+' · 2번',()=>{setDirectory(member?'retired':'inactive');redraw();})]));
        const search=document.querySelector('#app [data-mapp-search],#app [data-worksite-search],#app .mapp-directory-search input');
        if(search)sections.push(group('검색 결과',[
          item('search-none','검색 결과 없음',provider.reference+' · 검색',()=>setInput(document.getElementById('app'),'[data-mapp-search],[data-worksite-search],.mapp-directory-search input','검색결과없는조건')),
          item('search-clear','검색어 없음',provider.reference+' · 검색',()=>setInput(document.getElementById('app'),'[data-mapp-search],[data-worksite-search],.mapp-directory-search input',''))]));
        if(document.querySelector('#app [data-asset-card],#app [data-directory-asset]')){
          sections.push(group('자산 상세 조회',[
            item(initialFailure,'다음 자산 선택 시 최초 조회 실패 · 1회',shared(2)+' · Case 3',armFirstRequest),
            item(featureDenied,'다음 상세 진입 시 기능 사용 불가 · 1회',shared(2)+' · Case 5-1',armFirstRequest)
          ]));
        }
        return sections;
      }};
    api.pageReference=()=>descriptor()[1];
    window.PrototypeCases.register(provider);
  };
  api.modal=root=>{
    const discard=root.matches('.asset-memo-discard')?root:root.querySelector('.asset-memo-discard');
    const exitCase=discard?'1':root.dataset.exitCase;
    if(exitCase){
      const popup=discard||root;
      return {id:'mobile-exit-'+exitCase,root:popup,title:popup.querySelector('h3').textContent,
        reference:common(1)+' · Case '+exitCase,
        summary:'취소와 기기 뒤로가기는 초안을 유지합니다. 확인하면 해당 화면의 미저장 변경을 버립니다.',sections:[]};
    }
    const custom=attached.get(root);if(custom){custom.root=root;return custom;}
    let title=(root.querySelector('.mapp-fullpage-head-title,.mapp-topbar-title,.mapp-sheet-head,h2,h3')?.textContent||root.querySelector('[role="dialog"]')?.getAttribute('aria-label')||root.querySelector('.body p')?.textContent||'확인').trim();
    let reference=api.pageReference?.()||shared(2),summary='열려 있는 팝업을 실제 화면의 버튼으로 조작해 확인하세요.';
    const cases=[],add=(...c)=>cases.push(item(...c));
    if(root.querySelector('[data-qr-ok]')){
      title='접근 불가 팝업';
      reference=shared(2)+(root.textContent.includes(MappAssetForm.featureUnavailable)?' · Case 5-1':' · Case 5-2');
    }
    else if(title==='자산 추가·배정')reference=api.pageReference()+' · '+(api.pageReference().includes('03')?'7번':'4번');
    else if(root.querySelector('[data-ma-back]'))reference=ref('leader',4);
    else if(root.querySelector('.picker-search')?.placeholder.includes('이름/사번')){title='구성원 선택';reference=common(3);}
    else if(root.querySelector('[data-ws-filter]')){title='근무지 선택';reference=common(4);}
    else if(root.querySelector('[data-sub-switch-pick]')){title='소분류 선택';reference=ref('leader',3)+' · 10번';}
    else if(root.matches('.mapp-asset-filter'))reference=common(7);
    else if(root.querySelector('[data-pk-q]'))reference=common(5);
    else if(root.querySelector('[data-sp-q],[data-sp-body]'))reference=common(6);
    else if(root.querySelector('[data-ai-analyze]'))reference=ref('leader',5);
    else if(root.matches('.asset-memo-back,.asset-memo-mobile')||root.querySelector('.asset-memo-editor'))reference=shared(6)+' · 3번';
    else if(/취소하시|중단하시|저장하지/.test(title))reference=common(1);
    else if(/배정일|날짜|연월/.test(title)||root.querySelector('[data-cal-day],[data-cal-ym],[data-add-month-body]'))reference=common(2);
    else if(/구성원|직원/.test(title))reference=common(3);
    else if(/근무지/.test(title))reference=common(4);
    else if(/연결/.test(title))reference=shared(4);
    else if(/배정|이동|반납/.test(title))reference=shared(3);
    else if(/사진|QR/.test(title)||root.matches('.mapp-viewer-back'))reference=shared(6);
    else if(root.matches('.mapp-plan-dialog-back'))reference=shared(10);
    if (root.querySelector('[name="form-kind"]')) {
      reference = shared(3) + (title === '이동' ? ' · 5-2번' : ' · 3-1번');
      for (const input of root.querySelectorAll('[name="form-kind"]')) {
        const label = input.value === 'employee' ? '구성원' : '근무지';
        add('target-' + input.value, label + ' 대상 선택', reference,
          () => root.querySelector('[name="form-kind"][value="' + input.value + '"]').click());
      }
    }
    if(root.matches('.mapp-viewer-back')){title='사진 뷰어';reference=shared(6)+' · 2·2-1번';}
    if(root.querySelector('[data-qr-download]'))reference=shared(6)+' · 4-1번';
    if(title==='사진을 삭제하시겠습니까?')reference=shared(6)+' · 2-3번';
    if(title==='대표 사진으로 지정하시겠습니까?')reference=shared(6)+' · 2-2번';
    if (root.dataset.statusSection) reference = shared(5) + ' · ' + root.dataset.statusSection + '번';
    if (root.dataset.linkPage === 'all') {
      reference = shared(4) + ' · 4-1번';
      summary = '행을 열고 상세에서 뒤로가면 전체 목록의 스크롤 위치로 돌아갑니다.';
    } else if (root.dataset.linkPage === 'assigned') {
      reference = shared(4) + ' · 6-2번';
      summary = '선택은 적용할 때만 반영됩니다. 취소와 뒤로가기는 이전 적용값을 유지합니다.';
    } else if (root.dataset.linkPage === 'process') {
      reference = shared(4) + ' · 8-2·8-3번';
      summary = '함께 처리할 자산과 연결이 끊어질 자산을 확인하는 읽기 전용 목록입니다.';
    }
    if (root.dataset.returnView) {
      reference = shared(3) + ' · 5-1번';
      add('return-system','다음 반납 실패 · 선택 유지 후 재시도',reference,()=>{root.dataset.returnFailure='once';});
      summary = root.dataset.returnView === 'page' ? '연결 자산이 있어 반납 전체 화면을 표시합니다.' : '연결 자산이 없어 중앙 반납 팝업을 표시합니다.';
    }
    const search=root.querySelector('input[type="search"],.picker-search');
    if(search){
      add('search-none','검색 결과 없음',reference+' · 검색',()=>setInput(root,'input[type="search"],.picker-search','검색결과없는조건'));
      add('search-clear','검색어 없음',reference+' · 검색',()=>setInput(root,'input[type="search"],.picker-search',''));
    }
    const memo=root.querySelector('textarea');
    if(memo&&root.querySelector('.asset-memo-editor,[contenteditable="true"]')){
      const fillMemo=value=>{memo.value=value;window.AssetMemo.syncTextarea(memo);memo.dispatchEvent(new Event('input',{bubbles:true}));};
      if(root.matches('.asset-memo-mobile'))add('memo-ready','입력 완료 · 키보드 닫힘',shared(6)+' · 3-5번',()=>{fillMemo('텍스트 입력');root.querySelector('[data-save]')?.focus();});
      add('memo-empty','메모 없음',shared(6)+' · 3번',()=>fillMemo(''));
      for(const args of window.PrototypeCases.memoPasteCases(root,shared(6)+' · 3-3번'))add(...args);
      add('memo-limit','메모 500자',shared(6)+' · 3-3번',()=>fillMemo('가'.repeat(500)));
      if(root.matches('.asset-memo-mobile'))add('memo-over','메모 501자 · 저장 불가',shared(6)+' · 3-3·3-5번',()=>fillMemo('가'.repeat(501)));
    }
    const boxes=[...root.querySelectorAll('input[type="checkbox"]')].filter(x=>!x.disabled&&!x.matches('[data-filter-all],[data-sp-all],[data-sp-group]'));
    if(boxes.length){
      const indexes=boxes.map(b=>[...root.querySelectorAll('input[type="checkbox"]')].indexOf(b));
      const apply=v=>{for(const i of indexes){const x=root.querySelectorAll('input[type="checkbox"]')[i];if(x&&!x.disabled&&x.checked!==v){x.checked=v;x.dispatchEvent(new Event('change',{bubbles:true}));}}};
      add('none','선택 없음',reference+' · 선택',()=>apply(false));
      add('all','표시 목록 모두 선택',reference+' · 선택',()=>apply(true));
    }
    const radio=root.querySelectorAll('input[type="radio"]');
    for(const r of radio){if(!/mode/.test(r.name)||r.disabled)continue;const label=r.closest('label')?.textContent.trim();if(label)add('radio-'+r.value,label,shared(4)+' · 8번',()=>r.click());}
    if(root.querySelector('[data-del-input]')){
      add('delete-empty','확인 문구 미입력',reference,()=>setInput(root,'[data-del-input]',''));
      add('delete-ready','확인 문구 일치',reference,()=>setInput(root,'[data-del-input]','DELETE'));
    }
    return{get active(){return activeByRoot.get(root);},set active(value){activeByRoot.set(root,value);},id:'mobile-modal-'+title,root,title,reference,summary,sections:cases.length?[group('표현 케이스',cases)]:[]};
  };
})();
