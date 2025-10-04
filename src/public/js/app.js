// Helpers
const getToken = () => sessionStorage.getItem('token');
const setToken = (t) => sessionStorage.setItem('token', t);
const clearToken = () => sessionStorage.removeItem('token');

const apiFetch = (url, options = {}) => {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return fetch(url, { ...options, headers });
};

// Redirecciones simples según página:
document.addEventListener('DOMContentLoaded', async () => {
  const path = location.pathname;

  // SignIn
  const formSignIn = document.getElementById('formSignIn');
  if (formSignIn) {
    formSignIn.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const res = await fetch('/api/auth/signIn', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ email, password })
      });
      if (!res.ok) return M.toast({html: 'Credenciales inválidas'});
      const { token } = await res.json();
      setToken(token);

      // Preguntar mis roles para redirigir
      const me = await apiFetch('/api/users/me');
      if (me.ok) {
        const data = await me.json();
        const isAdmin = (data.roles || []).includes('admin');
        location.href = isAdmin ? '/admin' : '/dashboard';
      } else {
        location.href = '/dashboard';
      }
    });
  }

  // SignUp
  const formSignUp = document.getElementById('formSignUp');
  if (formSignUp) {
    formSignUp.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        name: document.getElementById('name').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        email: document.getElementById('email').value.trim(),
        phoneNumber: document.getElementById('phoneNumber').value.trim(),
        birthdate: document.getElementById('birthdate').value,
        password: document.getElementById('password').value,
        url_profile: document.getElementById('url_profile').value.trim(),
        address: document.getElementById('address').value.trim()
      };
      const res = await fetch('/api/auth/signUp', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify(payload)
      });
      if (res.status === 201) {
        M.toast({html: 'Registro exitoso. Inicia sesión.'});
        location.href = '/signIn';
      } else {
        const { message } = await res.json();
        M.toast({html: message || 'Error al registrar'});
      }
    });
  }

  // Profile
  if (path === '/profile') {
    const token = getToken();
    if (!token) return location.href = '/signIn';
    const res = await apiFetch('/api/users/me');
    if (res.status === 401) return location.href = '/signIn';
    const data = await res.json();
    const box = document.getElementById('profileBox');
    box.innerHTML = `
      <p><b>Email:</b> ${data.email}</p>
      <p><b>Nombre:</b> ${data.name} ${data.lastName || ''}</p>
      <p><b>Teléfono:</b> ${data.phoneNumber || '-'}</p>
      <p><b>Edad:</b> ${data.age ?? '-'}</p>
      <p><b>Dirección:</b> ${data.address || '-'}</p>
    `;
  }

  // Dashboard user
  if (path === '/dashboard') {
    const token = getToken();
    if (!token) return location.href = '/signIn';
    const res = await apiFetch('/api/users/me');
    if (res.status === 401) return location.href = '/signIn';
    const data = await res.json();
    document.getElementById('meData').textContent = JSON.stringify(data, null, 2);
  }

  // Dashboard admin
  if (path === '/admin') {
    const token = getToken();
    if (!token) return location.href = '/signIn';
    const res = await apiFetch('/api/users');
    if (res.status === 403) return location.href = '/403';
    if (res.status === 401) return location.href = '/signIn';
    const users = await res.json();
    const tbody = document.querySelector('#usersTable tbody');
    tbody.innerHTML = users.map(u => `
      <tr>
        <td>${u.email}</td>
        <td>${u.name || ''}</td>
        <td>${(u.roles || []).join(', ')}</td>
        <td>${new Date(u.createdAt || Date.now()).toLocaleString()}</td>
      </tr>
    `).join('');
  }

  // Logout
  const logoutLink = document.getElementById('logoutLink');
  if (logoutLink) {
    logoutLink.addEventListener('click', (e) => {
      e.preventDefault();
      clearToken();
      location.href = '/signIn';
    });
  }
});
