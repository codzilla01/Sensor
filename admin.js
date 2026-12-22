/* ============================================================
   لوحة تحكم سينسور — admin.js
   إدارة المتجر والمحتوى والرسائل (SPA بسيط مع Hash Router)
   ============================================================ */
'use strict';

// ---------------------------------------------------------------- helpers

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

function esc(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmtDate(iso) {
    if (!iso) return '—';
    try {
        return new Date(iso).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' });
    } catch (e) {
        return iso;
    }
}

function toast(message, type) {
    const box = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'success');
    el.innerHTML = '<i class="fas ' + (type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + esc(message);
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 3200);
    setTimeout(() => el.remove(), 3600);
}

function setSaving(on) {
    $('#save-indicator').classList.toggle('hidden', !on);
}

function openModal(html, wide) {
    const modal = $('#modal');
    const card = $('#modal-card');
    card.className = 'modal-card' + (wide ? ' wide' : '');
    card.innerHTML = html;
    modal.classList.remove('hidden');
}

function closeModal() {
    $('#modal').classList.add('hidden');
    $('#modal-card').innerHTML = '';
}

// ---------------------------------------------------------------- api

const TOKEN_KEY = 'sensor-admin-token';
let token = localStorage.getItem(TOKEN_KEY) || '';

async function api(path, options) {
    const opts = options || {};
    const headers = { 'Accept': 'application/json', ...(opts.headers || {}) };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';

    let res;
    try {
        res = await fetch(path, {
            method: opts.method || 'GET',
            headers,
            body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
        });
    } catch (e) {
        throw new Error('تعذر الاتصال بالسيرفر');
    }

    let data = {};
    try { data = await res.json(); } catch (e) { /* empty */ }

    if (res.status === 401) {
        if (path !== '/api/login') logout();
        const err = new Error(path === '/api/login' ? (data.error || 'رمز المصادقة غير صحيح') : 'انتهت الجلسة، سجل الدخول مرة أخرى');
        err.status = res.status;
        throw err;
    }
    if (!res.ok) {
        const msg = data.code === 'READ_ONLY'
            ? 'التخزين السحابي غير مفعّل على هذه الاستضافة — فعّل Vercel KV (Marketplace ← Upstash) أو استخدم التصدير من الإعدادات'
            : (data.error || 'فشل الطلب (' + res.status + ')');
        const err = new Error(msg);
        err.code = data.code;
        err.status = res.status;
        throw err;
    }
    return data;
}

// ---------------------------------------------------------------- state

const state = {
    db: null,
    page: 'overview',
    msgFilter: 'all',
    msgSearch: '',
    prodSearch: '',
    prodCat: 'all',
    contentTab: 'hero'
};

async function loadState() {
    state.db = await api('/api/admin/state');
    updateMessagesBadge();
}

function updateMessagesBadge() {
    const badge = $('#messages-badge');
    const news = (state.db && state.db.messages || []).filter((m) => m.status === 'new').length;
    badge.textContent = news;
    badge.classList.toggle('hidden', news === 0);
}

// ---------------------------------------------------------------- auth views

function showLogin() {
    $('#login-screen').classList.remove('hidden');
    $('#app').classList.add('hidden');
}

function showApp() {
    $('#login-screen').classList.add('hidden');
    $('#app').classList.remove('hidden');
}

function logout() {
    token = '';
    localStorage.removeItem(TOKEN_KEY);
    showLogin();
}

$('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = $('#login-password').value;
    const btn = $('#login-btn');
    btn.disabled = true;
    $('#login-error').classList.add('hidden');
    try {
        const data = await api('/api/login', { method: 'POST', body: { password, code: $('#login-code').value.trim() } });
        if (data.setupRequired) {
            $('#totp-setup').classList.remove('hidden');
            $('#login-code').required = true;
            $('#login-code').focus();
            $('#totp-qr').innerHTML = '';
            if (typeof QRCode !== 'undefined') {
                new QRCode($('#totp-qr'), { text: data.otpauthUri, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M });
            } else {
                $('#totp-qr').textContent = 'تعذر تحميل رمز QR. أعد تحميل الصفحة.';
            }
            return;
        }
        token = data.token;
        localStorage.setItem(TOKEN_KEY, token);
        await loadState();
        showApp();
        route();
        toast('تم تسجيل الدخول بنجاح');
    } catch (err) {
        const el = $('#login-error');
        const msg = (err && err.status === 401) ? 'كلمة المرور أو رمز المصادقة غير صحيح' : ((err && err.message) || 'تعذر تسجيل الدخول');
        el.innerHTML = '<i class="fas fa-exclamation-circle"></i> ' + esc(msg);
        el.classList.remove('hidden');
    } finally {
        btn.disabled = false;
    }
});

$('#logout-btn').addEventListener('click', logout);

// ---------------------------------------------------------------- router

const PAGES = {
    overview: { title: 'نظرة عامة', sub: 'ملخص المتجر والنشاط الأخير', render: renderOverview },
    products: { title: 'إدارة المنتجات', sub: 'إضافة وتعديل وحذف منتجات المتجر', render: renderProducts },
    categories: { title: 'الفئات', sub: 'تنظيم فئات المنتجات', render: renderCategories },
    content: { title: 'محتوى الموقع', sub: 'التعديل على نصوص الموقع بالعربية والإنجليزية', render: renderContent },
    messages: { title: 'الرسائل الواردة', sub: 'طلبات واستفسارات العملاء من الموقع', render: renderMessages },
    settings: { title: 'الإعدادات', sub: 'بيانات التواصل وكلمة المرور', render: renderSettings }
};

function route() {
    const hash = (location.hash || '#/overview').replace('#/', '');
    const page = PAGES[hash] ? hash : 'overview';
    state.page = page;
    $$('.nav-item[data-page]').forEach((el) => el.classList.toggle('active', el.dataset.page === page));
    $('#page-title').textContent = PAGES[page].title;
    $('#page-sub').textContent = PAGES[page].sub;
    PAGES[page].render();
    closeSidebar();
}

window.addEventListener('hashchange', () => {
    if (token) route();
});

// mobile sidebar
function closeSidebar() {
    $('#sidebar').classList.remove('open');
    $('#sidebar-overlay').classList.remove('show');
}
$('#menu-toggle').addEventListener('click', () => {
    $('#sidebar').classList.add('open');
    $('#sidebar-overlay').classList.add('show');
});
$('#sidebar-overlay').addEventListener('click', closeSidebar);

// ---------------------------------------------------------------- shared data

const SECTORS = [
    { id: 'hospital', label: 'مستشفيات' },
    { id: 'mall', label: 'مولات' },
    { id: 'hotel', label: 'فنادق' }
];

const SPEC_KEYS = [
    { id: 'motor', label: 'الموتور' },
    { id: 'weight', label: 'أقصى وزن' },
    { id: 'width', label: 'أقصى عرض' },
    { id: 'speed', label: 'سرعة الفتح' },
    { id: 'power', label: 'التغذية الكهربائية' },
    { id: 'noise', label: 'مستوى الضوضاء' },
    { id: 'range', label: 'مدى الكشف' },
    { id: 'fire', label: 'مقاومة الحريق' },
    { id: 'warranty', label: 'الضمان' }
];

const CATEGORY_TITLES = {
    sliding: 'أبواب منزلقة', hermetic: 'أبواب هيرميتية', fire: 'ضد الحريق',
    swing: 'أحادية الطرف', telescopic: 'تلسكوبية', curved: 'مقوّسة',
    shutter: 'شتر وروولات', parts: 'قطع غيار وحساسات'
};

function biVal(v) {
    if (v && typeof v === 'object') return v.ar != null && v.ar !== '' ? v.ar : (v.en || '');
    return v || '';
}

// ---------------------------------------------------------------- overview

async function renderOverview() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    const db = state.db;
    const products = db.products || [];
    const messages = db.messages || [];
    const newMsgs = messages.filter((m) => m.status === 'new').length;
    const featured = products.find((p) => p.featured);
    const activeCount = products.filter((p) => p.active !== false).length;

    el.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-icon bg-blue"><i class="fas fa-box-open"></i></div>
                <div><div class="stat-value">${activeCount}</div><div class="stat-label">منتج معروض (${products.length} إجمالي)</div></div>
            </div>
            <div class="stat-card">
                <div class="stat-icon bg-purple"><i class="fas fa-tags"></i></div>
                <div><div class="stat-value">${(db.categories || []).length}</div><div class="stat-label">فئة منتجات</div></div>
            </div>
            <div class="stat-card">
                <div class="stat-icon bg-amber"><i class="fas fa-envelope"></i></div>
                <div><div class="stat-value">${messages.length}</div><div class="stat-label">رسالة واردة</div></div>
            </div>
            <div class="stat-card">
                <div class="stat-icon bg-red"><i class="fas fa-bell"></i></div>
                <div><div class="stat-value">${newMsgs}</div><div class="stat-label">رسالة جديدة</div></div>
            </div>
        </div>

        <div class="card">
            <h2 class="card-title">إجراءات سريعة</h2>
            <p class="card-title card-sub">اختصر الطريق إلى أكثر المهام استخدامًا</p>
            <div class="quick-actions">
                <a href="#/products" class="btn btn-primary"><i class="fas fa-plus"></i> إضافة منتج</a>
                <a href="#/messages" class="btn btn-ghost"><i class="fas fa-envelope"></i> عرض الرسائل</a>
                <a href="#/content" class="btn btn-ghost"><i class="fas fa-pen-to-square"></i> تعديل محتوى الموقع</a>
                <a href="/" target="_blank" rel="noopener" class="btn btn-ghost"><i class="fas fa-up-right-from-square"></i> معاينة الموقع</a>
            </div>
        </div>

        ${featured ? `
        <div class="card">
            <h2 class="card-title">المنتج المميز الحالي</h2>
            <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
                <img src="${esc(featured.img)}" alt="" class="image-preview" onerror="this.style.visibility='hidden'">
                <div style="flex:1;min-width:200px">
                    <div class="cell-title">${esc(biVal(featured.name))}</div>
                    <div class="cell-sub">كود الموديل: ${esc(featured.id)} · الفئة: ${esc(CATEGORY_TITLES[featured.cat] || featured.cat)}</div>
                </div>
                <a href="#/products" class="btn btn-ghost btn-sm"><i class="fas fa-pen"></i> تعديل</a>
            </div>
        </div>` : ''}

        <div class="card">
            <h2 class="card-title">أحدث الرسائل</h2>
            <div class="table-card">
                ${messages.length ? `
                <table class="table">
                    <thead><tr><th>الاسم</th><th>الجوال</th><th>الرسالة</th><th>التاريخ</th><th>الحالة</th></tr></thead>
                    <tbody>
                        ${messages.slice(0, 5).map((m) => `
                        <tr>
                            <td class="cell-title">${esc(m.name)}</td>
                            <td dir="ltr">${esc(m.phone)}</td>
                            <td style="max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.message)}</td>
                            <td>${fmtDate(m.createdAt)}</td>
                            <td>${m.status === 'new' ? '<span class="badge badge-green">جديدة</span>' : '<span class="badge badge-slate">مقروءة</span>'}</td>
                        </tr>`).join('')}
                    </tbody>
                </table>` : '<div class="empty-state"><i class="fas fa-inbox"></i><div>لا توجد رسائل بعد</div></div>'}
            </div>
        </div>`;
}

// ---------------------------------------------------------------- products

async function renderProducts() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    drawProductsPage();
}

function drawProductsPage() {
    const el = $('#page-content');
    const db = state.db;
    const cats = db.categories || [];
    let products = (db.products || []).slice().sort((a, b) => (a.rank || 999) - (b.rank || 999));

    if (state.prodCat !== 'all') products = products.filter((p) => p.cat === state.prodCat);
    if (state.prodSearch) {
        const q = state.prodSearch.toLowerCase();
        products = products.filter((p) =>
            (p.id + ' ' + biVal(p.name) + ' ' + biVal(p.name && p.name.en)).toLowerCase().includes(q));
    }

    el.innerHTML = `
        <div class="toolbar">
            <div class="grow input-with-icon">
                <i class="fas fa-search"></i>
                <input id="prod-search" class="field" placeholder="بحث بالاسم أو كود الموديل..." value="${esc(state.prodSearch)}">
            </div>
            <select id="prod-cat-filter" class="field" style="width:auto">
                <option value="all">كل الفئات</option>
                ${cats.map((c) => `<option value="${esc(c.id)}" ${state.prodCat === c.id ? 'selected' : ''}>${esc(biVal(c.label))}</option>`).join('')}
            </select>
            <button id="add-product-btn" class="btn btn-primary"><i class="fas fa-plus"></i> منتج جديد</button>
        </div>

        <div class="card table-card">
            ${products.length ? `
            <table class="table">
                <thead>
                    <tr>
                        <th>الصورة</th><th>المنتج</th><th>الفئة</th><th>الحالة</th><th>الترتيب</th><th>إجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map((p) => `
                    <tr>
                        <td><img class="thumb" src="${esc(p.img)}" alt="" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22/>'"></td>
                        <td>
                            <div class="cell-title">${esc(biVal(p.name))}</div>
                            <div class="cell-sub">${esc(p.id)}</div>
                        </td>
                        <td><span class="badge badge-blue">${esc((cats.find((c) => c.id === p.cat) || {}).label ? biVal((cats.find((c) => c.id === p.cat) || {}).label) : (p.cat || '—'))}</span></td>
                        <td>
                            ${p.active !== false ? '<span class="badge badge-green">معروض</span>' : '<span class="badge badge-slate">مخفي</span>'}
                            ${p.featured ? '<span class="badge badge-amber"><i class="fas fa-crown"></i> مميز</span>' : ''}
                            ${p.isNew ? '<span class="badge badge-blue">جديد</span>' : ''}
                        </td>
                        <td>${esc(p.rank)}</td>
                        <td>
                            <div class="row-actions">
                                <button class="icon-btn" data-action="edit-product" data-id="${esc(p.id)}" title="تعديل"><i class="fas fa-pen"></i></button>
                                <button class="icon-btn danger" data-action="delete-product" data-id="${esc(p.id)}" title="حذف"><i class="fas fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>`).join('')}
                </tbody>
            </table>` : '<div class="empty-state"><i class="fas fa-box-open"></i><div>لا توجد منتجات مطابقة</div></div>'}
        </div>`;

    $('#prod-search').addEventListener('input', (e) => { state.prodSearch = e.target.value; drawProductsPage(); });
    $('#prod-cat-filter').addEventListener('change', (e) => { state.prodCat = e.target.value; drawProductsPage(); });
    $('#add-product-btn').addEventListener('click', () => openProductEditor(null));
}

function specValueParts(v) {
    if (v && typeof v === 'object') return [v.ar || '', v.en || ''];
    return [v || '', v || ''];
}

function openProductEditor(id) {
    const db = state.db;
    const p = id ? db.products.find((x) => x.id === id) : null;
    const cats = db.categories || [];
    const sectors = (p && p.sectors) || [];

    const specRows = Object.keys((p && p.specs) || {}).map((k) => {
        const [ar, en] = specValueParts(p.specs[k]);
        return specRowHtml(k, ar, en);
    }).join('');

    openModal(`
        <div class="modal-head">
            <h3 class="modal-title">${p ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
            <button class="modal-close" data-action="close-modal"><i class="fas fa-times"></i></button>
        </div>
        <div class="modal-body">
            <div class="form-grid">
                <div>
                    <label class="field-label">كود الموديل *</label>
                    <input id="p-id" class="field" value="${esc(p ? p.id : '')}" placeholder="مثال: SD-2200" ${p ? 'disabled' : ''}>
                </div>
                <div>
                    <label class="field-label">الفئة *</label>
                    <select id="p-cat" class="field">
                        ${cats.map((c) => `<option value="${esc(c.id)}" ${p && p.cat === c.id ? 'selected' : ''}>${esc(biVal(c.label))}</option>`).join('')}
                    </select>
                </div>
                <div class="full">
                    <label class="field-label">اسم المنتج *</label>
                    <div class="bi-input">
                        <div><span class="lang-tag">عربي</span><input id="p-name-ar" class="field" value="${esc(p ? biVal(p.name) : '')}"></div>
                        <div><span class="lang-tag">EN</span><input id="p-name-en" class="field" dir="ltr" value="${esc(p && p.name ? p.name.en || '' : '')}"></div>
                    </div>
                </div>
                <div class="full">
                    <label class="field-label">العنوان الفرعي</label>
                    <div class="bi-input">
                        <div><span class="lang-tag">عربي</span><input id="p-tag-ar" class="field" value="${esc(p ? biVal(p.tagline) : '')}"></div>
                        <div><span class="lang-tag">EN</span><input id="p-tag-en" class="field" dir="ltr" value="${esc(p && p.tagline ? p.tagline.en || '' : '')}"></div>
                    </div>
                </div>
                <div class="full">
                    <label class="field-label">الوصف</label>
                    <div class="bi-input">
                        <div><span class="lang-tag">عربي</span><textarea id="p-desc-ar" class="field">${esc(p ? biVal(p.desc) : '')}</textarea></div>
                        <div><span class="lang-tag">EN</span><textarea id="p-desc-en" class="field" dir="ltr">${esc(p && p.desc ? p.desc.en || '' : '')}</textarea></div>
                    </div>
                </div>
                <div class="full">
                    <label class="field-label">صورة المنتج</label>
                    <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
                        <img id="p-img-preview" class="image-preview" src="${esc(p ? p.img : '')}" alt="" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22/>'">
                        <div style="flex:1;min-width:220px">
                            <input id="p-img" class="field" dir="ltr" value="${esc(p ? p.img : '')}" placeholder="images/products/... أو رابط URL">
                            <div class="hint" style="margin-top:8px">
                                <label class="btn btn-ghost btn-sm" style="cursor:pointer">
                                    <i class="fas fa-cloud-arrow-up"></i> رفع صورة من الجهاز
                                    <input id="p-img-file" type="file" accept="image/*" style="display:none">
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="full">
                    <label class="field-label">القطاعات المستهدفة</label>
                    <div style="display:flex;gap:18px;flex-wrap:wrap">
                        ${SECTORS.map((s) => `
                        <label class="checkbox-row">
                            <input type="checkbox" class="p-sector" value="${s.id}" ${sectors.includes(s.id) ? 'checked' : ''}>
                            ${s.label}
                        </label>`).join('')}
                    </div>
                </div>
                <div>
                    <label class="field-label">ترتيب العرض</label>
                    <input id="p-rank" type="number" class="field" value="${p ? esc(p.rank) : '999'}" min="1">
                </div>
                <div>
                    <label class="field-label">خيارات</label>
                    <div style="display:flex;flex-direction:column;gap:9px;padding-top:6px">
                        <label class="checkbox-row"><input type="checkbox" id="p-featured" ${p && p.featured ? 'checked' : ''}> منتج مميز (البانر)</label>
                        <label class="checkbox-row"><input type="checkbox" id="p-isnew" ${p && p.isNew ? 'checked' : ''}> جديد</label>
                        <label class="checkbox-row"><input type="checkbox" id="p-active" ${!p || p.active !== false ? 'checked' : ''}> معروض في الموقع</label>
                    </div>
                </div>
                <div class="full">
                    <label class="field-label">المواصفات الفنية</label>
                    <div id="specs-rows">${specRows}</div>
                    <button type="button" class="btn btn-ghost btn-sm" id="add-spec-btn"><i class="fas fa-plus"></i> إضافة مواصفة</button>
                </div>
            </div>
        </div>
        <div class="modal-foot">
            <button class="btn btn-ghost" data-action="close-modal">إلغاء</button>
            <button class="btn btn-primary" id="save-product-btn"><i class="fas fa-floppy-disk"></i> ${p ? 'حفظ التعديلات' : 'إضافة المنتج'}</button>
        </div>`, true);

    const imgInput = $('#p-img');
    imgInput.addEventListener('input', () => { $('#p-img-preview').src = imgInput.value; });

    $('#p-img-file').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 15 * 1024 * 1024) { toast('حجم الصورة كبير (الحد 15MB)', 'error'); return; }
        const reader = new FileReader();
        reader.onload = async () => {
            try {
                setSaving(true);
                const data = await api('/api/admin/settings?action=upload', { method: 'POST', body: { filename: file.name, dataUrl: reader.result } });
                imgInput.value = data.url;
                $('#p-img-preview').src = data.url;
                toast('تم رفع الصورة');
            } catch (err) {
                toast(err.message, 'error');
            } finally {
                setSaving(false);
            }
        };
        reader.readAsDataURL(file);
    });

    $('#add-spec-btn').addEventListener('click', () => {
        $('#specs-rows').insertAdjacentHTML('beforeend', specRowHtml('', '', ''));
    });

    $('#save-product-btn').addEventListener('click', async () => {
        const isNewProduct = !p;
        const body = {
            id: $('#p-id').value.trim(),
            cat: $('#p-cat').value,
            name: { ar: $('#p-name-ar').value.trim(), en: $('#p-name-en').value.trim() },
            tagline: { ar: $('#p-tag-ar').value.trim(), en: $('#p-tag-en').value.trim() },
            desc: { ar: $('#p-desc-ar').value.trim(), en: $('#p-desc-en').value.trim() },
            img: $('#p-img').value.trim(),
            sectors: $$('.p-sector:checked').map((c) => c.value),
            rank: Number($('#p-rank').value) || 999,
            featured: $('#p-featured').checked,
            isNew: $('#p-isnew').checked,
            active: $('#p-active').checked,
            specs: {}
        };

        $$('#specs-rows .spec-row').forEach((row) => {
            const key = $('.spec-key', row).value;
            const ar = $('.spec-ar', row).value.trim();
            const en = $('.spec-en', row).value.trim();
            if (key && (ar || en)) body.specs[key] = { ar, en };
        });

        if (!body.id || !body.name.ar) { toast('كود الموديل واسم المنتج مطلوبان', 'error'); return; }
        if (body.featured) {
            const other = (state.db.products || []).find((x) => x.featured && x.id !== body.id);
            if (other && !confirm('يوجد منتج مميز آخر (' + other.id + '). سيتحوّل لمنتج عادي. هل تريد المتابعة؟')) return;
        }

        try {
            setSaving(true);
            if (isNewProduct) {
                await api('/api/admin/product', { method: 'POST', body });
                toast('تمت إضافة المنتج');
            } else {
                await api('/api/admin/product?id=' + encodeURIComponent(body.id), { method: 'PUT', body });
                toast('تم حفظ التعديلات');
            }
            closeModal();
            await loadState();
            drawProductsPage();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });
}

function specRowHtml(key, ar, en) {
    return `
    <div class="spec-row">
        <select class="field spec-key">
            <option value="">— اختر المواصفة —</option>
            ${SPEC_KEYS.map((s) => `<option value="${s.id}" ${key === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}
        </select>
        <input class="field spec-ar" placeholder="القيمة (عربي)" value="${esc(ar)}">
        <input class="field spec-en" dir="ltr" placeholder="Value (EN)" value="${esc(en)}">
        <button type="button" class="icon-btn danger" onclick="this.closest('.spec-row').remove()"><i class="fas fa-trash"></i></button>
    </div>`;
}

// delete product
document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'close-modal') {
        closeModal();
    } else if (action === 'edit-product') {
        openProductEditor(btn.dataset.id);
    } else if (action === 'delete-product') {
        if (!confirm('هل أنت متأكد من حذف المنتج ' + btn.dataset.id + '؟')) return;
        try {
            await api('/api/admin/product?id=' + encodeURIComponent(btn.dataset.id), { method: 'DELETE' });
            toast('تم حذف المنتج');
            await loadState();
            drawProductsPage();
        } catch (err) {
            toast(err.message, 'error');
        }
    } else if (action === 'edit-category') {
        openCategoryEditor(btn.dataset.id);
    } else if (action === 'delete-category') {
        if (!confirm('هل أنت متأكد من حذف هذه الفئة؟')) return;
        try {
            await api('/api/admin/category?id=' + encodeURIComponent(btn.dataset.id), { method: 'DELETE' });
            toast('تم حذف الفئة');
            await loadState();
            renderCategories();
        } catch (err) {
            toast(err.message, 'error');
        }
    } else if (action === 'view-message') {
        viewMessage(btn.dataset.id);
    } else if (action === 'delete-message') {
        if (!confirm('هل تريد حذف هذه الرسالة؟')) return;
        try {
            await api('/api/messages?id=' + encodeURIComponent(btn.dataset.id), { method: 'DELETE' });
            toast('تم حذف الرسالة');
            await loadState();
            renderMessages();
        } catch (err) {
            toast(err.message, 'error');
        }
    } else if (action === 'mark-read') {
        try {
            await api('/api/messages?id=' + encodeURIComponent(btn.dataset.id), { method: 'PUT', body: { status: 'read' } });
            closeModal();
            await loadState();
            renderMessages();
        } catch (err) {
            toast(err.message, 'error');
        }
    }
});

// ---------------------------------------------------------------- categories

async function renderCategories() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    const cats = state.db.categories || [];
    const products = state.db.products || [];

    el.innerHTML = `
        <div class="toolbar">
            <div class="grow"></div>
            <button id="add-cat-btn" class="btn btn-primary"><i class="fas fa-plus"></i> فئة جديدة</button>
        </div>
        <div class="card table-card">
            ${cats.length ? `
            <table class="table">
                <thead><tr><th>الفئة</th><th>المعرف</th><th>عدد المنتجات</th><th>إجراءات</th></tr></thead>
                <tbody>
                    ${cats.map((c) => `
                    <tr>
                        <td>
                            <div class="cell-title">${esc(biVal(c.label))}</div>
                            <div class="cell-sub" dir="ltr">${esc(c.label ? c.label.en || '' : '')}</div>
                        </td>
                        <td><code>${esc(c.id)}</code></td>
                        <td><span class="badge badge-slate">${products.filter((p) => p.cat === c.id).length} منتج</span></td>
                        <td>
                            <div class="row-actions">
                                <button class="icon-btn" data-action="edit-category" data-id="${esc(c.id)}" title="تعديل"><i class="fas fa-pen"></i></button>
                                <button class="icon-btn danger" data-action="delete-category" data-id="${esc(c.id)}" title="حذف"><i class="fas fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>`).join('')}
                </tbody>
            </table>` : '<div class="empty-state"><i class="fas fa-tags"></i><div>لا توجد فئات</div></div>'}
        </div>`;

    $('#add-cat-btn').addEventListener('click', () => openCategoryEditor(null));
}

function openCategoryEditor(id) {
    const c = id ? (state.db.categories || []).find((x) => x.id === id) : null;
    openModal(`
        <div class="modal-head">
            <h3 class="modal-title">${c ? 'تعديل الفئة' : 'فئة جديدة'}</h3>
            <button class="modal-close" data-action="close-modal"><i class="fas fa-times"></i></button>
        </div>
        <div class="modal-body">
            <div class="form-grid">
                <div class="full">
                    <label class="field-label">المعرف (بالإنجليزية، بدون مسافات) *</label>
                    <input id="c-id" class="field" dir="ltr" value="${esc(c ? c.id : '')}" placeholder="e.g. automatic-gates" ${c ? 'disabled' : ''}>
                    <div class="hint">يُستخدم في ربط المنتجات بالفئة، مثل: sliding, parts...</div>
                </div>
                <div class="full">
                    <label class="field-label">اسم الفئة *</label>
                    <div class="bi-input">
                        <div><span class="lang-tag">عربي</span><input id="c-label-ar" class="field" value="${esc(c ? biVal(c.label) : '')}"></div>
                        <div><span class="lang-tag">EN</span><input id="c-label-en" class="field" dir="ltr" value="${esc(c && c.label ? c.label.en || '' : '')}"></div>
                    </div>
                </div>
            </div>
        </div>
        <div class="modal-foot">
            <button class="btn btn-ghost" data-action="close-modal">إلغاء</button>
            <button class="btn btn-primary" id="save-cat-btn"><i class="fas fa-floppy-disk"></i> حفظ</button>
        </div>`);

    $('#save-cat-btn').addEventListener('click', async () => {
        const body = {
            id: $('#c-id').value.trim(),
            label: { ar: $('#c-label-ar').value.trim(), en: $('#c-label-en').value.trim() }
        };
        if (!body.id || !body.label.ar) { toast('المعرف واسم الفئة مطلوبان', 'error'); return; }
        try {
            setSaving(true);
            if (c) await api('/api/admin/category?id=' + encodeURIComponent(c.id), { method: 'PUT', body });
            else await api('/api/admin/category', { method: 'POST', body });
            toast('تم حفظ الفئة');
            closeModal();
            await loadState();
            renderCategories();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });
}

// ---------------------------------------------------------------- content

const CONTENT_TABS = [
    {
        id: 'hero', title: 'الواجهة الرئيسية', icon: 'fas fa-home',
        fields: [
            { key: 'hero_headline', label: 'العنوان الرئيسي', type: 'textarea', hint: 'يدعم HTML: مثل <br/> و <span class="text-cyan-300">...' },
            { key: 'hero_subtext', label: 'النص الفرعي', type: 'textarea' }
        ]
    },
    {
        id: 'about', title: 'من نحن', icon: 'fas fa-info-circle',
        fields: [
            { key: 'about_heading', label: 'العنوان الرئيسي', type: 'text' },
            { key: 'about_description', label: 'الوصف', type: 'textarea' },
            { key: 'about_vision_title', label: 'عنوان الرؤية', type: 'text' },
            { key: 'about_vision_desc', label: 'نص الرؤية', type: 'textarea' },
            { key: 'about_mission_title', label: 'عنوان الرسالة', type: 'text' },
            { key: 'about_mission_desc', label: 'نص الرسالة', type: 'textarea' },
            { key: 'about_values_title', label: 'عنوان القيم', type: 'text' },
            { key: 'about_values_desc', label: 'نص القيم', type: 'textarea' }
        ]
    },
    {
        id: 'services', title: 'الخدمات', icon: 'fas fa-tools',
        fields: [
            { key: 'services_heading', label: 'عنوان القسم', type: 'text' },
            { key: 'service1_title', label: 'الخدمة 1 — العنوان', type: 'text' },
            { key: 'service1_desc', label: 'الخدمة 1 — الوصف', type: 'textarea' },
            { key: 'service2_title', label: 'الخدمة 2 — العنوان', type: 'text' },
            { key: 'service2_desc', label: 'الخدمة 2 — الوصف', type: 'textarea' },
            { key: 'service3_title', label: 'الخدمة 3 — العنوان', type: 'text' },
            { key: 'service3_desc', label: 'الخدمة 3 — الوصف', type: 'textarea' },
            { key: 'service4_title', label: 'الخدمة 4 — العنوان', type: 'text' },
            { key: 'service4_desc', label: 'الخدمة 4 — الوصف', type: 'textarea' }
        ]
    },
    {
        id: 'gallery', title: 'المعرض التفاعلي', icon: 'fas fa-images',
        fields: [
            { key: 'gallery_heading', label: 'عنوان القسم', type: 'text' },
            { key: 'gallery_desc', label: 'وصف القسم', type: 'textarea' }
        ]
    },
    {
        id: 'supply', title: 'التوريدات', icon: 'fas fa-building',
        fields: [
            { key: 'supply_heading', label: 'عنوان القسم', type: 'text' },
            { key: 'supply_desc', label: 'وصف القسم', type: 'textarea' },
            { key: 'supply_hospital_title', label: 'المستشفيات — العنوان', type: 'text' },
            { key: 'supply_hospital_desc', label: 'المستشفيات — الوصف', type: 'textarea' },
            { key: 'supply_mall_title', label: 'المولات — العنوان', type: 'text' },
            { key: 'supply_mall_desc', label: 'المولات — الوصف', type: 'textarea' },
            { key: 'supply_hotel_title', label: 'الفنادق — العنوان', type: 'text' },
            { key: 'supply_hotel_desc', label: 'الفنادق — الوصف', type: 'textarea' }
        ]
    },
    {
        id: 'why', title: 'لماذا سينسور', icon: 'fas fa-award',
        fields: [
            { key: 'why_title', label: 'عنوان القسم', type: 'text' },
            { key: 'why_stat1_label', label: 'إحصائية 1', type: 'text' },
            { key: 'why_stat2_label', label: 'إحصائية 2', type: 'text' },
            { key: 'why_stat3_label', label: 'إحصائية 3', type: 'text' },
            { key: 'why_stat4_label', label: 'إحصائية 4', type: 'text' }
        ]
    },
    {
        id: 'testimonials', title: 'آراء العملاء', icon: 'fas fa-comment-dots', custom: true
    },
    {
        id: 'contact_page', title: 'قسم التواصل', icon: 'fas fa-envelope-open-text',
        fields: [
            { key: 'contact_heading', label: 'عنوان القسم', type: 'text' },
            { key: 'contact_text', label: 'وصف القسم', type: 'textarea' },
            { key: 'form_title', label: 'عنوان الفورم', type: 'text' },
            { key: 'form_service_options', label: 'خيارات نوع الخدمة', type: 'list', hint: 'افصل بين الخيارات بفاصلة. الخيار الثاني هو خدمة التوريد ويُستخدم في الطلبات التلقائية.' },
            { key: 'form_message_placeholder', label: 'نص حقل الرسالة (placeholder)', type: 'text' }
        ]
    },
    {
        id: 'footer', title: 'الفوتر', icon: 'fas fa-shoe-prints',
        fields: [
            { key: 'footer_desc', label: 'وصف الشركة', type: 'textarea' },
            { key: 'footer_copyright', label: 'حقوق النشر', type: 'text' }
        ]
    },
    {
        id: 'seo', title: 'SEO', icon: 'fas fa-magnifying-glass',
        fields: [
            { key: 'title', label: 'عنوان الصفحة (Title)', type: 'text' },
            { key: 'meta_desc', label: 'وصف الميتا', type: 'textarea' }
        ]
    }
];

async function renderContent() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    drawContentPage();
}

function drawContentPage() {
    const el = $('#page-content');
    const tab = CONTENT_TABS.find((t) => t.id === state.contentTab) || CONTENT_TABS[0];
    state.contentTab = tab.id;
    const i18n = state.db.i18n || { ar: {}, en: {} };

    let bodyHtml = '';
    if (tab.custom && tab.id === 'testimonials') {
        bodyHtml = renderTestimonialsEditor();
    } else {
        bodyHtml = `
        <div class="card">
            <h2 class="card-title"><i class="${tab.icon}"></i> ${tab.title}</h2>
            <p class="card-sub">عدّل النص بالعربية والإنجليزية — التغييرات تظهر مباشرة في الموقع بعد الحفظ.</p>
            ${tab.fields.map((f) => contentFieldHtml(f, i18n)).join('')}
            <div style="margin-top:22px;display:flex;gap:10px">
                <button class="btn btn-primary" id="save-content-btn"><i class="fas fa-floppy-disk"></i> حفظ التغييرات</button>
            </div>
        </div>`;
    }

    el.innerHTML = `
        <div class="tabs">
            ${CONTENT_TABS.map((t) => `
            <button class="tab-btn ${t.id === tab.id ? 'active' : ''}" data-tab="${t.id}">
                <i class="${t.icon}"></i> ${t.title}
            </button>`).join('')}
        </div>
        ${bodyHtml}`;

    $$('.tab-btn').forEach((btn) => btn.addEventListener('click', () => {
        state.contentTab = btn.dataset.tab;
        drawContentPage();
    }));

    const saveBtn = $('#save-content-btn');
    if (saveBtn) saveBtn.addEventListener('click', saveContentTab);

    if (tab.id === 'testimonials') bindTestimonialsEditor();
}

function contentFieldHtml(f, i18n) {
    const ar = i18n.ar[f.key] != null ? (Array.isArray(i18n.ar[f.key]) ? i18n.ar[f.key].join('، ') : i18n.ar[f.key]) : '';
    const en = i18n.en[f.key] != null ? (Array.isArray(i18n.en[f.key]) ? i18n.en[f.key].join(', ') : i18n.en[f.key]) : '';
    const inputAr = f.type === 'textarea' || f.type === 'list'
        ? `<textarea class="field content-ar" data-key="${f.key}" data-type="${f.type}">${esc(ar)}</textarea>`
        : `<input class="field content-ar" data-key="${f.key}" data-type="${f.type}" value="${esc(ar)}">`;
    const inputEn = f.type === 'textarea' || f.type === 'list'
        ? `<textarea class="field content-en" data-key="${f.key}" data-type="${f.type}" dir="ltr">${esc(en)}</textarea>`
        : `<input class="field content-en" data-key="${f.key}" data-type="${f.type}" dir="ltr" value="${esc(en)}">`;

    return `
    <div style="margin-bottom:18px">
        <label class="field-label">${f.label}</label>
        <div class="bi-input">
            <div><span class="lang-tag">عربي</span>${inputAr}</div>
            <div><span class="lang-tag">EN</span>${inputEn}</div>
        </div>
        ${f.hint ? `<div class="hint">${f.hint}</div>` : ''}
    </div>`;
}

async function saveContentTab() {
    const i18n = { ar: {}, en: {} };
    $$('#page-content .content-ar').forEach((input) => {
        i18n.ar[input.dataset.key] = normalizeContentValue(input.value, input.dataset.type);
    });
    $$('#page-content .content-en').forEach((input) => {
        i18n.en[input.dataset.key] = normalizeContentValue(input.value, input.dataset.type);
    });
    try {
        setSaving(true);
        await api('/api/admin/content', { method: 'PUT', body: { i18n } });
        toast('تم حفظ المحتوى — التغييرات ظاهرة على الموقع الآن');
        await loadState();
    } catch (err) {
        toast(err.message, 'error');
    } finally {
        setSaving(false);
    }
}

function normalizeContentValue(value, type) {
    if (type === 'list') {
        return String(value).split(/[،,]/).map((s) => s.trim()).filter(Boolean);
    }
    return value;
}

// ---- testimonials editor

function renderTestimonialsEditor() {
    const items = (state.db.testimonials || []);
    return `
    <div class="card">
        <h2 class="card-title"><i class="fas fa-comment-dots"></i> آراء العملاء</h2>
        <p class="card-sub">آراء العملاء تظهر في قسم "ماذا يقول عملاؤنا" بالموقع.</p>
        <div id="testimonials-rows">
            ${items.map((t, i) => testimonialRowHtml(t, i)).join('')}
        </div>
        <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn btn-ghost" id="add-testimonial-btn"><i class="fas fa-plus"></i> إضافة رأي</button>
            <button class="btn btn-primary" id="save-testimonials-btn"><i class="fas fa-floppy-disk"></i> حفظ الآراء</button>
        </div>
    </div>`;
}

function testimonialRowHtml(t, i) {
    return `
    <div class="testimonial-row card" style="margin-bottom:14px;padding:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <strong>رأي رقم ${i + 1}</strong>
            <button type="button" class="icon-btn danger" onclick="this.closest('.testimonial-row').remove()"><i class="fas fa-trash"></i></button>
        </div>
        <div class="form-grid">
            <div>
                <label class="field-label">الاسم</label>
                <input class="field t-name" value="${esc(t.name || '')}">
            </div>
            <div>
                <label class="field-label">التقييم</label>
                <select class="field t-stars">
                    ${[5, 4.5, 4, 3.5, 3, 2, 1].map((s) => `<option value="${s}" ${Number(t.stars) === s ? 'selected' : ''}>${s} نجوم</option>`).join('')}
                </select>
            </div>
            <div class="full">
                <label class="field-label">الصفة / الجهة</label>
                <div class="bi-input">
                    <div><span class="lang-tag">عربي</span><input class="field t-role-ar" value="${esc(t.role ? biVal(t.role) : '')}"></div>
                    <div><span class="lang-tag">EN</span><input class="field t-role-en" dir="ltr" value="${esc(t.role && t.role.en ? t.role.en : '')}"></div>
                </div>
            </div>
            <div class="full">
                <label class="field-label">نص الرأي</label>
                <div class="bi-input">
                    <div><span class="lang-tag">عربي</span><textarea class="field t-text-ar">${esc(t.text ? biVal(t.text) : '')}</textarea></div>
                    <div><span class="lang-tag">EN</span><textarea class="field t-text-en" dir="ltr">${esc(t.text && t.text.en ? t.text.en : '')}</textarea></div>
                </div>
            </div>
        </div>
    </div>`;
}

function bindTestimonialsEditor() {
    $('#add-testimonial-btn').addEventListener('click', () => {
        $('#testimonials-rows').insertAdjacentHTML('beforeend', testimonialRowHtml({}, $$('#testimonials-rows .testimonial-row').length));
    });

    $('#save-testimonials-btn').addEventListener('click', async () => {
        const items = $$('#testimonials-rows .testimonial-row').map((row, i) => ({
            id: (state.db.testimonials[i] && state.db.testimonials[i].id) || 't' + Date.now() + i,
            name: $('.t-name', row).value.trim(),
            stars: Number($('.t-stars', row).value) || 5,
            role: { ar: $('.t-role-ar', row).value.trim(), en: $('.t-role-en', row).value.trim() },
            text: { ar: $('.t-text-ar', row).value.trim(), en: $('.t-text-en', row).value.trim() }
        })).filter((t) => t.name && t.text.ar);

        try {
            setSaving(true);
            await api('/api/admin/content?section=testimonials', { method: 'PUT', body: { testimonials: items } });
            toast('تم حفظ الآراء');
            await loadState();
            drawContentPage();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });
}

// ---------------------------------------------------------------- messages

async function renderMessages() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    drawMessagesPage();
}

function drawMessagesPage() {
    const el = $('#page-content');
    let messages = (state.db.messages || []).slice();
    if (state.msgFilter !== 'all') messages = messages.filter((m) => m.status === state.msgFilter);
    if (state.msgSearch) {
        const q = state.msgSearch.toLowerCase();
        messages = messages.filter((m) => (m.name + ' ' + m.phone + ' ' + m.message).toLowerCase().includes(q));
    }

    el.innerHTML = `
        <div class="toolbar">
            <button class="filter-chip ${state.msgFilter === 'all' ? 'active' : ''}" data-filter="all">الكل</button>
            <button class="filter-chip ${state.msgFilter === 'new' ? 'active' : ''}" data-filter="new">جديدة</button>
            <button class="filter-chip ${state.msgFilter === 'read' ? 'active' : ''}" data-filter="read">مقروءة</button>
            <div class="grow input-with-icon">
                <i class="fas fa-search"></i>
                <input id="msg-search" class="field" placeholder="بحث في الرسائل..." value="${esc(state.msgSearch)}">
            </div>
        </div>
        <div class="card table-card">
            ${messages.length ? `
            <table class="table">
                <thead><tr><th>الاسم</th><th>الجوال</th><th>الخدمة</th><th>الرسالة</th><th>التاريخ</th><th>الحالة</th><th>إجراءات</th></tr></thead>
                <tbody>
                    ${messages.map((m) => `
                    <tr>
                        <td class="cell-title">${esc(m.name)}</td>
                        <td dir="ltr">${esc(m.phone)}</td>
                        <td>${esc(m.service || '—')}</td>
                        <td style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.message)}</td>
                        <td style="white-space:nowrap">${fmtDate(m.createdAt)}</td>
                        <td>${m.status === 'new' ? '<span class="badge badge-green">جديدة</span>' : '<span class="badge badge-slate">مقروءة</span>'}</td>
                        <td>
                            <div class="row-actions">
                                <button class="icon-btn" data-action="view-message" data-id="${esc(m.id)}" title="عرض"><i class="fas fa-eye"></i></button>
                                <a class="icon-btn" href="https://wa.me/${esc(String(m.phone).replace(/[^\d]/g, ''))}" target="_blank" rel="noopener" title="رد عبر واتساب"><i class="fab fa-whatsapp"></i></a>
                                <button class="icon-btn danger" data-action="delete-message" data-id="${esc(m.id)}" title="حذف"><i class="fas fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>`).join('')}
                </tbody>
            </table>` : '<div class="empty-state"><i class="fas fa-inbox"></i><div>لا توجد رسائل مطابقة</div></div>'}
        </div>`;

    $$('.filter-chip').forEach((chip) => chip.addEventListener('click', () => {
        state.msgFilter = chip.dataset.filter;
        drawMessagesPage();
    }));
    $('#msg-search').addEventListener('input', (e) => { state.msgSearch = e.target.value; drawMessagesPage(); });
}

function viewMessage(id) {
    const m = (state.db.messages || []).find((x) => x.id === id);
    if (!m) return;
    openModal(`
        <div class="modal-head">
            <h3 class="modal-title">رسالة من ${esc(m.name)}</h3>
            <button class="modal-close" data-action="close-modal"><i class="fas fa-times"></i></button>
        </div>
        <div class="modal-body">
            <div class="form-grid" style="margin-bottom:16px">
                <div>
                    <label class="field-label">الجوال</label>
                    <div class="cell-title" dir="ltr">${esc(m.phone)}</div>
                </div>
                <div>
                    <label class="field-label">نوع الخدمة</label>
                    <div class="cell-title">${esc(m.service || '—')}</div>
                </div>
                <div>
                    <label class="field-label">التاريخ</label>
                    <div class="cell-title">${fmtDate(m.createdAt)}</div>
                </div>
                <div>
                    <label class="field-label">المصدر</label>
                    <div class="cell-title">${m.source === 'whatsapp' ? 'زر واتساب' : 'فورم التواصل'} ${m.product ? ' · ' + esc(m.product) : ''}</div>
                </div>
            </div>
            <label class="field-label">الرسالة</label>
            <div class="msg-detail">${esc(m.message)}</div>
        </div>
        <div class="modal-foot">
            <a class="btn btn-success" href="https://wa.me/${esc(String(m.phone).replace(/[^\d]/g, ''))}" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i> رد عبر واتساب</a>
            ${m.status === 'new' ? `<button class="btn btn-primary" data-action="mark-read" data-id="${esc(m.id)}"><i class="fas fa-check"></i> تعليم كمقروءة</button>` : ''}
        </div>`);
}

// ---------------------------------------------------------------- settings

async function renderSettings() {
    const el = $('#page-content');
    el.innerHTML = '<div class="empty-state"><i class="fas fa-circle-notch fa-spin"></i><div>جاري التحميل...</div></div>';
    await loadState();
    const s = state.db.settings || {};

    el.innerHTML = `
        <div class="card">
            <h2 class="card-title"><i class="fas fa-address-card"></i> بيانات التواصل</h2>
            <p class="card-sub">تظهر هذه البيانات في الموقع (التواصل، الواتساب، الفوتر) ورسائل الواتساب التلقائية.</p>
            <div class="form-grid">
                <div>
                    <label class="field-label">رقم الواتساب (بالصيغة الدولية)</label>
                    <input id="s-whatsapp" class="field" dir="ltr" value="${esc(s.whatsapp || '')}" placeholder="201000046215">
                    <div class="hint">أرقام فقط مع كود الدولة، بدون + أو مسافات</div>
                </div>
                <div>
                    <label class="field-label">رقم الهاتف المعروض</label>
                    <input id="s-phone" class="field" dir="ltr" value="${esc(s.phone || '')}" placeholder="01000046215">
                </div>
                <div>
                    <label class="field-label">البريد الإلكتروني</label>
                    <input id="s-email" class="field" dir="ltr" value="${esc(s.email || '')}">
                </div>
                <div>
                    <label class="field-label">رابط فيسبوك</label>
                    <input id="s-facebook" class="field" dir="ltr" value="${esc(s.facebook || '')}">
                </div>
                <div class="full">
                    <label class="field-label">العنوان</label>
                    <div class="bi-input">
                        <div><span class="lang-tag">عربي</span><textarea id="s-address-ar" class="field">${esc(s.addressAr || '')}</textarea></div>
                        <div><span class="lang-tag">EN</span><textarea id="s-address-en" class="field" dir="ltr">${esc(s.addressEn || '')}</textarea></div>
                    </div>
                </div>
            </div>
            <div style="margin-top:20px">
                <button class="btn btn-primary" id="save-settings-btn"><i class="fas fa-floppy-disk"></i> حفظ الإعدادات</button>
            </div>
        </div>

        <div class="card">
            <h2 class="card-title"><i class="fas fa-key"></i> تغيير كلمة المرور</h2>
            <p class="card-sub">كلمة مرور لوحة التحكم — احتفظ بها في مكان آمن.</p>
            <div class="form-grid">
                <div>
                    <label class="field-label">كلمة المرور الحالية</label>
                    <input id="pw-current" type="password" class="field" autocomplete="current-password">
                </div>
                <div></div>
                <div>
                    <label class="field-label">كلمة المرور الجديدة</label>
                    <input id="pw-new" type="password" class="field" autocomplete="new-password" placeholder="12 حرفًا على الأقل">
                </div>
                <div>
                    <label class="field-label">تأكيد كلمة المرور</label>
                    <input id="pw-confirm" type="password" class="field" autocomplete="new-password">
                </div>
            </div>
            <div style="margin-top:20px">
                <button class="btn btn-primary" id="save-password-btn"><i class="fas fa-floppy-disk"></i> تغيير كلمة المرور</button>
            </div>
        </div>

        <div class="card">
            <h2 class="card-title"><i class="fas fa-database"></i> التخزين والنسخ الاحتياطي</h2>
            <p class="card-sub">وضع التخزين الحالي: <span id="storage-mode">—</span></p>
            <div class="quick-actions">
                <button id="export-btn" class="btn btn-ghost"><i class="fas fa-download"></i> تصدير نسخة احتياطية (JSON)</button>
                <label class="btn btn-ghost" style="cursor:pointer">
                    <i class="fas fa-upload"></i> استيراد نسخة احتياطية
                    <input id="import-file" type="file" accept="application/json" style="display:none">
                </label>
            </div>
            <div class="hint">التصدير يحفظ كل بيانات المتجر (منتجات، محتوى، رسائل، إعدادات). الاستيراد يستبدل البيانات الحالية بالملف المختار — مفيد للنسخ الاحتياطي وللانتقال بين الاستضافات.</div>
        </div>`;

    $('#save-settings-btn').addEventListener('click', async () => {
        const wa = $('#s-whatsapp').value.trim().replace(/[^\d]/g, '');
        try {
            setSaving(true);
            await api('/api/admin/settings', {
                method: 'PUT',
                body: {
                    whatsapp: wa,
                    phone: $('#s-phone').value.trim(),
                    email: $('#s-email').value.trim(),
                    facebook: $('#s-facebook').value.trim(),
                    addressAr: $('#s-address-ar').value.trim(),
                    addressEn: $('#s-address-en').value.trim()
                }
            });
            toast('تم حفظ الإعدادات');
            await loadState();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });

    $('#save-password-btn').addEventListener('click', async () => {
        const current = $('#pw-current').value;
        const next = $('#pw-new').value;
        const confirmPw = $('#pw-confirm').value;
        if (!current || !next) { toast('أدخل كلمة المرور الحالية والجديدة', 'error'); return; }
        if (next.length < 12) { toast('كلمة المرور الجديدة يجب أن تكون 12 حرفًا على الأقل', 'error'); return; }
        if (next !== confirmPw) { toast('كلمتا المرور غير متطابقتين', 'error'); return; }
        try {
            setSaving(true);
            await api('/api/admin/settings?action=password', { method: 'POST', body: { current, next } });
            logout();
            toast('تم تغيير كلمة المرور. سجّل الدخول مجددًا');
            $('#pw-current').value = '';
            $('#pw-new').value = '';
            $('#pw-confirm').value = '';
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });

    // وضع التخزين + النسخ الاحتياطي
    const storageEl = document.getElementById('storage-mode');
    if (storageEl) {
        const storage = (state.db && state.db.storage) || 'file';
        const labels = {
            kv: ['سحابي (Vercel KV)', 'badge-green'],
            file: ['ملف محلي (data/db.json)', 'badge-blue'],
            readonly: ['للقراءة فقط — بدون تخزين دائم', 'badge-amber']
        };
        const l = labels[storage] || labels.file;
        storageEl.innerHTML = '<span class="badge ' + l[1] + '">' + l[0] + '</span>';
        if (storage === 'readonly') {
            storageEl.innerHTML += '<div class="hint" style="margin-top:8px">فعّل Vercel KV من إعدادات المشروع (Marketplace ← Upstash) لحفظ التعديلات بشكل دائم على الاستضافة.</div>';
        }
    }

    const exportBtn = document.getElementById('export-btn');
    if (exportBtn) exportBtn.addEventListener('click', async () => {
        try {
            setSaving(true);
            const res = await fetch('/api/admin/state?export=1', { headers: { 'Authorization': 'Bearer ' + token } });
            const data = await res.json();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'sensor-backup-' + new Date().toISOString().slice(0, 10) + '.json';
            a.click();
            URL.revokeObjectURL(a.href);
            toast('تم تصدير النسخة الاحتياطية');
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });

    const importFile = document.getElementById('import-file');
    if (importFile) importFile.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!confirm('سيتم استبدال كل بيانات المتجر (منتجات، محتوى، رسائل، إعدادات) بمحتوى الملف. هل تريد المتابعة؟')) return;
        try {
            setSaving(true);
            const text = await file.text();
            await api('/api/admin/settings?action=import', { method: 'POST', body: JSON.parse(text) });
            toast('تم استيراد النسخة الاحتياطية بنجاح');
            await loadState();
            renderSettings();
        } catch (err) {
            toast(err.message, 'error');
        } finally {
            setSaving(false);
        }
    });
}

// ---------------------------------------------------------------- init

(async function init() {
    if (!token) {
        showLogin();
        return;
    }
    try {
        await loadState();
        showApp();
        route();
    } catch (e) {
        showLogin();
    }
})();
