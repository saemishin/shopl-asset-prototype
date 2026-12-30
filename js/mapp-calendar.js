// 앱 공통02. 표시 중인 연월과 사용자가 확인할 선택값을 별도로 관리한다.
window.MappCalendar = (() => {
  const today = '2026-09-04'; // 자산 현황과 동일한 데모 기준일
  const currentMonth = today.slice(0, 7);
  const pad = n => String(n).padStart(2, '0');
  const ym = (year, month) => String(year).padStart(4, '0') + '-' + pad(month);
  const labels = {expiry: '유효기한', manufactured: '제조연월', purchaseDate: '구매연월'};
  const refresh = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 20 20" fill="currentColor"><path d="M10,3.38C6.344,3.38 3.38,6.344 3.38,10C3.38,13.656 6.344,16.62 10,16.62C13.119,16.62 15.733,14.464 16.435,11.562L15.463,11.327C14.867,13.791 12.646,15.62 10,15.62C6.896,15.62 4.38,13.104 4.38,10C4.38,6.896 6.896,4.38 10,4.38C12.107,4.38 13.944,5.539 14.907,7.257H12.856V8.257H16.62V4.493H15.62V6.499C14.451,4.627 12.372,3.38 10,3.38Z"/></svg>';
  const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';
  const display = value => !value ? '선택' : value.length === 7 ? value.replace('-', '.') : MappAssetForm.expiryLabel(value);

  // DC01. 선택값을 지울 때는 달력을 열지 않고 현재 초안의 해당 항목만 갱신한다.
  function field(key, draft) {
    const label = labels[key], value = draft[key];
    return `<div class="mapp-add-field mapp-date-field">
      <div class="mapp-add-field-label"><label for="mapp-date-${key}">${label}</label>
        <button type="button" data-add-date-reset="${key}" aria-label="${label} 초기화"${value ? '' : ' hidden'}>${refresh}</button>
      </div>
      <button type="button" id="mapp-date-${key}" class="mapp-add-date${value ? ' selected' : ''}" data-add-date="${key}" data-add-date-mode="${key === 'expiry' ? 'day' : 'month'}"><span>${display(value)}</span>${arrow}</button>
    </div>`;
  }

  function bindFields(root, draft, overlay, sync, validate) {
    root.querySelectorAll('[data-add-date]').forEach(button => {
      const key = button.dataset.addDate;
      const reset = button.closest('.mapp-date-field').querySelector('[data-add-date-reset]');
      function apply(value) {
        draft.untouchedFields?.delete(key);
        draft[key] = key === 'expiry' ? value.replaceAll('-', '.') : value;
        button.querySelector('span').textContent = display(value);
        button.classList.toggle('selected', !!value);
        reset.hidden = !value;
        validate();
      }
      reset.onclick = () => {
        sync();
        apply('');
        button.focus({preventScroll:true});
      };
      button.onclick = () => {
        sync();
        open(overlay, labels[key], (draft[key] || '').replaceAll('.', '-'), key === 'expiry' ? null : currentMonth, apply);
      };
    });
  }

  function daysGrid(year, month, weekStart, selected, max, min) {
    const start = new Date(year, month - 1, 1);
    const offset = (start.getDay() + 7 - weekStart) % 7;
    const weekdays = Array.from({length:7}, (_, i) => `<span>${'일월화수목금토'[(i + weekStart) % 7]}</span>`);
    const days = Array.from({length:42}, (_, i) => {
      const d = new Date(year, month - 1, i + 1 - offset);
      const day = d.getDate();
      if (d.getMonth() !== month - 1) return `<span class="mapp-cal-cell adjacent" aria-hidden="true">${day}</span>`;
      const iso = ym(year, month) + '-' + pad(day);
      return `<button type="button" class="mapp-cal-cell${iso === selected ? ' sel' : iso === today ? ' today' : ''}" data-cal-day="${iso}"
        aria-label="${display(iso)}" aria-pressed="${iso === selected}"${iso === today ? ' aria-current="date"' : ''}${(min && iso < min) || (max && iso > max) ? ' disabled' : ''}>${day}</button>`;
    });
    return `<div class="mapp-cal-wd">${weekdays.join('')}</div><div class="mapp-cal-grid">${days.join('')}</div>`;
  }

  function monthsGrid(year, selected, max) {
    return `<div class="mapp-add-month-grid">${Array.from({length:12}, (_, i) => {
      const value = ym(year, i + 1);
      return `<button type="button" data-month="${value}" aria-label="${i + 1}월" aria-pressed="${selected === value}"${value > max ? ' disabled' : ''}><span>${i + 1}</span></button>`;
    }).join('')}</div>`;
  }

  // 연·월 헤더로 이동할 때는 날짜를 고르지 않는다.
  function wheel(label, first, last, value, onChange) {
    const list = document.createElement('div');
    list.className = 'mapp-cal-wheel';
    list.role = 'listbox';
    list.tabIndex = 0;
    list.setAttribute('aria-label', label);
    list.innerHTML = Array.from({length:last-first+1}, (_, i) =>
      `<span role="option" data-value="${first+i}" id="mapp-wheel-${label}-${first+i}">${first+i}</span>`).join('');
    const set = index => {
      const item = list.children[index];
      if (!item) return;
      list.querySelector('[aria-selected=true]')?.removeAttribute('aria-selected');
      item.setAttribute('aria-selected','true');
      list.setAttribute('aria-activedescendant', item.id);
      onChange(first + index);
    };
    const row = 40;
    list.onclick = event => {
      const item = event.target.closest('[data-value]');
      if (!item) return;
      const i = Number(item.dataset.value) - first;
      list.scrollTop = i * row;
      set(i);
    };
    list.onkeydown = event => {
      if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      list.scrollTop += event.key === 'ArrowUp' ? -row : row;
    };
    list.onscroll = () => set(Math.round(list.scrollTop / row));
    return {list, align() { list.scrollTop = (value-first)*row; set(value-first); }};
  }

  function open(overlay, title, initial, max, apply) {
    const monthly = max?.length === 7;
    // 일 단위 상한이 있는 배정일에만 적용한다. 유효기한과 연월 선택은 별도다.
    const min = !monthly && max ? (Number(max.slice(0,4)) - 100) + '-01-01' : null;
    const firstDay = window.DATA.settings?.weekStart ?? window.DATA.weekStart ?? 1;
    let weekStart = firstDay, selected = initial || '', jumping = false;
    let year, month;
    const trigger = document.activeElement;
    const back = overlay('mapp-sheet-back', 120);
    back.innerHTML = `<div class="mapp-sheet mapp-calendar" role="dialog" aria-modal="true" aria-label="${title} 선택">
      <div class="mapp-sheet-body" ${monthly ? 'data-add-month-body' : 'data-cal-body'}></div>
      <div class="mapp-cal-sel" aria-live="polite"></div>
      <div class="mapp-sheet-foot">
        <button type="button" ${monthly ? 'data-add-month-cancel' : 'data-cal-cancel'}>취소</button>
        <button type="button" ${monthly ? 'data-add-month-ok' : 'data-cal-ok'}>확인</button>
      </div></div>`;
    const sheet = back.firstElementChild, body = sheet.firstElementChild;
    const [cancel, ok] = sheet.querySelectorAll('.mapp-sheet-foot button');
    const summary = sheet.querySelector('.mapp-cal-sel');
    const show = value => { [year, month] = value.split('-').map(Number); };
    function close() {
      back.remove();
      if (trigger?.isConnected) trigger.focus({preventScroll:true});
    }
    function choose(value) {
      selected = value;
      jumping = false;
      show(value || today);
      draw();
    }
    function shift(direction) {
      if (monthly) {
        if (direction > 0 && year >= Number(max.slice(0,4))) return;
        year += direction;
      } else {
        const next = new Date(year, month - 1 + direction, 1);
        year = next.getFullYear();
        month = next.getMonth() + 1;
      }
      draw();
    }
    function draw() {
      const nextDisabled = monthly && year >= Number(max.slice(0,4));
      const prefix = monthly ? 'month' : 'cal';
      const unit = monthly ? '해' : '달';
      const heading = monthly ? `<strong>${year}</strong>` :
        `<button type="button" class="mapp-cal-ym" data-cal-ym aria-label="연·월 이동" aria-expanded="${jumping}">${display(ym(year,month))}</button>`;
      body.innerHTML = `<div class="mapp-cal-head${monthly ? ' mapp-add-month-head' : ''}">
        <button type="button" data-${prefix}-prev aria-label="이전 ${unit}"${jumping ? ' hidden' : ''}>${arrow}</button>
        ${heading}
        <button type="button" data-${prefix}-next aria-label="다음 ${unit}"${nextDisabled ? ' disabled' : ''}${jumping ? ' hidden' : ''}>${arrow}</button>
        ${monthly || jumping ? '' : '<button type="button" class="mapp-cal-today" data-cal-today>오늘</button>'}
      </div>`;
      if (jumping) {
        const header = body.querySelector('[data-cal-ym]');
        const update = () => header.textContent = display(ym(year, month));
        const years = wheel('연도', Math.max(100, year-150), year+150, year, n => { year=n; update(); });
        const months = wheel('월', 1, 12, month, n => { month=n; update(); });
        const wheels = document.createElement('div');
        wheels.className = 'mapp-cal-wheels';
        wheels.append(years.list, months.list);
        body.append(wheels);
        years.align(); months.align();
      } else {
        body.insertAdjacentHTML('beforeend', monthly ? monthsGrid(year,selected,max) : daysGrid(year,month,weekStart,selected,max,min));
      }
      summary.textContent = display(selected);
      summary.classList.toggle('is-empty', !selected);
      ok.disabled = !selected || !!(min && selected < min) || !!(max && selected > max);
    }

    body.onclick = e => {
      const button = e.target.closest('button');
      if (!button || button.disabled) return;
      const d = button.dataset;
      if (d.calDay || d.month) choose(d.calDay || d.month);
      else if ('calPrev' in d || 'monthPrev' in d) shift(-1);
      else if ('calNext' in d || 'monthNext' in d) shift(1);
      else if ('calToday' in d) { show(today); draw(); }
      else if ('calYm' in d) { jumping = !jumping; draw(); }
    };
    cancel.onclick = close;
    ok.onclick = () => { if (!ok.disabled) { close(); apply(selected); } };
    back.onclick = e => { if (e.target === back) close(); };
    sheet.onkeydown = e => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key !== 'Tab') return;
      const focusable = sheet.querySelectorAll('button:not([disabled]):not([hidden]), [tabindex="0"]');
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && e.target === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && e.target === last) { e.preventDefault(); first.focus(); }
    };
    // 터치 스와이프는 스피너 조작 및 작은 화면의 세로 스크롤과 분리한다.
    let touch;
    sheet.addEventListener('touchstart', e => {
      touch = !jumping && e.touches.length === 1 && !e.target.closest('.mapp-sheet-foot') ? e.touches[0] : null;
    }, {passive:true});
    sheet.addEventListener('touchend', e => {
      if (!touch || e.touches.length) return;
      const dx = e.changedTouches[0].clientX - touch.clientX;
      const dy = e.changedTouches[0].clientY - touch.clientY;
      touch = null;
      if (dy > 80 && dy > Math.abs(dx)*1.5 && body.scrollTop === 0) close();
      else if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)*1.5) shift(dx < 0 ? 1 : -1);
    });
    const reset = () => { weekStart=firstDay; choose(initial || ''); };
    reset();
    window.MobileCases?.calendar(back, {title,monthly,limited:!!max,choose,today,currentMonth,reset,min,
      beforeMin: () => { if(min){ selected=''; jumping=false; show(min); shift(-1); } },
      week: n => { weekStart=n; jumping=false; draw(); },
      jump: () => { jumping=true; draw(); }
    });
    cancel.focus({preventScroll:true});
  }
  return {today, currentMonth, field, bindFields, open};
})();
