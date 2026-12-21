// 앱 공통04. 자산 목록의 근무지 카드와 배정 대상 선택의 조회·정렬 범위는 별개다.
(() => {
  const directory=window.TargetPicker, {esc,svg}=window.MappTargetPicker;
  const groups=[
    ['retailer','유통사','<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10q3 5 6 0 3 5 6 0 3 5 6 0M9 20v-5h6v5"/>'],
    ['province','도','<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15M15 6v15"/>'],
    ['city','도시','<path d="M3 21h18M5 21V4h9v17m0-12h5v12M8 8h3m-3 4h3m-3 4h3"/>'],
    ['region','근무지 그룹','<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><path d="M7 10v4h10v-4M12 14v6M8 20h8"/>']
  ];
  const idOf=r=>directory.worksiteIdFor(r?.worksite,r?.worksiteId);
  const selectedSamples=new Map();
  function valid(r,exclude) {
    if(!r.worksite)return true;
    const id=idOf(r), actor=window.AssetPrototypeActor;
    if(!id || id===idOf(exclude) || !directory.worksiteAvailable(r.worksite,id))return false;
    if(actor?.role==='admin')return true;
    if(actor?.viewableWorksiteIds)return actor.viewableWorksiteIds.includes(id);
    // 이름 기반의 구형 조회 범위는 기본 예시의 ID에만 대응한다.
    return !actor?.viewableWorksites || id===directory.worksiteIdFor(r.worksite);
  }
  // 거리와 즐겨찾기 시점은 데모 값이다. 기기의 위치 권한은 요청하지 않는다.
  const distances={'본사':0.8,'강남점':8.6,'역삼점':9.1,'판교점':23.8};
  const bookmarks={'강남점':2,'역삼점':1};
  function sites(options,kind) {
    if(kind==='unregistered')return [];
    const {codes,addresses,mine}=options;
    const entries=new Map(Object.entries(codes).map(([name,code])=>{
      const id=directory.worksiteIdFor(name);
      return [id,{id,name,code,address:addresses[name],detail:name==='본사'?'기획동 3층':'',
        distance:distances[name],bookmark:bookmarks[name] || 0}];
    }));
    for(const [id,site] of selectedSamples)entries.set(id,site);
    // 두 OS 비교 예시에서는 역삼점을 더 최근에 즐겨찾은 근무지로 둔다.
    if((kind==='android'||kind==='ios') && entries.has('site-03'))entries.get('site-03').bookmark=3;
    if(kind==='twins')entries.set('site-hq-west',{id:'site-hq-west', name:'본사',code:'HQ-02',
      address:'서울특별시 마포구 월드컵북로 80',detail:'서관 2층',distance:5.1});
    if(kind==='pages')for(let i=1;i<=41;i++){
      const id='demo-'+i;
      entries.set(id,{id,name:'을지로 '+String(i).padStart(2,'0')+'호점',code:'EL-'+(100+i),
        address:'서울특별시 중구 을지로 '+(100+i),distance:i===41?null:1+i/10});
    }
    return [...entries.values()].map(site=>{
      const [province,city]=site.address.split(' ');
      const fixed=site.id===directory.worksiteIdFor(mine.fixed);
      return {...site, fixed, province, city, assigned:mine.assigned.some(name=>directory.worksiteIdFor(name)===site.id),
        retailer:province==='서울특별시'?'쇼플':'파트너',region:site.name==='판교점'?'가맹점':'직영점'};
    });
  }
  function open(options) {
    const baseIOS=/iPhone|iPad|iPod/.test(navigator.userAgent);
    let ios,located;
    window.MappTargetPicker.open({...options,onApply:site=>{
      if(site.id!==directory.worksiteIdFor(site.name))selectedSamples.set(site.id,site);
      options.onApply(site);
    }},{
      kind:'worksite',title:'근무지',placeholder:'근무지명/코드/주소',debounce:500,
      key:s=>s.id,valid:s=>valid({worksite:s.name,worksiteId:s.id},options.exclude),
      matches:(s,q)=>[s.name,s.code,s.address,s.detail].some(v=>v?.toLowerCase().includes(q)),
      compare(a,b) {
        return b.fixed-a.fixed || Number(!!b.bookmark)-Number(!!a.bookmark) ||
          (!ios && ((b.bookmark||0)-(a.bookmark||0) || b.assigned-a.assigned)) ||
          (located && (a.distance??Infinity)-(b.distance??Infinity)) || a.name.localeCompare(b.name,'ko');
      },
      fixture(kind) {
        ios=kind==='ios' || (kind!=='android' && baseIOS);
        located=kind!=='no-location' && kind!=='filter' && window.DATA.worksiteLocationAvailable!==false;
        const showRegion=kind!=='region-off' && window.DATA.useRegion!==false;
        return {
          rows:sites(options,kind), groups:groups.filter(([key])=>key!=='region'||showRegion),
          include:s=>kind!=='excluded' && (kind!=='scope'||s.city==='강남구'),
          query:kind==='search'?'제주점':kind==='twins'?'본사':kind==='detail'?'기획동':'',
          filters:kind==='filter'?{province:['서울특별시'],city:['중구','강남구'],region:['직영점']}:null
        };
      },
      rowHtml(s) {
        const address=[s.address,!ios && s.detail].filter(Boolean).join(' ');
        const distance=located && Number.isFinite(s.distance)?'<span class="ws-km">'+s.distance.toFixed(1)+'km</span>':'';
        return `<button type="button" class="mapp-picker-ws-row" data-pick="${esc(s.id)}">
          ${s.fixed?'<span class="ws-fixed">● 내 고정 근무지</span>':''}
          <span class="ws-label">${esc(s.name)}${s.code?'('+esc(s.code)+')':''}</span>
          <span class="ws-detail"><span>${esc(address)}</span>${distance}</span></button>`;
      },
      emptyHtml:`${svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18M7 6h.1M10 6h.1M8 20v-8h8v8M11 15h2"/>')}
        <h3>등록된 근무지가 없습니다.</h3>
        <p>근무지는 관리자가 [근무지] 메뉴에서 등록할 수 있어요.</p>`
    });
  }
  window.MappWorksitePicker={open,valid,
    same:(r,name,id)=>!!r.worksite && idOf(r)===directory.worksiteIdFor(name,id),
    code:(r,codes)=>selectedSamples.get(idOf(r))?.code ?? codes[r.worksite]};
})();
