document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    const identifier = document.getElementById('indexNo');
    const password = document.getElementById('password');
    const button = form.querySelector('.login-btn');
    const toggle = form.querySelector('.password-toggle');
    const status = document.getElementById('loginStatus');
    const originalText = button.textContent.trim();
    const dashboards = {
        admin: '/admin-dashboard',
        teacher: '/teacher-dashboard',
        student: '/student-dashboard'
    };

    // Previously used identifiers must not be retained on shared computers.
    for (const key of ['rememberLogin', 'userIdentifier', 'userIndexNo']) {
        try { localStorage.removeItem(key); } catch { /* Storage may be blocked. */ }
    }

    function message(text, kind = 'error') {
        status.textContent = text;
        status.dataset.kind = kind;
    }

    toggle.addEventListener('click', () => {
        const visible = password.type === 'password';
        password.type = visible ? 'text' : 'password';
        toggle.textContent = visible ? '🙈' : '👁️';
        toggle.setAttribute('aria-pressed', String(visible));
        toggle.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (button.disabled) return;

        const id = identifier.value.trim();
        if (!id) {
            message('Enter your email or index number.');
            identifier.focus();
            return;
        }

        button.disabled = true;
        button.textContent = 'Signing in…';
        form.setAttribute('aria-busy', 'true');
        message('', '');
        let redirecting = false;
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ identifier: id, password: password.value })
            });
            const result = await response.json().catch(() => null);
            if (!response.ok || !result?.success) {
                if (response.status === 429) {
                    message('Too many attempts. Please wait a moment before trying again.');
                } else if (response.status === 401) {
                    message('Invalid credentials. Please check your email or index number and password.');
                } else if (response.status >= 500) {
                    message('The server is temporarily unavailable. Please try again.');
                } else {
                    message(result?.message || 'Unable to sign in. Please try again.');
                }
                return;
            }

            const { token, user, isFirstLogin } = result.data;
            if (!token || !user || !Object.hasOwn(dashboards, user.role)) {
                throw new Error('Invalid session response');
            }
            // Match the existing dashboard session contract.
            for (const key of ['user', 'studentProfile', 'teacherProfile', 'adminProfile']) {
                localStorage.removeItem(key);
            }
            localStorage.setItem('token', token);
            localStorage.setItem('userRole', user.role);
            localStorage.setItem('isFirstLogin', String(Boolean(isFirstLogin)));
            localStorage.setItem('user', JSON.stringify(user));

            message('Signed in. Redirecting…', 'success');
            redirecting = true;
            window.location.assign(dashboards[user.role]);
        } catch {
            message('Unable to sign in. Check your connection and browser storage settings, then try again.');
        } finally {
            if (!redirecting) {
                button.disabled = false;
                button.textContent = originalText;
                form.removeAttribute('aria-busy');
            }
        }
    });
});
