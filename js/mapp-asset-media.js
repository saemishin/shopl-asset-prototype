// Shared employee/leader prototype for the photo viewer, memo edits and QR labels.
(() => {
  const errorMessage = '에러가 발생하였습니다. 잠시 후 다시 시도해보세요.';
  const savedPhoto = '사진을 저장하였습니다.';
  const qrButton =
    '<button type="button" class="btn sm mapp-qr-open" data-qr-open><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v7h-7v-2"/></svg>QR 코드 보기</button>';

  function currentAsset(id, ctx, close, editField) {
    const asset = window.DATA.assets.find((item) => item.id === id);
    if (!window.MappAssetStatus.canRead(asset, ctx.state, ctx.me)) {
      close();
      window.AssetShare.showAccessError(true, () => document.querySelector('[data-mapp-back]')?.click());
      return null;
    }
    const editable =
      editField === 'memo'
        ? window.AssetAccess.canField(asset, 'memo', ctx.me)
        : window.AssetAccess.canInfo(asset, ctx.me);
    if (editField && !editable) {
      close();
      ctx.after?.();
      ctx.toast('설정이 변경되었습니다. 잠시 후 다시 시도해주세요.');
      return null;
    }
    return asset;
  }

  function openMemo(asset, ctx) {
    const before = window.AssetMemo.normalize(asset.note || '');
    window.AssetMemo.open({
      value: before,
      mobile: true,
      back: ctx.overlay('asset-memo-mobile', 90),
      onSave(value) {
        // The editor closes on a completed callback, including a stale edit.
        const live = currentAsset(asset.id, ctx, () => {}, 'memo');
        if (!live) return;
        const previous = window.AssetMemo.normalize(live.note || '');
        live.note = value;
        live._noteFormat = 'html';
        ctx.log(live, { script: '자산 정보 수정: 메모 수정', before: previous, after: value });
        ctx.after();
        document.querySelector('#app [data-detail-tab="info"]')?.click();
        ctx.toast('저장되었습니다.');
      },
    });
  }

  // Movement is relative to the fingers, and a pinch never ends as a swipe.
  function photoGestures(stage, image, step) {
    const pointers = new Map();
    let scale = 1,
      offsetX = 0,
      offsetY = 0,
      start,
      lastGap,
      pinched = false;
    const paint = () => {
      image.style.transform = 'translate(' + offsetX + 'px,' + offsetY + 'px) scale(' + scale + ')';
    };
    const reset = () => {
      scale = 1;
      offsetX = offsetY = 0;
      paint();
    };
    const gap = () => {
      const [a, b] = pointers.values();
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    function constrain() {
      const limitX = Math.max(0, (image.offsetWidth * scale - stage.clientWidth) / 2);
      const limitY = Math.max(0, (image.offsetHeight * scale - stage.clientHeight) / 2);
      offsetX = Math.max(-limitX, Math.min(limitX, offsetX));
      offsetY = Math.max(-limitY, Math.min(limitY, offsetY));
      paint();
    }
    stage.onpointerdown = (e) => {
      if (e.target.closest('button') || e.button !== 0) return;
      const point = { x: e.clientX, y: e.clientY };
      pointers.set(e.pointerId, point);
      stage.setPointerCapture(e.pointerId);
      if (pointers.size === 1) {
        start = point;
        pinched = false;
      }
      if (pointers.size === 2) {
        pinched = true;
        lastGap = gap();
      }
    };
    stage.onpointermove = (e) => {
      const old = pointers.get(e.pointerId);
      if (!old) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const next = gap();
        if (lastGap > 0) scale = Math.min(4, Math.max(1, (scale * next) / lastGap));
        lastGap = next;
        constrain();
      } else if (scale > 1) {
        offsetX += e.clientX - old.x;
        offsetY += e.clientY - old.y;
        constrain();
      }
    };
    function release(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      if (e.type === 'pointerup' && !pointers.size && !pinched && scale === 1 && start) {
        const dx = e.clientX - start.x,
          dy = e.clientY - start.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
      }
    }
    stage.onpointerup = stage.onpointercancel = release;
    return reset;
  }

  function downloadPng(canvas, filename) {
    return new Promise((resolve, reject) =>
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('PNG'));
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = window.assetDownloadFileName(filename);
        try {
          document.body.append(a);
          a.click();
          resolve();
        } catch (error) {
          reject(error);
        } finally {
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
        }
      }, 'image/png')
    );
  }
  async function photoCanvas(photo) {
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d');
    if (photo.src || photo.url || photo.dataUrl) {
      const image = new Image();
      image.src = photo.src || photo.url || photo.dataUrl;
      await image.decode();
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      ctx.drawImage(image, 0, 0);
    } else {
      canvas.width = canvas.height = 512;
      ctx.fillStyle = photo.color || '#eee';
      ctx.fillRect(0, 0, 512, 512);
    }
    return canvas;
  }

  function openViewer(asset, ctx) {
    let photos = window.assetPhotos(asset);
    if (!photos.length) return;
    let cur = asset._primary || 0;
    const back = ctx.overlay('mapp-viewer-back', 250);
    back.innerHTML =
      '<div class="mapp-viewer-bar"><button class="mapp-viewer-back-btn" data-vclose aria-label="닫기">←</button><span class="mapp-viewer-count"></span><button class="mapp-viewer-dl" data-vmore aria-label="더보기">⋮</button></div><div class="mapp-viewer-stage"><button class="mapp-viewer-nav" data-vprev aria-label="이전">‹</button><div class="mapp-viewer-img"></div><button class="mapp-viewer-nav" data-vnext aria-label="다음">›</button></div><div data-vinfo></div>';
    const find = (s) => back.querySelector(s),
      img = find('.mapp-viewer-img'),
      stage = find('.mapp-viewer-stage'),
      more = find('[data-vmore]');
    const close = () => back.remove();
    function step(delta) {
      if (photos.length > 1) {
        cur = (cur + delta + photos.length) % photos.length;
        draw();
      }
    }
    const resetZoom = photoGestures(stage, img, step);
    function draw() {
      resetZoom();
      const photo = photos[cur],
        who = photo.by || ctx.me;
      img.style.backgroundColor = photo.color || '#eee';
      img.replaceChildren();
      if (photo.src || photo.url || photo.dataUrl) {
        const el = new Image();
        el.alt = '자산 사진';
        el.src = photo.src || photo.url || photo.dataUrl;
        img.append(el);
      }
      find('.mapp-viewer-count').textContent = cur + 1 + '/' + photos.length;
      find('[data-vprev]').hidden = find('[data-vnext]').hidden = photos.length < 2;
      const retired = ['resigned', 'retired'].includes(window.DATA.targetStatuses?.employee?.[who]);
      const profile = window.DATA.historyProfiles?.[who] || {};
      const name = retired && profile.masked !== false ? Array.from(who, () => '*').join('') : who;
      const info = find('[data-vinfo]');
      info.replaceChildren();
      const person = document.createElement('span');
      person.innerHTML = window.pickerAvatarHtml(window.AssetExtra.esc(name), ctx.avatar(who));
      const portrait =
        profile.photo && profile.canViewPhoto !== false && !(retired && profile.masked !== false);
      if (portrait) {
        const avatar = person.querySelector('.picker-avatar');
        if (avatar) {
          const image = new Image();
          image.src = profile.photo;
          image.alt = '';
          avatar.replaceChildren(image);
        }
      }
      person.append(document.createTextNode((retired ? '[퇴사] ' : '') + name));
      const time = document.createElement('time');
      time.textContent = window.fmtDateTime(photo.at);
      info.append(person, time);
    }
    function mutate(key, id) {
      const live = currentAsset(asset.id, ctx, close, 'photo');
      if (!live) return;
      const before = window.assetPhotos(live),
        idx = before.findIndex((p) => p.id === id);
      if (idx < 0) {
        close();
        ctx.after?.();
        ctx.toast('설정이 변경되었습니다. 잠시 후 다시 시도해주세요.');
        return;
      }
      const prev = live._primary || 0;
      let primary = idx;
      photos = before.slice();
      if (key === 'delete') {
        photos.splice(idx, 1);
        primary = prev === idx ? 0 : prev - Number(prev > idx);
      }
      window.logAssetActivities(window.assetPhotoActivities(before, prev, photos, primary), (e) =>
        ctx.log(live, e)
      );
      live._photos = photos;
      live._primary = primary;
      live.photo = photos[primary]?.color || null;
      live.photoCount = photos.length;
      cur = Math.min(idx, photos.length - 1);
      if (photos.length) draw();
      else close();
      ctx.after?.();
      ctx.toast(key === 'delete' ? '자산 사진이 삭제되었습니다.' : '자산 대표 사진으로 지정되었습니다.');
    }
    // A form preview never mutates the stored asset.
    if(ctx.draftOnly)more.style.visibility='hidden';
    more.onclick = () => {
      if(ctx.draftOnly)return;
      const live = currentAsset(asset.id, ctx, close);
      if (!live) return;
      const photo = photos[cur],
        editable = !!ctx.after && window.AssetAccess.canInfo(live, ctx.me);
      const items = [];
      if (editable && photo.id !== window.assetPhotos(live)[live._primary || 0]?.id)
        items.push({ key: 'primary', label: '대표 사진으로 지정' });
      items.push({ key: 'save', label: '저장' });
      if (editable) items.push({ key: 'delete', label: '삭제', danger: true });
      ctx.menu(more, items, async (key) => {
        if (key === 'save') {
          try {
            if (!currentAsset(asset.id, ctx, close)) return;
            await downloadPng(
              await photoCanvas(photo),
              (asset.assetNo || asset.id) + '_' + (cur + 1) + '.png'
            );
            ctx.toast(savedPhoto);
          } catch {
            ctx.toast(errorMessage);
          }
          return;
        }
        const del = key === 'delete';
        ctx.confirm(
          del ? '사진을 삭제하시겠습니까?' : '대표 사진으로 지정하시겠습니까?',
          '',
          () => mutate(key, photo.id),
          del,
          del ? '삭제' : '확인'
        );
      });
    };
    find('[data-vprev]').onclick = () => step(-1);
    find('[data-vnext]').onclick = () => step(1);
    find('[data-vclose]').onclick = close;
    draw();
  }

  function qrLabel(asset) {
    const url = new URL('app.html', location.href);
    url.search = new URLSearchParams({ assetId: asset.id });
    const qr = window.qrcode(0, 'M');
    qr.addData(url.href);
    qr.make();
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d');
    const count = qr.getModuleCount(),
      unit = 7,
      codeSize = (count + 8) * unit,
      pad = 24;
    canvas.width = codeSize + 430 + 3 * pad;
    const rows = [];
    for (const [value, font] of [
      [asset.product, 'bold 28px sans-serif'],
      [asset.assetNo, '22px sans-serif'],
      [[asset.group, asset.sub].filter(Boolean).join(' › '), '22px sans-serif'],
    ]) {
      ctx.font = font;
      let line = '';
      for (const ch of String(value || '')) {
        if (line && ctx.measureText(line + ch).width > 430) {
          rows.push([line, font]);
          line = '';
        }
        line += ch;
      }
      if (line) rows.push([line, font]);
    }
    canvas.height = Math.max(codeSize, rows.length * 38) + 2 * pad;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#17191b';
    const top = Math.floor((canvas.height - codeSize) / 2);
    for (let row = 0; row < count; row++)
      for (let col = 0; col < count; col++)
        if (qr.isDark(row, col))
          ctx.fillRect(pad + (4 + col) * unit, top + (4 + row) * unit, unit, unit);
    ctx.textBaseline = 'middle';
    rows.forEach(([line, font], i) => {
      ctx.font = font;
      ctx.fillText(line, 2 * pad + codeSize, (canvas.height - (rows.length - 1) * 38) / 2 + i * 38);
    });
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      [asset.product, asset.assetNo, asset.group, asset.sub].filter(Boolean).join(' · ')
    );
    return canvas;
  }

  function openQr(asset, ctx) {
    const back = ctx.overlay('mapp-sheet-back', 90);
    back.innerHTML =
      '<section class="mapp-sheet" role="dialog" aria-label="QR 라벨"><div class="mapp-sheet-head">QR 라벨</div><div class="mapp-sheet-body mapp-leader-qr-sheet"><div class="label-sheet"></div></div><div class="mapp-sheet-foot"><button class="btn" data-qr-close>닫기</button><button class="btn primary" data-qr-download>저장</button></div></section>';
    const close = () => back.remove(),
      save = back.querySelector('[data-qr-download]'),
      sheet = back.querySelector('.mapp-sheet');
    const paint = (asset) => {
      const canvas = qrLabel(asset);
      back.querySelector('.label-sheet').replaceChildren(canvas);
      return canvas;
    };
    try {
      paint(asset);
    } catch {
      ctx.toast(errorMessage);
    }
    back.querySelector('[data-qr-close]').onclick = close;
    back.onclick = (e) => {
      if (e.target === back) close();
    };
    let start;
    sheet.ontouchstart = (e) => {
      const body = e.target.closest('.mapp-sheet-body');
      start =
        e.touches.length === 1 && !e.target.closest('button') && !(body && body.scrollTop > 0)
          ? e.touches[0]
          : null;
    };
    sheet.ontouchend = (e) => {
      const end = e.changedTouches[0];
      if (start && end.identifier === start.identifier) {
        const dy = end.clientY - start.clientY;
        if (dy > 48 && dy > Math.abs(end.clientX - start.clientX)) close();
      }
      start = null;
    };
    sheet.ontouchcancel = () => {
      start = null;
    };
    save.onclick = async () => {
      if (save.disabled) return;
      const live = currentAsset(asset.id, ctx, close);
      if (!live) return;
      save.disabled = true;
      try {
        const d = new Date(),
          pad = (n) => String(n).padStart(2, '0');
        const stamp =
          d.getFullYear() +
          pad(d.getMonth() + 1) +
          pad(d.getDate()) +
          '_' +
          pad(d.getHours()) +
          pad(d.getMinutes()) +
          pad(d.getSeconds());
        await downloadPng(paint(live), 'QR_' + (live.assetNo || live.id) + '_' + stamp + '.png');
        close();
        ctx.toast(savedPhoto);
      } catch {
        save.disabled = false;
        ctx.toast(errorMessage);
      }
    };
  }
  window.MappAssetMedia = { qrButton, openQr, openViewer, openMemo };
})();
