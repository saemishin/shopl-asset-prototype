// 앱 공통03·04 단일 선택 화면. 검색 실행 시점과 후보 조건은 선택 대상마다 다르다.
(() => {
  const PAGE_SIZE = 20;
  const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const svg = paths => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  const filterIcon = svg('<path d="M3 5h5m4 0h9M3 12h11m4 0h3M3 19h3m4 0h11"/><circle cx="10" cy="5" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="19" r="2"/>');
  const resetIcon = svg('<path d="M20 6v5h-5M20 11a8 8 0 1 0-2 7"/>');

  function open({overlay,toast,onApply,showLink}, spec) {
    const {kind, title, placeholder, key, valid, rowHtml, compare, matches, fixture}=spec;
    const previous = document.activeElement;
    const root = overlay('mapp-fullpage-back mapp-target-picker '+kind+'-picker',105);
    root.setAttribute('role','dialog');
    root.setAttribute('aria-label',title);
    root.setAttribute('aria-modal','true');
    root.innerHTML = `<header><h2>${title}</h2><button type="button" data-mapp-filter-open ${kind==='worksite'?'data-ws-filter':''} aria-label="필터">${filterIcon}</button>
      <button type="button" data-picker-close aria-label="닫기">${svg('<path d="m4 4 16 16M20 4 4 20"/>')}</button></header>
      <div class="mp-chips"></div>
      <section class="mp-body">
        <form role="search">${svg('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>')}
          <input type="search" enterkeyhint="search" autocomplete="off" class="picker-search" aria-label="${placeholder}" placeholder="${placeholder}">
          <button type="button" data-picker-clear aria-label="검색어 지우기" hidden>×</button>
        </form>
        <div data-list aria-live="polite"></div>
      </section>
      <section class="mp-empty" hidden>
        ${spec.emptyHtml}
      </section>`;
    const get = s=>root.querySelector(s), input=get('input'), clear=get('[data-picker-clear]'),
      list=get('[data-list]'), filter=get('[data-mapp-filter-open]'), chips=get('.mp-chips');

    let groups=[], filters={}, results=[], rendered=0, submitted='', timer, state;
    function close() {
      clearTimeout(timer);
      root.remove();
      if(previous?.isConnected) previous.focus({preventScroll:true});
    }
    function renderChips() {
      const active = groups.filter(g=>filters[g.key].length);
      filter.classList.toggle('active',!!active.length);
      filter.setAttribute('aria-label',active.length?'필터 (적용됨)':'필터');
      chips.hidden=!active.length;
      chips.innerHTML = active.length ? `<button type="button" data-mapp-filter-clear aria-label="전체 필터 초기화">${resetIcon}</button>` + active.map(g=>{
        const values=filters[g.key];
        return `<span>${esc(values[0])}${values.length>1?' +'+(values.length-1):''}<button type="button" data-mapp-filter-remove="${g.key}" aria-label="${g.label} 필터 해제">×</button></span>`;
      }).join('') : '';
    }
    function nextPage() {
      const chunk=results.slice(rendered,rendered+PAGE_SIZE);
      rendered+=chunk.length;
      list.insertAdjacentHTML('beforeend',chunk.map(rowHtml).join(''));
    }
    const eligible = () => state.rows.filter(valid).filter(state.include || (()=>true));
    function refresh() {
      const empty=!state.rows.length;
      filter.hidden=get('.mp-body').hidden=empty;
      get('.mp-empty').hidden=!empty;
      clear.hidden=!input.value;
      renderChips();
      const query=submitted.trim().toLowerCase();
      results=eligible().filter(item=>groups.every(g=>!filters[g.key].length || filters[g.key].includes(item[g.key])))
        .filter(item=>!query || matches(item,query)).sort(compare);
      list.scrollTop=0;
      rendered=0;
      list.innerHTML=results.length || empty?'':'<div class="mp-none"><svg viewBox="0 0 60 60" aria-hidden="true" fill="none" stroke="currentColor"><path d="M7 11h42v7H7zM7 25h30M7 25v7h24M7 39h22M7 39v7h24"/><circle cx="46" cy="39" r="10"/><path d="m42 35 8 8m0-8-8 8"/></svg>결과가 없습니다.</div>';
      nextPage();
    }

    function reset(example) {
      if(kind==='member' && example==='selection-lost'){state.loseOnPick=true;return;}
      clearTimeout(timer);
      state=fixture(example);
      submitted=input.value=state.query || '';
      const allowed=eligible();
      groups=state.groups.map(([key,label,path])=>{
        const values=[...new Set(allowed.map(m=>m[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
        return {key,label,icon:svg(path),options:values.map(value=>({value,label:value}))};
      });
      filters=Object.fromEntries(groups.map(g=>[g.key,state.filters?.[g.key] || []]));
      refresh();
    }
    get('[data-picker-close]').onclick=close;
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape' && !root.inert && !document.querySelector('.mapp-plan-dialog-back')){
        e.preventDefault(); close();
      }
    });
    if(showLink) get('[data-member-link]').onclick=showLink;
    filter.onclick=()=>window.MappAssetFilter.open({customGroups:groups,owner:root,picker:kind,filters,onApply:next=>{
      filters=Object.fromEntries(groups.map(g=>[g.key,next[g.key]])); refresh();
    }});
    chips.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-mapp-filter-clear')) groups.forEach(g=>filters[g.key]=[]);
      else filters[b.dataset.mappFilterRemove]=[];
      refresh();
    };

    function search() {
      clearTimeout(timer);
      submitted=input.value;
      refresh();
    }
    input.oninput=()=>{
      clear.hidden=!input.value;
      if(!spec.debounce)return;
      clearTimeout(timer);
      if(input.value) timer=setTimeout(search,spec.debounce);
      else search();
    };
    get('form').onsubmit=e=>{
      e.preventDefault();
      input.blur();
      if(!spec.debounce) search();
    };
    clear.onclick=()=>{input.value=''; search(); input.focus();};
    list.onscroll=()=>{if(rendered<results.length && list.scrollTop+list.clientHeight>=list.scrollHeight-2) nextPage();};
    list.onclick=e=>{
      const row=e.target.closest('[data-pick]');
      if(!row)return;
      const item=results.find(x=>key(x)===row.dataset.pick);
      if(state.loseOnPick){state.loseOnPick=false;state.include=()=>false;}
      if(!item || !valid(item) || (kind==='member' && state.include && !state.include(item))){refresh(); toast('설정이 변경되었습니다. 잠시 후 다시 시도해주세요.'); return;}
      close(); onApply(item);
    };
    reset('');
    window.MobileCases?.[kind+'Picker'](root,reset);
    get('[data-picker-close]').focus({preventScroll:true});
  }
  window.MappTargetPicker={open,esc,svg};
})();
