import { api } from './api.js';
import { t, setLocale, getLocale, date, money, count } from './i18n.js';

const view = document.getElementById('view');
const state = {
  user: null, settings: null, page: 'dashboard',
  products: { q: '', status: '', page: 1, sort: 'id', dir: 'desc' },
  orders: { q: '', status: '', page: 1, sort: 'placed_at', dir: 'desc' }
};

const STATUS_TONE = { active: 'ok', draft: 'muted', pending: 'warn', confirmed: 'ok', shipped: 'ok', delivered: 'ok', canceled: 'bad', paid: 'ok', unpaid: 'warn', refunded: 'muted' };
const statusLabel = (value) => ({ pending: t('pending_status'), confirmed: t('confirmed'), shipped: t('shipped'), delivered: t('delivered'), canceled: t('canceled'), paid: t('paid'), unpaid: t('unpaid'), refunded: t('refunded'), active: t('active'), draft: t('draft') }[value] || value);
const badge = (value) => `<span class="badge badge--${STATUS_TONE[value] || 'muted'}">${statusLabel(value)}</span>`;
const esc = (value) => String(value ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const latin = (value) => `<bdi dir="ltr">${esc(value)}</bdi>`;
let toastTimer;

function toast(message) {
  document.querySelector('.toast')?.remove();
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  document.body.appendChild(node);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.remove(), 2600);
}

function applyLocale(locale) {
  setLocale(locale);
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((node) => { node.textContent = t(node.dataset.i18n); });
  document.getElementById('global-search').placeholder = t('search');
}

function applyTheme(name, mode) {
  document.getElementById('theme-css').href = `/brand/themes/${name}.css`;
  document.documentElement.dataset.theme = mode;
  document.getElementById('mode-toggle').textContent = mode === 'dark' ? '☀' : '☾';
  document.getElementById('mode-toggle').setAttribute('aria-pressed', String(mode === 'dark'));
  document.getElementById('theme-select').value = name;
}

async function savePreferences(patch) {
  try {
    await api.patchMe(patch);
  } catch { /* keep the UI usable even when the preference call fails */ }
}

function renderNav() {
  document.querySelectorAll('#nav a').forEach((link) => {
    if (link.dataset.page === state.page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

async function renderDashboard() {
  const [{ data: stats }, { data: activity }] = await Promise.all([api.stats(), api.activity()]);
  const max = Math.max(...stats.daily.map((d) => d.revenue), 1);
  view.innerHTML = `
    <div class="page-head">
      <div><h1>${t('dashboard')}</h1><p>${state.user?.name || ''}</p></div>
    </div>
    <div class="grid-stats">
      <div class="stat"><span>${t('revenue')}</span><strong>${money(stats.revenue, state.settings?.currency)}</strong></div>
      <div class="stat"><span>${t('orders_count')}</span><strong>${count(stats.orders_count)}</strong></div>
      <div class="stat"><span>${t('products_count')}</span><strong>${count(stats.products_count)}</strong></div>
      <div class="stat"><span>${t('low_stock')}</span><strong>${count(stats.low_stock)}</strong></div>
      <div class="stat"><span>${t('pending')}</span><strong>${count(stats.pending_orders)}</strong></div>
    </div>
    <div class="card">
      <div class="card__head"><strong>${t('revenue')} · ${t('last_14_days')}</strong></div>
      <div class="chart">${stats.daily.map((d) => `<div style="height:${Math.max(3, Math.round((d.revenue / max) * 100))}%" title="${d.date}: ${money(d.revenue, state.settings?.currency)}"></div>`).join('')}</div>
      <div class="chart-labels">${stats.daily.map((d) => `<span>${d.date.slice(8, 10)}</span>`).join('')}</div>
    </div>
    <div class="card">
      <div class="card__head"><strong>${t('top_products')}</strong></div>
      <div class="table-wrap"><table class="data"><thead><tr><th>${t('name')}</th><th>${t('price')}</th><th>${t('stock')}</th></tr></thead>
        <tbody>${stats.top_products.map((p) => `<tr><td>${esc(p.name_ar)}</td><td>${latin(money(p.price, state.settings?.currency))}</td><td>${latin(count(p.sold_count))}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>
    <div class="card">
      <div class="card__head"><strong>${t('latest_activity')}</strong></div>
      <div class="table-wrap"><table class="data"><thead><tr><th>${t('latest_activity')}</th><th>${t('date')}</th></tr></thead>
        <tbody>${activity.map((row) => `<tr><td>${esc(row.description)}</td><td>${date(row.created_at)}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>`;
}

async function renderProducts() {
  const params = { page: state.products.page, per_page: 20, sort: state.products.sort, dir: state.products.dir };
  if (state.products.q) params.q = state.products.q;
  if (state.products.status) params['filter[status]'] = state.products.status;
  const { data, meta } = await api.products(params);
  const sortMark = (key) => (state.products.sort === key ? (state.products.dir === 'asc' ? ' ▲' : ' ▼') : '');
  view.innerHTML = `
    <div class="page-head">
      <div><h1>${t('products')}</h1><p>${t('rows', { n: count(meta.total) })}</p></div>
      <a class="btn btn--sm btn--nowrap" href="#" data-export>${getLocale() === 'ar' ? 'تصدير <bdi>CSV</bdi>' : t('export')}</a>
    </div>
    <div class="card">
      <div class="toolbar">
        <input class="input" id="products-q" type="search" placeholder="${t('search')}" value="${esc(state.products.q)}" style="max-width:260px" />
        <select class="input" id="products-status" style="width:auto">
          <option value="">${t('all')}</option>
          <option value="active"${state.products.status === 'active' ? ' selected' : ''}>${t('active')}</option>
          <option value="draft"${state.products.status === 'draft' ? ' selected' : ''}>${t('draft')}</option>
        </select>
        <span class="spacer"></span>
        <span class="muted small">${t('all')}: ${count(meta.counters.all)} · ${t('active')}: ${count(meta.counters.active)} · ${t('draft')}: ${count(meta.counters.draft)}</span>
      </div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr>
            <th data-sort="name_ar">${t('name')}${sortMark('name_ar')}</th>
            <th data-sort="sku">${t('sku')}${sortMark('sku')}</th>
            <th>${t('category')}</th>
            <th data-sort="price">${t('price')}${sortMark('price')}</th>
            <th data-sort="stock">${t('stock')}${sortMark('stock')}</th>
            <th>${t('status')}</th>
            <th>${t('actions')}</th>
          </tr></thead>
          <tbody>
            ${data.length ? data.map((row) => `
              <tr data-id="${row.id}">
                <td>${esc(row.name_ar)}</td>
                <td>${latin(row.sku)}</td>
                <td>${esc(row.category)}</td>
                <td>${latin(money(row.price, state.settings?.currency))}</td>
                <td>${latin(count(row.stock))}</td>
                <td>${badge(row.status)}</td>
                <td style="white-space:nowrap">
                  <button class="btn btn--sm" data-edit="${row.id}">${t('edit')}</button>
                  <button class="btn btn--sm" data-delete="${row.id}">${t('delete')}</button>
                </td>
              </tr>`).join('') : `<tr><td colspan="7" class="muted" style="text-align:center;padding:26px">${t('no_rows')}</td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="pager">
        <button class="btn btn--sm" data-page-step="-1" ${meta.page <= 1 ? 'disabled' : ''}>${t('prev')}</button>
        <span class="muted small">${t('page_of', { page: count(meta.page), pages: count(meta.last_page) })}</span>
        <button class="btn btn--sm" data-page-step="1" ${meta.page >= meta.last_page ? 'disabled' : ''}>${t('next')}</button>
      </div>
    </div>`;

  const exportBtn = view.querySelector('[data-export]');
  if (exportBtn) exportBtn.addEventListener('click', (event) => { event.preventDefault(); window.__DEMO_STORE__.downloadCsv(); });

  const search = document.getElementById('products-q');
  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { state.products.q = search.value; state.products.page = 1; renderProducts(); }, 260);
  });
  document.getElementById('products-status').addEventListener('change', (event) => {
    state.products.status = event.target.value; state.products.page = 1; renderProducts();
  });
  view.querySelectorAll('th[data-sort]').forEach((th) => th.addEventListener('click', () => {
    const key = th.dataset.sort;
    if (state.products.sort === key) state.products.dir = state.products.dir === 'asc' ? 'desc' : 'asc';
    else { state.products.sort = key; state.products.dir = 'asc'; }
    renderProducts();
  }));
  view.querySelectorAll('[data-page-step]').forEach((button) => button.addEventListener('click', () => {
    state.products.page = Math.max(1, state.products.page + Number(button.dataset.pageStep));
    renderProducts();
  }));
  view.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => openProductModal(Number(button.dataset.edit))));
  view.querySelectorAll('[data-delete]').forEach((button) => button.addEventListener('click', async () => {
    if (!confirm(`${t('delete')} #${button.dataset.delete}?`)) return;
    await api.deleteProduct(Number(button.dataset.delete));
    toast(t('saved'));
    renderProducts();
  }));
}

async function openProductModal(id) {
  const { data: product } = await api.product(id);
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <form class="modal card">
      <div class="card__head"><strong>${t('edit')} · ${esc(product.name_ar)}</strong></div>
      <div class="card__body" style="display:grid;gap:12px">
        <div class="field"><label>${t('name')}</label><input class="input" name="name_ar" value="${esc(product.name_ar)}" /></div>
        <div class="field"><label>${t('price')}</label><input class="input" name="price" type="number" dir="ltr" value="${product.price}" /></div>
        <div class="field"><label>${t('stock')}</label><input class="input" name="stock" type="number" dir="ltr" value="${product.stock}" /></div>
        <div class="field"><label>${t('status')}</label>
          <select class="input" name="status">
            <option value="active"${product.status === 'active' ? ' selected' : ''}>${t('active')}</option>
            <option value="draft"${product.status === 'draft' ? ' selected' : ''}>${t('draft')}</option>
          </select>
        </div>
      </div>
      <div class="card__body" style="display:flex;gap:8px;border-top:1px solid var(--border)">
        <button class="btn btn--primary btn--sm" type="submit">${t('save')}</button>
        <button class="btn btn--sm" type="button" data-close>${t('cancel')}</button>
      </div>
    </form>`;
  document.body.appendChild(backdrop);
  backdrop.querySelector('[data-close]').addEventListener('click', () => backdrop.remove());
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) backdrop.remove(); });
  backdrop.querySelector('form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    await api.patchProduct(id, {
      name_ar: form.name_ar.value.trim(),
      price: Number(form.price.value),
      stock: Number(form.stock.value),
      status: form.status.value
    });
    backdrop.remove();
    toast(t('saved'));
    renderProducts();
  });
}

async function renderOrders() {
  const params = { page: state.orders.page, per_page: 20, sort: state.orders.sort, dir: state.orders.dir };
  if (state.orders.q) params.q = state.orders.q;
  if (state.orders.status) params['filter[status]'] = state.orders.status;
  const { data, meta } = await api.orders(params);
  view.innerHTML = `
    <div class="page-head"><div><h1>${t('orders')}</h1><p>${t('rows', { n: count(meta.total) })}</p></div></div>
    <div class="card">
      <div class="toolbar">
        <input class="input" id="orders-q" type="search" placeholder="${t('search')}" value="${esc(state.orders.q)}" style="max-width:260px" />
        <select class="input" id="orders-status" style="width:auto">
          <option value="">${t('all')}</option>
          ${['pending', 'confirmed', 'shipped', 'delivered', 'canceled'].map((value) => `<option value="${value}"${state.orders.status === value ? ' selected' : ''}>${statusLabel(value)}</option>`).join('')}
        </select>
      </div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr>
            <th data-sort="number">#</th><th>${t('customer')}</th><th>${t('total')}</th>
            <th>${t('status')}</th><th data-sort="placed_at">${t('date')}</th><th></th>
          </tr></thead>
          <tbody>
            ${data.length ? data.map((row) => `
              <tr>
                <td>${latin(row.number)}</td>
                <td>${esc(row.customer_name)}</td>
                <td>${latin(money(row.total, state.settings?.currency))}</td>
                <td>${badge(row.status)}</td>
                <td>${date(row.placed_at)}</td>
                <td><button class="btn btn--sm" data-open="${row.id}">${t('order_items')}</button></td>
              </tr>`).join('') : `<tr><td colspan="6" class="muted" style="text-align:center;padding:26px">${t('no_rows')}</td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="pager">
        <button class="btn btn--sm" data-page-step="-1" ${meta.page <= 1 ? 'disabled' : ''}>${t('prev')}</button>
        <span class="muted small">${t('page_of', { page: count(meta.page), pages: count(meta.last_page) })}</span>
        <button class="btn btn--sm" data-page-step="1" ${meta.page >= meta.last_page ? 'disabled' : ''}>${t('next')}</button>
      </div>
    </div>`;
  const search = document.getElementById('orders-q');
  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { state.orders.q = search.value; state.orders.page = 1; renderOrders(); }, 260);
  });
  document.getElementById('orders-status').addEventListener('change', (event) => {
    state.orders.status = event.target.value; state.orders.page = 1; renderOrders();
  });
  view.querySelectorAll('th[data-sort]').forEach((th) => th.addEventListener('click', () => {
    const key = th.dataset.sort;
    if (state.orders.sort === key) state.orders.dir = state.orders.dir === 'asc' ? 'desc' : 'asc';
    else { state.orders.sort = key; state.orders.dir = 'asc'; }
    renderOrders();
  }));
  view.querySelectorAll('[data-page-step]').forEach((button) => button.addEventListener('click', () => {
    state.orders.page = Math.max(1, state.orders.page + Number(button.dataset.pageStep));
    renderOrders();
  }));
  view.querySelectorAll('[data-open]').forEach((button) => button.addEventListener('click', () => openOrderDrawer(Number(button.dataset.open))));
}

async function openOrderDrawer(id) {
  const { data: order } = await api.order(id);
  const drawer = document.createElement('aside');
  drawer.className = 'drawer';
  drawer.dataset.open = 'true';
  drawer.innerHTML = `
    <div class="drawer__head"><strong>${latin(order.number)}</strong><button class="btn btn--sm" data-close>✕</button></div>
    <div class="drawer__body">
      <div class="list-item"><span class="muted">${t('customer')}</span><span>${esc(order.customer_name)}</span></div>
      <div class="list-item"><span class="muted">${t('date')}</span><span>${date(order.placed_at)}</span></div>
      <div class="field"><label>${t('status')}</label>
        <select class="input" id="order-status">
          ${['pending', 'confirmed', 'shipped', 'delivered', 'canceled'].map((value) => `<option value="${value}"${order.status === value ? ' selected' : ''}>${statusLabel(value)}</option>`).join('')}
        </select>
      </div>
      <div class="card"><div class="card__head"><strong>${t('order_items')}</strong></div>
        <div class="table-wrap"><table class="data"><thead><tr><th>${t('name')}</th><th>${t('price')}</th></tr></thead>
          <tbody>${order.items.map((item) => `<tr><td>${esc(item.product_name_ar)}</td><td>${latin(`${item.quantity} × ${money(item.unit_price, state.settings?.currency)}`)}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>
      <div class="list-item"><strong>${t('total')}</strong><strong>${latin(money(order.total, state.settings?.currency))}</strong></div>
    </div>`;
  document.body.appendChild(drawer);
  drawer.querySelector('[data-close]').addEventListener('click', () => drawer.remove());
  drawer.querySelector('#order-status').addEventListener('change', async (event) => {
    await api.patchOrder(id, { status: event.target.value });
    toast(t('saved'));
    drawer.remove();
    renderOrders();
  });
}

async function renderSettings() {
  const { data: settings } = await api.settings();
  view.innerHTML = `
    <div class="page-head"><div><h1>${t('settings')}</h1><p>${t('brand')}</p></div></div>
    <form class="card" id="settings-form">
      <div class="card__head"><strong>${t('site_name')}</strong></div>
      <div class="card__body" style="display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
        <div class="field"><label>${t('site_name')}</label><input class="input" name="site_name" value="${esc(settings.site_name)}" /></div>
        <div class="field"><label>${t('currency')}</label>
          <select class="input" name="currency">
            ${['EGP', 'SAR', 'AED', 'USD'].map((value) => `<option value="${value}"${settings.currency === value ? ' selected' : ''}>${value}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>${t('locale')}</label>
          <select class="input" name="locale">
            <option value="ar"${settings.locale === 'ar' ? ' selected' : ''}>العربية</option>
            <option value="en"${settings.locale === 'en' ? ' selected' : ''}>English</option>
          </select>
        </div>
        <div class="field"><label>${t('theme')}</label>
          <select class="input" name="theme_name">
            ${['lawha', 'emerald', 'violet', 'mono', 'midnight'].map((value) => `<option value="${value}"${settings.theme_name === value ? ' selected' : ''}>${value}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>${t('mode')}</label>
          <select class="input" name="theme">
            <option value="light"${settings.theme === 'light' ? ' selected' : ''}>${t('light')}</option>
            <option value="dark"${settings.theme === 'dark' ? ' selected' : ''}>${t('dark')}</option>
          </select>
        </div>
      </div>
      <div class="card__body" style="border-top:1px solid var(--border)"><button class="btn btn--primary btn--sm" type="submit">${t('save')}</button></div>
    </form>`;
  document.getElementById('settings-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = {
      site_name: form.site_name.value.trim(), currency: form.currency.value,
      locale: form.locale.value, theme_name: form.theme_name.value, theme: form.theme.value
    };
    state.settings = (await api.patchSettings(payload)).data;
    applyLocale(state.settings.locale);
    applyTheme(state.settings.theme_name, state.settings.theme);
    document.getElementById('locale-select').value = state.settings.locale;
    toast(t('saved'));
    render();
  });
}

async function render() {
  renderNav();
  if (state.page === 'dashboard') return renderDashboard();
  if (state.page === 'products') return renderProducts();
  if (state.page === 'orders') return renderOrders();
  if (state.page === 'settings') return renderSettings();
}

function route() {
  const page = (location.hash.replace('#/', '') || 'dashboard').split('?')[0];
  state.page = ['dashboard', 'products', 'orders', 'settings'].includes(page) ? page : 'dashboard';
  render();
}

async function boot() {
  try {
    const { data: user } = await api.me();
    state.user = user;
  } catch {
    location.href = 'index.html';
    return;
  }
  const { data: settings } = await api.settings();
  state.settings = settings;
  applyLocale(settings.locale || 'ar');
  applyTheme(settings.theme_name || 'lawha', settings.theme || 'light');
  document.getElementById('locale-select').value = settings.locale || 'ar';
  document.getElementById('user-line').textContent = state.user.name;
  document.getElementById('locale-select').addEventListener('change', async (event) => {
    applyLocale(event.target.value);
    state.settings.locale = event.target.value;
    await savePreferences({ locale: event.target.value });
    await api.patchSettings({ locale: event.target.value });
    render();
  });
  document.getElementById('theme-select').addEventListener('change', async (event) => {
    applyTheme(event.target.value, document.documentElement.dataset.theme);
    state.settings.theme_name = event.target.value;
    await api.patchSettings({ theme_name: event.target.value });
  });
  document.getElementById('mode-toggle').addEventListener('click', async () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(document.getElementById('theme-select').value, next);
    state.settings.theme = next;
    await api.patchSettings({ theme: next });
  });
  document.getElementById('logout').addEventListener('click', async () => {
    await api.logout();
    location.href = 'index.html';
  });
  document.getElementById('global-search').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    state.products.q = event.currentTarget.value;
    state.products.page = 1;
    location.hash = '#/products';
    if (state.page === 'products') renderProducts();
  });
  const navToggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('nav');
  navToggle.addEventListener('click', () => {
    const open = nav.dataset.open === 'true';
    nav.dataset.open = String(!open);
    navToggle.setAttribute('aria-expanded', String(!open));
  });
  nav.addEventListener('click', (event) => {
    if (!event.target.closest('a')) return;
    nav.dataset.open = 'false';
    navToggle.setAttribute('aria-expanded', 'false');
  });
  window.addEventListener('hashchange', route);
  route();
}

boot();
