const TOKEN_KEY = 'hkia_admin_token';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function requireAuth() {
  if (!getToken()) {
    window.location.href = './index.html';
    return false;
  }
  return true;
}

function logout() {
  clearToken();
  window.location.href = './index.html';
}

async function api(path, options = {}) {
  const headers = {
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api/admin${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    clearToken();
    if (!window.location.pathname.endsWith('/index.html') && !window.location.pathname.endsWith('/admin/')) {
      window.location.href = './index.html';
    }
    throw new Error(data.message || '未登入');
  }

  if (!response.ok) {
    throw new Error(data.message || '請求失敗');
  }

  return data;
}

window.AdminAuth = {
  getToken,
  setToken,
  clearToken,
  requireAuth,
  logout,
  api,
};
