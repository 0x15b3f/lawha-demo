const demo = () => window.__DEMO_STORE__;

export const api = {
  login: () => demo().request('/auth/login', {}),
  logout: () => demo().request('/auth/logout', {}),
  me: () => demo().request('/auth/me'),
  patchMe: () => demo().request('/auth/me'),
  stats: () => demo().request('/stats'),
  settings: () => demo().request('/settings'),
  patchSettings: (body) => demo().request('/settings', { method: 'PATCH', body: JSON.stringify(body) }),
  products: (params) => demo().request('/products?' + new URLSearchParams(params)),
  product: (id) => demo().request('/products/' + id),
  patchProduct: (id, body) => demo().request('/products/' + id, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteProduct: (id) => demo().request('/products/' + id, { method: 'DELETE' }),
  orders: (params) => demo().request('/orders?' + new URLSearchParams(params)),
  order: (id) => demo().request('/orders/' + id),
  patchOrder: (id, body) => demo().request('/orders/' + id, { method: 'PATCH', body: JSON.stringify(body) }),
  categories: () => demo().request('/categories'),
  activity: () => demo().request('/activity')
};
