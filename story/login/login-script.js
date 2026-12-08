document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('login-form');
    const passwordInput = document.getElementById('story-password');
    const apiKeyInput = document.getElementById('cf-api-key');
    const errorBox = document.getElementById('login-error');
    const submitBtn = document.getElementById('login-submit');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorBox.hidden = true;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang xác thực...';

        try {
            const res = await fetch('/api/story/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    password: passwordInput.value,
                    apiKey: apiKeyInput.value
                })
            });

            const data = await res.json();
            if (!res.ok || !data.ok) {
                throw new Error(data.error || 'Đăng nhập thất bại.');
            }

            submitBtn.classList.add('success');
            submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Thành công!';
            window.showToast('Đăng nhập thành công!');

            setTimeout(() => {
                window.location.href = '/story/admin/';
            }, 600);
        } catch (err) {
            errorBox.textContent = err.message;
            errorBox.hidden = false;
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Đăng nhập';
        }
    });
});
