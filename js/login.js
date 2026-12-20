// =========================================
// GABRIELYN D.T. FINANCIAL SYSTEM
// LOGIN JAVASCRIPT
// =========================================

const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const togglePassword = document.getElementById('togglePassword');
const loginButton = document.getElementById('loginButton');
const message = document.getElementById('message');

// =========================================
// SHOW AND HIDE PASSWORD
// =========================================

togglePassword.addEventListener('click', () => {

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        togglePassword.textContent = 'Hide';
    } else {
        passwordInput.type = 'password';
        togglePassword.textContent = 'Show';
    }

});

// =========================================
// LOGIN FORM
// =========================================

loginForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    message.textContent = '';
    message.className = 'message';

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
        message.textContent = 'Please enter your username and password.';
        message.classList.add('error');
        return;
    }

    loginButton.disabled = true;
    loginButton.textContent = 'PLEASE WAIT...';

    try {

        const response = await fetch('/api/auth/login', {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            credentials: 'same-origin',

            body: JSON.stringify({
                username,
                password
            })

        });

        const result = await response.json();

        if (!response.ok || !result.success) {

            message.textContent = result.message || 'Login failed.';
            message.classList.add('error');

            loginButton.disabled = false;
            loginButton.textContent = 'LOGIN TO SYSTEM';

            return;

        }

        message.textContent = 'Login successful! Opening your dashboard...';
        message.classList.add('success');

        if (result.user.role === 'BOSS') {

            window.location.href = '/boss-dashboard.html';

        } else if (result.user.role === 'ACCOUNTANT') {

            window.location.href = '/accountant-dashboard.html';

        } else {

            message.textContent = 'Your account role is not recognized.';
            message.className = 'message error';

            loginButton.disabled = false;
            loginButton.textContent = 'LOGIN TO SYSTEM';

        }

    } catch (error) {

        console.error('Login error:', error);

        message.textContent = 'Cannot connect to the server. Please try again.';
        message.classList.add('error');

        loginButton.disabled = false;
        loginButton.textContent = 'LOGIN TO SYSTEM';

    }

});