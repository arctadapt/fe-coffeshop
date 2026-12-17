const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Settings = Record<string, string | undefined>;

export function readMenuConfig(env: Settings, hosted = false) {
  const apiUrl = env.VITE_API_URL?.trim() || 'http://localhost:3001/v1';
  const merchant = env.VITE_MERCHANT_ID?.trim() || '';
  const url = new URL(apiUrl);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || !/^\/v1\/?$/.test(url.pathname)) {
    throw new Error('VITE_API_URL must be an absolute API URL ending in /v1');
  }
  if (merchant && !UUID.test(merchant)) throw new Error('VITE_MERCHANT_ID must be a UUID');
  if (hosted && (!env.VITE_API_URL?.trim() || url.protocol !== 'https:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname) || !merchant)) {
    throw new Error('Hosted builds require an HTTPS API URL and opted-in merchant UUID');
  }
  if (env.VITE_MOCK_ORDER && !['0', '1'].includes(env.VITE_MOCK_ORDER)) throw new Error('VITE_MOCK_ORDER must be 0 or 1');
  const rawTax = env.VITE_ESTIMATED_TAX_PERCENT?.trim();
  const estimatedTax = rawTax ? Number(rawTax) : null;
  if (estimatedTax !== null && (!Number.isFinite(estimatedTax) || estimatedTax < 0 || estimatedTax > 100)) throw new Error('Estimated tax must be between 0 and 100');
  return {
    base: url.href.replace(/\/$/, ''), merchant,
    shopName: env.VITE_SHOP_NAME?.trim() || 'Coffee Shop',
    mockOrder: env.VITE_MOCK_ORDER === '1', estimatedTax,
  };
}

export function customerMenuBase(env:Settings){
 const {base}=readMenuConfig(env);
 if(env.VITE_MENU_PROXY==='1')return env.VITE_CUSTOMER_SANDBOX_DIRECT_API==='1'?'/sandbox-api/v1/menu':'/v1/menu';
 return base+'/menu';
}
