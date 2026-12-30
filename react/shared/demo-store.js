
(function () {
  const KEY = 'lawha-demo-v1';
  const clone = (v) => JSON.parse(JSON.stringify(v));
  let state = null;

  function load() {
    if (state) return state;
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) { state = JSON.parse(saved); return state; }
    } catch (e) {}
    state = clone(window.__DEMO_DATA__);
    state.settings = state.settings || { site_name: 'لوحة', currency: 'EGP', locale: 'ar', theme: 'light', theme_name: 'lawha', per_page: 20 };
    state.user = { id: 1, name: 'إسماعيل محمد', email: 'admin@lawha.dev', role: 'super_admin', theme: 'light', locale: 'ar' };
    save();
    return state;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  const delay = (value) => new Promise((r) => setTimeout(() => r(clone(value)), 60));

  function products(params) {
    const s = load();
    const q = (params.get('q') || '').trim().toLowerCase();
    let rows = s.products.filter((p) => !p.deleted_at);
    if (q) rows = rows.filter((p) => [p.name_ar, p.name_en, p.sku].some((v) => String(v || '').toLowerCase().includes(q)));
    const status = params.get('filter[status]');
    if (status) rows = rows.filter((p) => p.status === status);
    const sort = params.get('sort') || 'id';
    const dir = params.get('dir') === 'asc' ? 1 : -1;
    rows = rows.slice().sort((a, b) => (a[sort] > b[sort] ? dir : a[sort] < b[sort] ? -dir : 0));
    const perPage = Number(params.get('per_page')) || 20;
    const page = Number(params.get('page')) || 1;
    const total = rows.length;
    const slice = rows.slice((page - 1) * perPage, page * perPage).map((p) => ({
      ...p, category: (s.categories.find((c) => c.id === p.category_id) || {}).name_ar || ''
    }));
    return { data: slice, meta: {
      page, per_page: perPage, total, last_page: Math.max(1, Math.ceil(total / perPage)),
      counters: {
        all: s.products.filter((p) => !p.deleted_at).length,
        active: s.products.filter((p) => !p.deleted_at && p.status === 'active').length,
        draft: s.products.filter((p) => !p.deleted_at && p.status === 'draft').length,
        low_stock: s.products.filter((p) => !p.deleted_at && p.stock <= p.low_stock_threshold).length
      }
    }};
  }

  function orders(params) {
    const s = load();
    const q = (params.get('q') || '').trim().toLowerCase();
    let rows = s.orders.slice();
    if (q) rows = rows.filter((o) => [o.number, o.customer_name, o.customer_phone].some((v) => String(v || '').toLowerCase().includes(q)));
    const status = params.get('filter[status]');
    if (status) rows = rows.filter((o) => o.status === status);
    const sort = params.get('sort') || 'placed_at';
    const dir = params.get('dir') === 'asc' ? 1 : -1;
    rows.sort((a, b) => (a[sort] > b[sort] ? dir : a[sort] < b[sort] ? -dir : 0));
    const perPage = Number(params.get('per_page')) || 20;
    const page = Number(params.get('page')) || 1;
    const total = rows.length;
    const data = rows.slice((page - 1) * perPage, page * perPage).map(({ items, ...rest }) => rest);
    return { data, meta: { page, per_page: perPage, total, last_page: Math.max(1, Math.ceil(total / perPage)), counters: { all: s.orders.length } } };
  }

  function stats() {
    const s = load();
    const live = s.orders.filter((o) => o.status !== 'canceled');
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const day = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      const dayOrders = s.orders.filter((o) => o.placed_at.slice(0, 10) === day);
      days.push({ date: day, revenue: dayOrders.reduce((sum, o) => sum + o.total, 0), orders: dayOrders.length });
    }
    return {
      revenue: live.reduce((sum, o) => sum + o.total, 0),
      orders_count: s.orders.length,
      products_count: s.products.filter((p) => !p.deleted_at).length,
      low_stock: s.products.filter((p) => p.stock <= p.low_stock_threshold).length,
      pending_orders: s.orders.filter((o) => o.status === 'pending').length,
      daily: days,
      by_status: ['pending', 'confirmed', 'shipped', 'delivered', 'canceled'].map((status) => ({ status, count: s.orders.filter((o) => o.status === status).length })),
      top_products: s.products.slice().sort((a, b) => b.sold_count - a.sold_count).slice(0, 5)
        .map((p) => ({ id: p.id, name_ar: p.name_ar, sold_count: p.sold_count, price: p.price }))
    };
  }

  window.__DEMO_STORE__ = {
    async request(path, options) {
      const s = load();
      const method = (options && options.method) || 'GET';
      const body = options && options.body ? JSON.parse(options.body) : {};
      const [clean, query] = path.split('?');
      const params = new URLSearchParams(query || '');
      if (clean === '/auth/login') return { data: s.user };
      if (clean === '/auth/logout') return { data: { ok: true } };
      if (clean === '/auth/me') return { data: s.user };
      if (clean === '/stats') return { data: stats() };
      if (clean === '/activity') return { data: s.activity.slice(0, 20) };
      if (clean === '/settings') {
        if (method === 'PATCH') { Object.assign(s.settings, body); save(); }
        return { data: s.settings };
      }
      if (clean === '/categories') return { data: s.categories };
      if (clean === '/products') return products(params);
      if (clean === '/orders') return orders(params);
      const productMatch = clean.match(/^\/products\/(\d+)$/);
      if (productMatch) {
        const product = s.products.find((p) => p.id === Number(productMatch[1]));
        if (!product) throw new Error('not_found');
        if (method === 'PATCH') {
          for (const [key, value] of Object.entries(body)) {
            if (['name_ar', 'name_en', 'price', 'cost', 'stock', 'status', 'low_stock_threshold'].includes(key)) product[key] = value;
          }
          s.activity.unshift({ id: s.activity.length + 1, action: 'update', subject_type: 'products', subject_id: product.id, description: 'تم تعديل الصنف ' + product.name_ar, created_at: new Date().toISOString() });
          save();
        }
        if (method === 'DELETE') { product.deleted_at = new Date().toISOString(); save(); }
        return { data: product };
      }
      const orderMatch = clean.match(/^\/orders\/(\d+)$/);
      if (orderMatch) {
        const order = s.orders.find((o) => o.id === Number(orderMatch[1]));
        if (!order) throw new Error('not_found');
        if (method === 'PATCH' && body.status) { order.status = body.status; save(); }
        return { data: order };
      }
      throw new Error('not_found');
    },
    reset() { localStorage.removeItem(KEY); state = null; },
    downloadCsv() {
      const s = load();
      const rows = s.products.filter((p) => !p.deleted_at);
      const csv = '\uFEFFid,sku,name_ar,price,stock,status\n' + rows.map((p) => [p.id, p.sku, '"' + p.name_ar + '"', p.price, p.stock, p.status].join(',')).join('\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url; link.download = 'products.csv'; link.click();
      URL.revokeObjectURL(url);
    }
  };
})();
