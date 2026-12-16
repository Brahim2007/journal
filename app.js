'use strict';

const $ = id => document.getElementById(id);
const ms = 86400000;
const dateFormatter = new Intl.DateTimeFormat('ar', { dateStyle: 'medium', timeZone: 'UTC' });
const monthFormatter = new Intl.DateTimeFormat('ar', { year: 'numeric', month: 'long', timeZone: 'UTC' });
const countFormatter = new Intl.NumberFormat('ar');
let data = null;
let loading = false;
let currentResults = [];
let viewMode = 'table';
const selectedCategories = new Set();

function today() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

function days(date, now = today()) {
  return Math.round((Date.parse(date + 'T00:00:00Z') - Date.parse(now + 'T00:00:00Z')) / ms);
}

function dateLabel(date) {
  return date ? dateFormatter.format(new Date(date + 'T00:00:00Z')) : 'غير محدد';
}

function monthLabel(month) {
  return month ? monthFormatter.format(new Date(month + '-01T00:00:00Z')) : 'غير محدد';
}

function publicationKey(c) {
  return c.publicationDate || (c.publicationMonth ? c.publicationMonth + '-01' : null);
}

function publicationLabel(c) {
  if (c.publicationDate) return dateLabel(c.publicationDate);
  if (c.publicationMonth) return monthLabel(c.publicationMonth);
  return 'غير معلن';
}

function horizonMonth(now) {
  const limit = new Date(now + 'T00:00:00Z');
  limit.setUTCDate(1);
  limit.setUTCMonth(limit.getUTCMonth() + 6);
  return limit.toISOString().slice(0, 7);
}

function evaluate(c, now = today()) {
  const month = now.slice(0, 7);
  const horizon = horizonMonth(now);
  const pub = publicationKey(c);
  const pubMonth = pub ? pub.slice(0, 7) : null;
  const nextDeadline = [c.abstractDeadline, c.deadline].filter(d => d && d >= now).sort()[0] || null;
  const remaining = nextDeadline ? days(nextDeadline, now) : Infinity;

  const inactive = c.status !== 'verified';
  const abstractExpired = c.abstractRequired === true && c.abstractDeadline && c.abstractDeadline < now;
  const deadlineExpired = (c.deadline && c.deadline < now) || (c.deadlineMonth && c.deadlineMonth < month) || abstractExpired;
  const pubPast = !!pub && (c.publicationDate ? c.publicationDate < now : pubMonth < month);
  const expired = deadlineExpired || pubPast;
  const unknownPub = !pub;
  const beyond = !!pub && pubMonth > horizon;
  const opening = !!(c.openingDate && c.openingDate > now);
  const inWindow = !inactive && !expired && !unknownPub && !beyond;
  const urgent = !inactive && !expired && !opening && remaining <= 30;

  let bucket;
  if (c.status === 'pending' && !expired) bucket = 'pending';
  else if (inactive || expired) bucket = 'expired';
  else if (unknownPub) bucket = 'unknown';
  else if (beyond) bucket = 'beyond';
  else bucket = 'window';

  return {
    pub, pubMonth, horizon, nextDeadline, remaining, abstractExpired, deadlineExpired, pubPast,
    inactive, expired, unknownPub, beyond, opening, inWindow, urgent, bucket
  };
}

function statusInfo(c, s) {
  let label, tone;
  if (c.status === 'pending' && s.deadlineExpired) {
    label = 'انتهى أجل التقديم (قيد التحقق)';
    tone = 'expired';
  } else if (s.inactive) {
    label = c.status === 'closed' ? 'مغلقة' : c.status === 'cancelled' ? 'ملغاة' : 'بانتظار التحقق';
    tone = 'muted';
  } else if (s.deadlineExpired) {
    label = 'انتهى أجل التقديم'; tone = 'expired';
  } else if (s.pubPast) {
    label = 'مضى تاريخ النشر'; tone = 'expired';
  } else if (s.opening) {
    label = 'تفتح قريبًا'; tone = 'future';
  } else if (s.unknownPub) {
    label = 'تاريخ النشر غير معلن'; tone = 'unknown';
  } else if (s.beyond) {
    label = 'خارج نافذة 6 أشهر'; tone = 'beyond';
  } else if (s.remaining === 0) {
    label = 'آخر يوم'; tone = 'urgent';
  } else if (s.remaining <= 30) {
    label = 'متبقي ' + countFormatter.format(s.remaining) + ' يومًا'; tone = 'urgent';
  } else if (!s.nextDeadline) {
    if (c.submissionMode === 'windows') label = 'فترات تقديم محددة';
    else if (c.submissionMode === 'quota') label = 'حتى اكتمال الحصة';
    else if (c.submissionMode === 'general') label = 'تقديم اعتيادي';
    else label = 'استقبال مستمر';
    tone = 'ok';
  } else {
    label = 'التقديم متاح'; tone = 'ok';
  }
  return { label, tone };
}

function feeTypeLabel(type) {
  if (type === 'free') return 'مجانية بالكامل';
  if (type === 'optional') return 'مسار تقليدي مجاني';
  if (!type) return 'غير محدد';
  return type;
}

function statusLabel(status) {
  if (status === 'verified') return 'متحقق (verified)';
  if (status === 'pending') return 'قيد التحقق (pending)';
  if (status === 'closed') return 'مغلق (closed)';
  if (status === 'cancelled') return 'ملغى (cancelled)';
  return status || 'غير محدد';
}

function validUrl(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function addLink(parent, label, value, className = 'link-button') {
  const url = validUrl(value);
  const node = el('a', className);
  node.target = '_blank';
  node.rel = 'noopener noreferrer';
  if (url) {
    node.href = url;
    node.append(el('span', 'link-text', label), el('span', 'link-arrow', '↗'));
  } else {
    node.textContent = label + ' — غير متاح';
    node.setAttribute('aria-disabled', 'true');
    node.classList.add('disabled');
  }
  parent.append(node);
}

function metaItem(label, value, options = {}) {
  const item = el('div', 'meta-item' + (options.wide ? ' wide' : '') + (options.muted ? ' muted' : ''));
  item.append(el('span', 'meta-label', label));
  const val = el('span', 'meta-value', value == null || value === '' ? 'غير محدد' : value);
  if (value == null || value === '') val.classList.add('is-empty');
  item.append(val);
  return item;
}

function keyDate(label, value, hint, tone) {
  const box = el('div', 'key-date key-date-' + tone);
  box.append(el('span', 'key-date-label', label), el('strong', 'key-date-value', value), el('small', 'key-date-hint', hint));
  return box;
}

function deadlineParts(c, now) {
  let value = c.deadline ? dateLabel(c.deadline) : c.deadlineMonth ? monthLabel(c.deadlineMonth) : 'غير معلن';
  let hint = 'راجع تفاصيل المجلة';
  if (c.deadline) {
    const d = days(c.deadline, now);
    hint = d === 0 ? 'آخر يوم لإرسال البحث' : d > 0 ? 'متبقي ' + countFormatter.format(d) + ' يومًا' : 'انتهى في ' + dateLabel(c.deadline);
    if (c.deadlineMonth) hint += ' · ' + monthLabel(c.deadlineMonth);
    if (c.submissionNote) hint += ' · ' + c.submissionNote;
  } else if (c.deadlineMonth) {
    hint = c.deadlineMonth < now.slice(0, 7) ? 'انتهى الشهر' : 'اليوم غير محدد';
  } else if (c.submissionMode === 'rolling') {
    value = 'استقبال مستمر';
    hint = c.submissionNote || 'لا موعد إغلاق عام';
  } else if (c.submissionMode === 'general') {
    value = 'لا أجل عام محدد';
    hint = c.submissionNote || 'تقديم اعتيادي؛ راجع شروط الإرسال';
  } else if (c.submissionMode === 'quota') {
    value = 'حتى اكتمال الحصة';
    hint = c.submissionNote || 'يُغلق الاستقبال عند بلوغ الحصة';
  } else if (c.submissionMode === 'windows') {
    value = 'جولات تقديم محددة';
    hint = c.submissionNote || 'الموعد النهائي للجولة غير محدد';
  }
  return { value, hint, tone: c.deadline ? 'deadline' : 'undated' };
}

function publicationParts(c) {
  let hint = 'لم يذكر تاريخ للنشر';
  if (c.publicationDate && c.publicationMonth) hint = 'تاريخ معلن · ' + monthLabel(c.publicationMonth);
  else if (c.publicationDate) hint = 'تاريخ نشر معلن';
  else if (c.publicationMonth) hint = 'شهر نشر معلن';
  return { value: publicationLabel(c), hint, tone: c.publicationDate || c.publicationMonth ? 'publication' : 'undated' };
}

function abstractText(c, now) {
  const value = c.abstractDeadline ? dateLabel(c.abstractDeadline) + (c.abstractDeadline < now ? ' · انتهى' : '') : 'غير محدد';
  const required = c.abstractRequired === true ? 'مطلوب' : c.abstractRequired === false ? 'غير مطلوب' : 'غير محدد';
  return value + ' · ' + required;
}

function noteBlock(c) {
  const note = el('div', 'note-block');
  note.append(el('span', 'note-title', 'ملاحظات النشر والشروط'), el('p', 'note-text', c.publicationNote));
  return note;
}

function linksRow(c) {
  const links = el('div', 'links');
  addLink(links, 'الإعلان الرسمي', c.url, 'link-button primary');
  if (c.submissionSource && c.submissionSource !== c.url) addLink(links, 'مصدر مواعيد التقديم', c.submissionSource);
  addLink(links, 'مصدر الرسوم', c.feeSource);
  addLink(links, 'مصدر تاريخ النشر', c.publicationSource);
  return links;
}

function renderCard(c, now) {
  const s = evaluate(c, now);
  const status = statusInfo(c, s);
  const card = el('article', 'call');
  card.classList.add('is-' + s.bucket);

  // Top bar: categories + status
  const top = el('div', 'cardtop');
  const tags = el('div', 'tags');
  for (const category of c.categories || []) tags.append(el('span', 'tag', category));
  if (!tags.childElementCount) tags.append(el('span', 'tag', 'بدون تخصص'));
  const badge = el('span', 'status status-' + status.tone, status.label);
  top.append(tags, badge);
  card.append(top);

  // Title block
  const main = el('div', 'card-main');
  main.append(el('div', 'card-kicker', 'دعوة لاستقبال البحوث'));
  main.append(el('h3', null, c.journal || 'بدون اسم'));
  const publisher = el('div', 'publisher', c.publisher || 'الناشر غير محدد');
  publisher.setAttribute('dir', 'auto');
  main.append(publisher);
  main.append(el('p', 'topic', c.topic || 'لا يوجد وصف للموضوع'));
  card.append(main);

  // Two headline dates
  const dates = el('div', 'key-dates');
  const dInfo = deadlineParts(c, now);
  const pInfo = publicationParts(c);
  dates.append(keyDate('آخر أجل للتقديم', dInfo.value, dInfo.hint, dInfo.tone));
  dates.append(keyDate('النشر المتوقع', pInfo.value, pInfo.hint, pInfo.tone));
  card.append(dates);

  const details = el('button', 'row-open', 'عرض التفاصيل والمصادر');
  details.addEventListener('click', () => openDetail(c, now));
  card.append(details);
  return card;
}

function renderRow(c, now, index) {
  const s = evaluate(c, now);
  const status = statusInfo(c, s);
  const tr = el('tr', 'call-row is-' + s.bucket);
  tr.dataset.index = String(index);
  const tdMain = el('td', 'cell-main');
  const titleWrap = el('div', 'row-title');
  titleWrap.append(el('strong', 'row-journal', c.journal || 'بدون اسم'));
  const tags = el('div', 'row-tags');
  for (const category of (c.categories || []).slice(0, 3)) tags.append(el('span', 'tag tag-sm', category));
  if (tags.childElementCount) titleWrap.append(tags);
  tdMain.append(titleWrap, el('span', 'row-publisher', c.publisher || 'الناشر غير محدد'));
  tr.append(tdMain);

  const d = deadlineParts(c, now);
  const tdDeadline = el('td', 'cell-date cell-deadline');
  tdDeadline.append(el('span', 'row-date', d.value), el('small', 'row-hint', d.hint));
  tr.append(tdDeadline);

  const p = publicationParts(c);
  const tdPub = el('td', 'cell-date');
  tdPub.append(el('span', 'row-date', p.value), el('small', 'row-hint', p.hint));
  tr.append(tdPub);

  const tdFee = el('td', 'cell-fee');
  tdFee.append(el('span', 'fee-pill' + (c.feeType === 'free' ? ' fee-free' : ''), feeTypeLabel(c.feeType)));
  tr.append(tdFee);

  const tdIndex = el('td', 'cell-indexing');
  const indexText = c.indexing || 'غير محدد';
  if (c.indexing && /scopus/i.test(c.indexing)) {
    const logo = el('img', 'indexing-logo');
    logo.src = 'scopus-logo.png';
    logo.alt = 'Scopus';
    logo.loading = 'lazy';
    logo.title = indexText;
    tdIndex.append(logo);
  } else {
    tdIndex.textContent = indexText.length > 46 ? indexText.slice(0, 46) + '…' : indexText;
    if (c.indexing) tdIndex.title = c.indexing;
  }
  tr.append(tdIndex);

  const tdStatus = el('td', 'cell-status');
  tdStatus.append(el('span', 'status status-' + status.tone, status.label));
  tr.append(tdStatus);

  const tdAction = el('td', 'cell-action');
  const btn = el('button', 'row-open', 'التفاصيل');
  btn.type = 'button';
  btn.setAttribute('aria-label', 'التفاصيل — ' + c.journal);
  btn.addEventListener('click', event => {
    event.stopPropagation();
    openDetail(c, now);
  });
  tdAction.append(btn);
  tr.append(tdAction);
  return tr;
}

function openDetail(c, now = today()) {
  const s = evaluate(c, now);
  const status = statusInfo(c, s);
  const dialog = $('detail');
  const body = $('modal-body');
  body.replaceChildren();

  const head = el('header', 'modal-head');
  const tags = el('div', 'tags');
  for (const category of c.categories || []) tags.append(el('span', 'tag', category));
  if (!tags.childElementCount) tags.append(el('span', 'tag', 'بدون تخصص'));
  head.append(tags, el('span', 'status status-' + status.tone, status.label));
  body.append(head);

  const titleWrap = el('div', 'modal-title');
  const heading = el('h2', null, c.journal || 'بدون اسم');
  heading.id = 'modal-title';
  heading.setAttribute('dir', 'auto');
  titleWrap.append(heading, el('div', 'publisher', c.publisher || 'الناشر غير محدد'), el('p', 'topic', c.topic || 'لا يوجد وصف للموضوع'));
  body.append(titleWrap);

  const dInfo = deadlineParts(c, now);
  const pInfo = publicationParts(c);
  const dates = el('div', 'key-dates modal-dates');
  dates.append(
    keyDate('آخر أجل للتقديم', dInfo.value, dInfo.hint, dInfo.tone),
    keyDate('النشر المتوقع', pInfo.value, pInfo.hint, pInfo.tone)
  );
  body.append(dates);

  const meta = el('div', 'meta-grid modal-meta');
  meta.append(
    metaItem('نوع النشر المجاني', feeTypeLabel(c.feeType)),
    metaItem('حالة السجل', statusLabel(c.status)),
    metaItem('الفهرسة', c.indexing, { wide: true }),
    metaItem('التصنيف', c.quartile),
    metaItem('فتح التقديم', c.openingDate ? dateLabel(c.openingDate) : null),
    ...(c.submissionNote ? [metaItem('نظام استقبال الأبحاث', c.submissionNote, { wide: true })] : []),
    metaItem('رسوم النشر', c.feeNote, { wide: true }),
    metaItem('إرسال الملخص', abstractText(c, now)),
    metaItem('تاريخ الإضافة', c.addedAt || null),
    metaItem('آخر تحقق', c.verifiedAt || null)
  );
  body.append(meta);

  if (c.publicationNote) body.append(noteBlock(c));
  body.append(linksRow(c));

  const bottom = el('div', 'modal-bottom');
  const stateText = s.bucket === 'window' ? 'ضمن نافذة النشر' : s.bucket === 'unknown' ? 'بانتظار تاريخ النشر' : s.bucket === 'beyond' ? 'بعد نافذة الستة أشهر' : s.bucket === 'pending' ? 'دعوة قيد التحقق' : 'غير متاحة حاليًا';
  bottom.append(el('span', 'verify', c.verifiedAt ? 'آخر تحقق: ' + c.verifiedAt : 'البيانات قيد التحقق'));
  bottom.append(el('span', 'state-chip state-' + s.bucket, stateText));
  body.append(bottom);

  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  body.parentElement.scrollTop = 0;
  dialog.scrollTop = 0;
}

function setView(mode, persist = true) {
  viewMode = mode === 'cards' ? 'cards' : 'table';
  $('table-view').hidden = viewMode !== 'table';
  $('cards').hidden = viewMode !== 'cards';
  const tableBtn = $('view-table-btn');
  const cardsBtn = $('view-cards-btn');
  tableBtn.setAttribute('aria-pressed', String(viewMode === 'table'));
  cardsBtn.setAttribute('aria-pressed', String(viewMode === 'cards'));
  tableBtn.classList.toggle('active', viewMode === 'table');
  cardsBtn.classList.toggle('active', viewMode === 'cards');
  if (persist) render();
  if (persist) { try { localStorage.setItem('radar-view', viewMode); } catch {} }
}

function normalizeSearch(value) {
  return value.toLowerCase().replace(/[ـً-ْ]/g, '').replace(/[إأآ]/g, 'ا');
}

function updateCategoryUI() {
  const count = selectedCategories.size;
  $('category-toggle-text').textContent = count === 0
    ? 'كل التخصصات'
    : count === 1
      ? [...selectedCategories][0]
      : countFormatter.format(count) + ' تخصصات مختارة';
  $('category-toggle').classList.toggle('has-value', count > 0);
  $('category-clear').hidden = count === 0;
}

function setupCategoryFilter() {
  const toggle = $('category-toggle');
  const panel = $('category-panel');
  const setOpen = open => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('click', event => {
    if (!panel.hidden && !event.target.closest('#category-select')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  $('category-options').addEventListener('change', event => {
    const box = event.target.closest('input[type="checkbox"]');
    if (!box) return;
    if (box.checked) selectedCategories.add(box.value);
    else selectedCategories.delete(box.value);
    updateCategoryUI();
    render();
  });
  $('category-clear').addEventListener('click', () => {
    selectedCategories.clear();
    for (const box of $('category-options').querySelectorAll('input[type="checkbox"]')) box.checked = false;
    updateCategoryUI();
    render();
  });
}

function render() {
  if (!data) return;
  const now = today();
  const entries = data.calls.map(c => ({ c, s: evaluate(c, now) }));

  $('total').textContent = countFormatter.format(entries.length);
  $('in-window').textContent = countFormatter.format(entries.filter(x => x.s.inWindow).length);
  $('soon').textContent = countFormatter.format(entries.filter(x => x.s.urgent).length);
  $('unknown').textContent = countFormatter.format(entries.filter(x => x.s.unknownPub && !x.s.inactive && !x.s.deadlineExpired).length);

  const q = normalizeSearch($('query').value.trim());
  const fee = $('fee').value;
  const status = $('status').value;
  const sort = $('sort').value;

  for (const button of document.querySelectorAll('.stat')) {
    button.setAttribute('aria-pressed', String(button.dataset.status === status));
  }

  const results = entries.filter(({ c, s }) => {
    if (q) {
      const haystack = [
        c.id, c.journal, c.publisher, c.topic, c.indexing, c.quartile, c.feeType, c.feeNote,
        c.publicationNote, c.status, c.verifiedAt, c.addedAt, c.url, c.feeSource, c.publicationSource,
        ...(c.categories || [])
      ].filter(Boolean).join(' ');
      if (!normalizeSearch(haystack).includes(q)) return false;
    }
    if (selectedCategories.size && !(c.categories || []).some(cat => selectedCategories.has(cat))) return false;
    if (fee && c.feeType !== fee) return false;
    if (status === 'window' && s.bucket !== 'window') return false;
    if (status === 'urgent' && !s.urgent) return false;
    if (status === 'unknown' && s.bucket !== 'unknown') return false;
    if (status === 'pending' && s.bucket !== 'pending') return false;
    if (status === 'beyond' && s.bucket !== 'beyond') return false;
    if (status === 'expired' && s.bucket !== 'expired') return false;
    return true;
  });

  const bucketOrder = { window: 0, unknown: 1, beyond: 2, pending: 3, expired: 4 };
  const deadlineKey = x => x.s.nextDeadline || '9999-12-31';
  const pubKey = x => publicationKey(x.c) || '9999-12-31';
  results.sort((a, b) => {
    if (sort === 'deadline') return deadlineKey(a).localeCompare(deadlineKey(b)) || a.c.journal.localeCompare(b.c.journal, 'ar');
    if (sort === 'publication') return pubKey(a).localeCompare(pubKey(b)) || deadlineKey(a).localeCompare(deadlineKey(b));
    if (sort === 'new') return (b.c.addedAt || '').localeCompare(a.c.addedAt || '') || deadlineKey(a).localeCompare(deadlineKey(b));
    if (sort === 'journal') return a.c.journal.localeCompare(b.c.journal, 'ar');
    return bucketOrder[a.s.bucket] - bucketOrder[b.s.bucket] ||
      (b.s.urgent ? 1 : 0) - (a.s.urgent ? 1 : 0) ||
      deadlineKey(a).localeCompare(deadlineKey(b)) ||
      a.c.journal.localeCompare(b.c.journal, 'ar');
  });

  $('count').textContent = countFormatter.format(results.length) + ' من ' + countFormatter.format(entries.length) + ' دعوة';

  currentResults = results.map(x => x.c);

  if (viewMode === 'table') {
    const tbody = $('table-body');
    const rows = document.createDocumentFragment();
    results.forEach(({ c }, index) => rows.append(renderRow(c, now, index)));
    if (!results.length) {
      const tr = el('tr', 'empty-row');
      const td = el('td');
      td.colSpan = 7;
      const empty = el('div', 'empty');
      empty.append(el('span', 'empty-icon', '⌕'), el('strong', null, 'لا توجد سجلات مطابقة'), el('p', null, 'جرّب تغيير التخصص أو كلمات البحث أو إعادة ضبط الفلاتر.'));
      td.append(empty);
      tr.append(td);
      rows.append(tr);
    }
    tbody.replaceChildren(rows);

    return;
  }
  const fragment = document.createDocumentFragment();
  for (const { c } of results) fragment.append(renderCard(c, now));
  if (!results.length) {
    const empty = el('div', 'empty');
    empty.append(el('span', 'empty-icon', '⌕'), el('strong', null, 'لا توجد سجلات مطابقة'), el('p', null, 'جرّب تغيير التخصص أو كلمات البحث أو إعادة ضبط الفلاتر.'));
    fragment.append(empty);
  }
  $('cards').replaceChildren(fragment);
}

async function load(manual = false) {
  if (loading) return;
  loading = true;
  $('refresh').disabled = true;
  $('opportunities').setAttribute('aria-busy', 'true');
  try {
    const res = await fetch('calls.json', { cache: 'no-store' });
    if (!res.ok) throw Error('HTTP ' + res.status);
    const fresh = await res.json();
    if (!Array.isArray(fresh.calls) ||
        !fresh.calls.every(c => typeof c.journal === 'string' && Array.isArray(c.categories))) throw Error('Invalid data');
    data = fresh;

    const categoryOptions = $('category-options');
    const previous = new Set(selectedCategories);
    categoryOptions.replaceChildren();
    const allCategories = [...new Set(data.calls.flatMap(c => c.categories))].sort((a, b) => a.localeCompare(b, 'ar'));
    selectedCategories.clear();
    for (const category of allCategories) {
      const option = el('label', 'multi-option');
      const box = el('input');
      box.type = 'checkbox';
      box.value = category;
      box.checked = previous.has(category);
      if (box.checked) selectedCategories.add(category);
      option.append(box, el('span', null, category));
      categoryOptions.append(option);
    }
    updateCategoryUI();
    $('updated').textContent = 'آخر تحديث للبيانات: ' + (data.updatedAt || 'غير محدد');
    $('source').textContent = data.sourceNote || '';
    $('notice').classList.remove('error');
    $('notice').textContent = manual ? 'تم تحديث البيانات من الملف بنجاح.' : '';
    render();
  } catch (error) {
    $('notice').classList.add('error');
    $('notice').textContent = 'تعذّر تحميل calls.json. شغّل الموقع عبر الخادم المحلي وتحقق من الملف.';
    if (!data) $('updated').textContent = 'تعذّر تحميل البيانات';
  } finally {
    loading = false;
    $('refresh').disabled = false;
    $('opportunities').removeAttribute('aria-busy');
  }
}

setupCategoryFilter();
updateCategoryUI();
for (const id of ['query', 'fee', 'status', 'sort']) {
  $(id).addEventListener(id === 'query' ? 'input' : 'change', render);
}
$('clear').addEventListener('click', () => {
  $('query').value = '';
  selectedCategories.clear();
  for (const box of $('category-options').querySelectorAll('input[type="checkbox"]')) box.checked = false;
  updateCategoryUI();
  $('fee').value = '';
  $('status').value = '';
  $('sort').value = 'priority';
  render();
});
$('refresh').addEventListener('click', () => load(true));
window.addEventListener('focus', () => load());
setInterval(() => load(), 60000);

// View switch + detail dialog
const savedView = (() => { try { return localStorage.getItem('radar-view'); } catch { return null; } })();
const compact = matchMedia('(max-width: 1240px)');
setView(savedView || (compact.matches ? 'cards' : 'table'), false);
for (const button of document.querySelectorAll('.stat')) {
  button.addEventListener('click', () => {
    $('status').value = button.dataset.status;
    render();
    $('opportunities').scrollIntoView();
  });
}
$('view-table-btn').addEventListener('click', () => setView('table'));
$('view-cards-btn').addEventListener('click', () => setView('cards'));

$('table-body').addEventListener('click', event => {
  const row = event.target.closest('tr.call-row');
  if (!row) return;
  const record = currentResults[Number(row.dataset.index)];
  if (record) openDetail(record);
});
$('modal-close').addEventListener('click', () => $('detail').close());
$('detail').addEventListener('click', event => {
  if (event.target === $('detail')) $('detail').close();
});

(function initTheme() {
  const saved = (() => { try { return localStorage.getItem('radar-theme'); } catch { return null; } })();
  if (saved === 'dark' || saved === 'light') document.documentElement.dataset.theme = saved;
  const button = $('theme');
  const sync = () => {
    const dark = document.documentElement.dataset.theme === 'dark' ||
      (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    button.title = dark ? "الوضع النهاري" : "الوضع الليلي";
    button.textContent = dark ? '☀' : '☾';
    button.setAttribute('aria-label', dark ? 'تبديل الوضع النهاري' : 'تبديل الوضع الليلي');
  };
  sync();
  button.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme === 'dark' ||
      (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('radar-theme', document.documentElement.dataset.theme); } catch {}
    sync();
  });
})();

load();
