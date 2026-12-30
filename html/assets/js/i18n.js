export const dict = {
  ar: {
    brand: 'لوحة', tagline: 'لوحة إدارة عربية', signin: 'تسجيل الدخول', email: 'البريد الإلكتروني',
    password: 'كلمة المرور', signin_action: 'دخول', dashboard: 'الرئيسية', products: 'المنتجات',
    orders: 'الطلبات', settings: 'الإعدادات', search: 'ابحث', revenue: 'الإيرادات', last_14_days: 'آخر 14 يوم', orders_count: 'الطلبات',
    products_count: 'الأصناف', low_stock: 'أصناف قاربت على النفاد', pending: 'طلبات بانتظار التأكيد',
    latest_activity: 'آخر النشاطات', top_products: 'الأكثر مبيعًا', status: 'الحالة', price: 'السعر',
    stock: 'المخزون', category: 'القسم', name: 'الاسم', sku: 'الكود', total: 'الإجمالي',
    customer: 'العميل', date: 'التاريخ', actions: 'إجراءات', edit: 'تعديل', save: 'حفظ', cancel: 'إلغاء',
    delete: 'حذف', export: 'تصدير CSV', all: 'الكل', active: 'مفعّل', draft: 'مسودة', prev: 'السابق',
    next: 'التالي', page_of: 'صفحة {page} من {pages}', rows: '{n} صف', site_name: 'اسم الموقع',
    currency: 'العملة', locale: 'اللغة', theme: 'الثيم', mode: 'الوضع', light: 'فاتح', dark: 'غامق',
    saved: 'تم الحفظ', signout: 'خروج', order_items: 'أصناف الطلب', no_rows: 'لا يوجد بيانات',
    pending_status: 'بانتظار التأكيد', confirmed: 'مؤكد', shipped: 'تم الشحن', delivered: 'تم التسليم',
    canceled: 'ملغي', paid: 'مدفوع', unpaid: 'غير مدفوع', refunded: 'مسترجع', filter: 'فلترة'
  },
  en: {
    brand: 'Lawha', tagline: 'Arabic admin panel', signin: 'Sign in', email: 'Email',
    password: 'Password', signin_action: 'Sign in', dashboard: 'Dashboard', products: 'Products',
    orders: 'Orders', settings: 'Settings', search: 'Search', revenue: 'Revenue', last_14_days: 'Last 14 days', orders_count: 'Orders',
    products_count: 'Products', low_stock: 'Running low', pending: 'Pending orders',
    latest_activity: 'Latest activity', top_products: 'Top products', status: 'Status', price: 'Price',
    stock: 'Stock', category: 'Category', name: 'Name', sku: 'SKU', total: 'Total',
    customer: 'Customer', date: 'Date', actions: 'Actions', edit: 'Edit', save: 'Save', cancel: 'Cancel',
    delete: 'Delete', export: 'Export CSV', all: 'All', active: 'Active', draft: 'Draft', prev: 'Previous',
    next: 'Next', page_of: 'Page {page} of {pages}', rows: '{n} rows', site_name: 'Site name',
    currency: 'Currency', locale: 'Language', theme: 'Theme', mode: 'Mode', light: 'Light', dark: 'Dark',
    saved: 'Saved', signout: 'Sign out', order_items: 'Order items', no_rows: 'No rows',
    pending_status: 'Pending', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered',
    canceled: 'Canceled', paid: 'Paid', unpaid: 'Unpaid', refunded: 'Refunded', filter: 'Filter'
  }
};

let locale = 'ar';
export const setLocale = (value) => { locale = value === 'en' ? 'en' : 'ar'; };
export const getLocale = () => locale;
export const t = (key, vars = {}) => {
  const raw = dict[locale][key] ?? dict.ar[key] ?? key;
  return raw.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
};
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function date(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return locale === 'ar'
    ? `${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`
    : `${d.getDate()} ${EN_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
export function money(value, currency = 'EGP') {
  const number = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format((Number(value) || 0) / 100);
  const label = locale === 'ar' ? (currency === 'EGP' ? 'ج.م' : currency) : currency;
  return `\u2067${number} ${label}\u2069`;
}
export const count = (value) => new Intl.NumberFormat('en-US').format(Number(value) || 0);
