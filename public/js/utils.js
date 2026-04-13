
const utils = {
    getUser() {
        const user = localStorage.getItem('sm_user');
        return user ? JSON.parse(user) : null;
    },

    login(name, email) {
        const user = { name, email };
        localStorage.setItem('sm_user', JSON.stringify(user));
        this.updateHeader();
        return user;
    },

    logout() {
        localStorage.removeItem('sm_user');
        window.location.href = '/';
    },

    getCart() {
        const cart = localStorage.getItem('sm_cart');
        const parsed = cart ? JSON.parse(cart) : [];
        return parsed.map(item => ({
            ...item,
            quantity: Math.max(1, Number(item.quantity) || 1)
        }));
    },

    addToCart(product) {
        if (!this.getUser()) {
            this.showAuthModal('login');
            return;
        }
        const cart = this.getCart();
        const existing = cart.find(item => String(item.id) === String(product.id));

        if (existing) {
            existing.quantity = Math.max(1, Number(existing.quantity) || 1) + 1;
        } else {
            cart.push({ ...product, quantity: 1 });
        }

        localStorage.setItem('sm_cart', JSON.stringify(cart));
        this.updateHeader();

        alert(`Товар "${product.title}" добавлен в корзину!`);
    },

    removeFromCart(id) {
        let cart = this.getCart();
        cart = cart.filter(item => String(item.id) !== String(id));
        localStorage.setItem('sm_cart', JSON.stringify(cart));
        this.updateHeader();
    },

    updateQuantity(id, delta) {
        const cart = this.getCart();
        const item = cart.find(item => String(item.id) === String(id));
        if (item) {
            item.quantity = Math.max(1, (Number(item.quantity) || 1) + delta);
            localStorage.setItem('sm_cart', JSON.stringify(cart));
            this.updateHeader();
        }
    },

    closeMobileDrawer() {
        const d = document.getElementById('smDrawer');
        const o = document.getElementById('smDrawerOverlay');
        if (d) d.classList.remove('is-open');
        if (o) o.classList.remove('is-open');
        document.body.classList.remove('drawer-open');
        document.body.style.overflow = '';
        const b = document.querySelector('.nav-burger');
        if (b) b.setAttribute('aria-expanded', 'false');
    },

    toggleMobileDrawer() {
        const d = document.getElementById('smDrawer');
        const o = document.getElementById('smDrawerOverlay');
        if (!d) return;
        const open = !d.classList.contains('is-open');
        d.classList.toggle('is-open', open);
        if (o) o.classList.toggle('is-open', open);
        document.body.style.overflow = open ? 'hidden' : '';
        const burger = document.querySelector('.nav-burger');
        if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    },

    setupHeaderShell() {
        const inner = document.querySelector('.header-inner');
        if (!inner || inner.dataset.smShell === '1') return;
        inner.dataset.smShell = '1';

        const nav = inner.querySelector('nav');
        if (nav) nav.classList.add('header-nav-desktop');

        const children = Array.from(inner.children);
        const divs = children.filter(el => el.tagName === 'DIV');
        const actions = divs.length ? divs[divs.length - 1] : null;
        if (actions) {
            actions.classList.add('header-actions');
            const firstInner = actions.querySelector(':scope > div:first-child');
            if (firstInner) firstInner.classList.add('header-user-slot');
            const cartBtn = Array.from(actions.querySelectorAll('button.btn-header')).find(btn => /корзина/i.test(btn.textContent || ''));
            if (cartBtn && !cartBtn.id) cartBtn.id = 'headerCartBtn';
        }

        if (!inner.querySelector('.nav-burger')) {
            const burger = document.createElement('button');
            burger.type = 'button';
            burger.className = 'nav-burger';
            burger.setAttribute('aria-label', 'Открыть меню');
            burger.setAttribute('aria-expanded', 'false');
            burger.innerHTML = '<span class="nav-burger-bar"></span><span class="nav-burger-bar"></span><span class="nav-burger-bar"></span>';
            burger.addEventListener('click', () => this.toggleMobileDrawer());
            inner.insertBefore(burger, inner.firstChild);
        }
    },

    injectMobileDrawer() {
        if (document.getElementById('smDrawer')) return;
        const html = `
            <div id="smDrawerOverlay" class="sm-drawer-overlay" aria-hidden="true"></div>
            <aside id="smDrawer" class="sm-drawer" aria-label="Меню сайта">
                <div class="sm-drawer-header">
                    <span>Меню</span>
                    <button type="button" class="sm-drawer-close" id="smDrawerCloseBtn" aria-label="Закрыть">×</button>
                </div>
                <nav class="sm-drawer-links">
                    <a href="/index.html">Каталог</a>
                    <a href="/services.html">Услуги</a>
                    <a href="/scrap-metal.html">Приём металла</a>
                    <a href="/reviews.html">Отзывы</a>
                    <a href="/contacts.html">Контакты</a>
                </nav>
                <div class="sm-drawer-panel" id="smDrawerDynamic"></div>
            </aside>
        `;
        document.body.insertAdjacentHTML('beforeend', html);
        document.getElementById('smDrawerOverlay').addEventListener('click', () => this.closeMobileDrawer());
        document.getElementById('smDrawerCloseBtn').addEventListener('click', () => this.closeMobileDrawer());
        document.querySelectorAll('.sm-drawer-links a').forEach(a => {
            a.addEventListener('click', () => this.closeMobileDrawer());
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeMobileDrawer();
        });
    },

    updateMobileDrawerPanel() {
        const box = document.getElementById('smDrawerDynamic');
        if (!box) return;
        const user = this.getUser();
        const cart = this.getCart();
        const count = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
        let html = `<button type="button" class="btn-header" id="smDrawerCartBtn">Корзина (${count})</button>`;
        if (user) {
            if (user.email === 'admin@gmail.com') {
                html += `<button type="button" class="btn-header" onclick="window.location.href='/admin.html'; utils.closeMobileDrawer();">АДМИН</button>`;
            }
            html += `<button type="button" class="btn-header" onclick="window.location.href='/profile.html'; utils.closeMobileDrawer();">ПРОФИЛЬ</button>`;
        } else {
            html += `<button type="button" class="btn-header" style="background: var(--accent-navy);" onclick="utils.showAuthModal('login'); utils.closeMobileDrawer();">ВОЙТИ</button>`;
        }
        box.innerHTML = `<div class="sm-drawer-user">${html}</div>`;
        const smCart = document.getElementById('smDrawerCartBtn');
        if (smCart) {
            smCart.onclick = () => {
                if (!this.getUser()) {
                    this.showAuthModal('login');
                    return;
                }
                this.closeMobileDrawer();
                window.location.href = '/cart.html';
            };
        }
    },

    injectAuthModal() {
        if (document.getElementById('authModal')) return;

        const modalHtml = `
            <div id="authModal" class="modal-overlay">
                <div class="modal-card">
                    <button class="modal-close" onclick="utils.hideAuthModal()">×</button>
                    <div class="modal-header">
                        <h2 id="modalTitle" class="modal-title">Вход</h2>
                        <p id="modalSubtitle" class="modal-subtitle">Добро пожаловать в Строй Мир</p>
                    </div>
                    
                    <form id="modalForm">
                        <div id="nameGroup" class="modal-form-group" style="display:none;">
                            <label class="modal-label">Ваше имя</label>
                            <input type="text" id="modalName" class="modal-input" placeholder="...">
                        </div>
                        <div class="modal-form-group">
                            <label class="modal-label">Email</label>
                            <input type="email" id="modalEmail" class="modal-input" placeholder="index@gmail.com" required>
                        </div>
                        <div class="modal-form-group">
                            <label class="modal-label">Пароль</label>
                            <input type="password" id="modalPassword" class="modal-input" placeholder="..." required>
                        </div>
                        <button type="submit" id="modalSubmit" class="btn-modal-submit">ВОЙТИ</button>
                    </form>

                    <div id="modalFooter" class="modal-footer">
                        Нет аккаунта? <a href="#" onclick="utils.showAuthModal('register'); return false;">Зарегистрироваться</a>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        document.getElementById('authModal').onclick = (e) => {
            if (e.target.id === 'authModal') this.hideAuthModal();
        };

        document.getElementById('modalForm').onsubmit = (e) => {
            e.preventDefault();
            const name = document.getElementById('modalName').value || 'Пользователь';
            const email = document.getElementById('modalEmail').value;
            this.login(name, email);
            this.hideAuthModal();
            if (window.location.pathname.includes('login.html') || window.location.pathname.includes('register.html')) {
                window.location.href = '/profile.html';
            }
        };
    },

    showAuthModal(type) {
        this.closeMobileDrawer();
        this.injectAuthModal();
        const modal = document.getElementById('authModal');
        const title = document.getElementById('modalTitle');
        const subtitle = document.getElementById('modalSubtitle');
        const nameGroup = document.getElementById('nameGroup');
        const submitBtn = document.getElementById('modalSubmit');
        const footer = document.getElementById('modalFooter');

        if (type === 'register') {
            title.innerText = 'Регистрация';
            subtitle.innerText = 'Присоединяйтесь к сообществу профессионалов';
            nameGroup.style.display = 'block';
            submitBtn.innerText = 'ЗАРЕГИСТРИРОВАТЬСЯ';
            footer.innerHTML = `Уже есть аккаунт? <a href="#" onclick="utils.showAuthModal('login'); return false;">Войти</a>`;
        } else {
            title.innerText = 'Вход';
            subtitle.innerText = 'Добро пожаловать в Строй Мир';
            nameGroup.style.display = 'none';
            submitBtn.innerText = 'ВОЙТИ';
            footer.innerHTML = `Нет аккаунта? <a href="#" onclick="utils.showAuthModal('register'); return false;">Зарегистрироваться</a>`;
        }

        modal.style.display = 'flex';
    },

    hideAuthModal() {
        const modal = document.getElementById('authModal');
        if (modal) modal.style.display = 'none';
    },

    updateHeader() {
        const user = this.getUser();
        const cart = this.getCart();

        const userSection = document.querySelector('.header-user-slot') ||
            document.querySelector('.header-inner .header-actions > div:first-child');
        if (userSection) {
            if (user) {
                let html = `<div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">`;
                if (user.email === 'admin@gmail.com') {
                    html += `<button type="button" onclick="window.location.href='/admin.html'" class="btn-header">АДМИН</button>`;
                }
                html += `<button type="button" onclick="window.location.href='/profile.html'" class="btn-header">ПРОФИЛЬ</button></div>`;
                userSection.innerHTML = html;
            } else {
                userSection.innerHTML = `
                    <button type="button" onclick="utils.showAuthModal('login')" class="btn-header" style="background: var(--accent-navy); font-size: 0.8rem; padding: 8px 20px;">ВОЙТИ</button>
                `;
            }
        }

        const cartBtn = document.getElementById('headerCartBtn') ||
            Array.from(document.querySelectorAll('.header-actions button.btn-header')).find(btn => /корзина/i.test(btn.textContent || ''));
        if (cartBtn) {
            if (!cartBtn.id) cartBtn.id = 'headerCartBtn';
            const count = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
            cartBtn.innerText = `Корзина (${count})`;
            cartBtn.onclick = () => {
                if (!this.getUser()) {
                    this.showAuthModal('login');
                    return false;
                }
                window.location.href = '/cart.html';
            };
        }

        this.updateMobileDrawerPanel();
    },

    init() {
        document.addEventListener('DOMContentLoaded', () => {
            document.body.classList.add('site-layout');
            this.setupHeaderShell();
            this.injectMobileDrawer();
            this.injectAuthModal();
            this.updateHeader();

            const isRestrictedPage = window.location.pathname.includes('profile.html') || window.location.pathname.includes('cart.html');
            if (isRestrictedPage && !this.getUser()) {
                window.location.href = '/';
                setTimeout(() => this.showAuthModal('login'), 500);
            }
        });
    }
};

utils.init();
