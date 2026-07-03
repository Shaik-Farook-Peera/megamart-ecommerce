/**
 * MegaMart eCommerce SPA Logic (Indian Market Edition)
 */

const app = {
    // State
    data: { products: [], categories: [], brands: [] },
    state: {
        cart: JSON.parse(localStorage.getItem('mm_cart')) || [],
        wishlist: JSON.parse(localStorage.getItem('mm_wishlist')) || [],
        user: JSON.parse(localStorage.getItem('mm_user')) || null,
        theme: localStorage.getItem('mm_theme') || 'light',
        currentView: 'home',
        currentCategory: 'all',
        searchQuery: ''
    },

    init() {
        this.generateDummyData();
        this.applyTheme();
        this.updateCartBadge();
        this.updateWishlistBadge();
        this.renderCategoriesNav();
        this.setupAuthUI();
        
        const hash = window.location.hash.replace('#', '') || 'home';
        if(hash.startsWith('product-')) {
            const id = parseInt(hash.split('-')[1]);
            this.showProductDetails(id);
        } else {
            this.navigate(hash, false);
        }

        setTimeout(() => { document.getElementById('global-loader').style.display = 'none'; }, 800);

        window.addEventListener('hashchange', () => {
            const view = window.location.hash.replace('#', '') || 'home';
            if(!view.startsWith('product-')) this.navigate(view, false);
        });
    },

    generateDummyData() {
        const cats = ['Mobiles', 'Laptops', 'Fashion', 'Shoes', 'Watches', 'Grocery', 'Beauty', 'Electronics', 'Headphones', 'Appliances'];
        const brnds = ['Apple', 'Samsung', 'Sony', 'Nike', 'Adidas', 'LG', 'Bose', 'Puma', 'Dell', 'HP', 'Levi', 'Titan'];
        const adjectives = ['Premium', 'Ultra', 'Pro', 'Classic', 'Smart', 'Advanced', 'Essential'];
        
        this.data.categories = cats;
        this.data.brands = brnds;

        for(let i=1; i<=100; i++) {
            const cat = cats[Math.floor(Math.random() * cats.length)];
            const brand = brnds[Math.floor(Math.random() * brnds.length)];
            const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
            
            // Indian pricing logic (₹500 to ₹1,00,000)
            const price = Math.floor(Math.random() * 99500) + 500;
            const discount = Math.random() > 0.5 ? Math.floor(Math.random() * 40) + 10 : 0;
            
            this.data.products.push({
                id: i,
                name: `${brand} ${adj} ${cat}`,
                brand: brand,
                category: cat,
                price: price,
                oldPrice: discount ? Math.floor(price * (1 + discount/100)) : null,
                discount: discount,
                rating: (Math.random() * 1.5 + 3.5).toFixed(1),
                reviews: Math.floor(Math.random() * 500) + 10,
                stock: Math.floor(Math.random() * 100),
                description: `Experience the highest quality with this ${adj.toLowerCase()} ${cat.toLowerCase()} from ${brand}. Designed for durability, performance, and everyday use in India.`,
                images: [
                    `https://picsum.photos/seed/mm${i}a/400/400`,
                    `https://picsum.photos/seed/mm${i}b/400/400`,
                    `https://picsum.photos/seed/mm${i}c/400/400`
                ]
            });
        }
    },

    navigate(viewId, updateHash = true) {
        document.querySelectorAll('.page-view').forEach(el => el.classList.remove('active'));
        const viewEl = document.getElementById(`view-${viewId}`);
        if(viewEl) viewEl.classList.add('active');
        else { document.getElementById('view-home').classList.add('active'); viewId = 'home'; }

        this.state.currentView = viewId;
        if(updateHash) window.location.hash = viewId;
        window.scrollTo(0, 0);

        if(viewId === 'home') this.renderHome();
        if(viewId === 'products') { this.renderFilterSidebar(); this.filterProducts(); }
        if(viewId === 'cart') this.renderCart();
        if(viewId === 'wishlist') this.renderWishlist();
        if(viewId === 'checkout') { 
            if(this.state.cart.length === 0) return this.navigate('cart');
            if(!this.state.user) { this.showToast('Please login to checkout', 'error'); return this.navigate('login'); }
            this.renderCheckout(); 
        }
        if(viewId === 'profile') this.renderProfile();
    },

    renderHome() {
        const trending = [...this.data.products].sort(() => 0.5 - Math.random()).slice(0, 8);
        const deals = this.data.products.filter(p => p.discount > 20).slice(0, 4);
        document.getElementById('home-trending-grid').innerHTML = trending.map(p => this.createProductCard(p)).join('');
        document.getElementById('home-deals-grid').innerHTML = deals.map(p => this.createProductCard(p)).join('');
    },

    renderCategoriesNav() {
        const nav = document.getElementById('nav-categories');
        nav.innerHTML = `<a href="#" onclick="event.preventDefault(); app.setCategory('all')">All Products</a>` + 
            this.data.categories.map(c => `<a href="#" onclick="event.preventDefault(); app.setCategory('${c}')">${c}</a>`).join('');
    },

    setCategory(cat) {
        this.state.currentCategory = cat;
        this.state.searchQuery = '';
        document.getElementById('searchInput').value = '';
        this.navigate('products');
    },

    handleSearch() {
        const query = document.getElementById('searchInput').value.trim();
        this.state.searchQuery = query.toLowerCase();
        this.state.currentCategory = 'all';
        this.navigate('products');
    },

    renderFilterSidebar() {
        const catContainer = document.getElementById('filter-categories');
        catContainer.innerHTML = `<label class="filter-label"><input type="radio" name="cat-filter" value="all" ${this.state.currentCategory === 'all' ? 'checked' : ''} onchange="app.state.currentCategory='all'; app.filterProducts()"> All</label>` +
            this.data.categories.map(c => 
                `<label class="filter-label"><input type="radio" name="cat-filter" value="${c}" ${this.state.currentCategory === c ? 'checked' : ''} onchange="app.state.currentCategory='${c}'; app.filterProducts()"> ${c}</label>`
            ).join('');
    },

    filterProducts() {
        let filtered = this.data.products;
        if (this.state.currentCategory !== 'all') filtered = filtered.filter(p => p.category === this.state.currentCategory);
        if (this.state.searchQuery) filtered = filtered.filter(p => p.name.toLowerCase().includes(this.state.searchQuery) || p.brand.toLowerCase().includes(this.state.searchQuery));
        
        const maxPrice = document.getElementById('price-range').value;
        filtered = filtered.filter(p => p.price <= maxPrice);

        const ratingSelect = document.querySelector('input[name="rating-filter"]:checked').value;
        if(ratingSelect > 0) filtered = filtered.filter(p => parseFloat(p.rating) >= ratingSelect);

        const sortMethod = document.getElementById('sort-select').value;
        if(sortMethod === 'price-low') filtered.sort((a,b) => a.price - b.price);
        if(sortMethod === 'price-high') filtered.sort((a,b) => b.price - a.price);
        if(sortMethod === 'rating') filtered.sort((a,b) => b.rating - a.rating);

        document.getElementById('shop-result-count').innerText = `(${filtered.length} results)`;
        const grid = document.getElementById('shop-product-grid');
        
        if(filtered.length === 0) {
            grid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1"><i class="fas fa-search"></i><h3>No products found</h3><p>Try adjusting your filters.</p></div>`;
        } else {
            grid.innerHTML = filtered.map(p => this.createProductCard(p)).join('');
        }
    },

    resetFilters() {
        this.state.currentCategory = 'all';
        this.state.searchQuery = '';
        document.getElementById('searchInput').value = '';
        document.getElementById('price-range').value = 100000;
        document.getElementById('price-val').innerText = '₹1,00,000';
        document.querySelector('input[name="rating-filter"][value="0"]').checked = true;
        document.getElementById('sort-select').value = 'default';
        this.renderFilterSidebar();
        this.filterProducts();
    },

    showProductDetails(id) {
        const p = this.data.products.find(x => x.id === id);
        if(!p) return this.navigate('home');
        const inWishlist = this.state.wishlist.includes(p.id);

        const html = `
            <div class="container mb-4"><span style="color:var(--text-light); cursor:pointer;" onclick="app.navigate('products')">Shop</span> > ${p.category} > ${p.name}</div>
            <div class="details-layout">
                <div>
                    <img src="${p.images[0]}" class="gallery-main" id="main-img-${p.id}" alt="${p.name}">
                    <div class="gallery-thumbs">
                        ${p.images.map((img, idx) => `<img src="${img}" class="${idx===0?'active':''}" onclick="document.getElementById('main-img-${p.id}').src='${img}'; this.parentElement.querySelectorAll('img').forEach(i=>i.classList.remove('active')); this.classList.add('active');">`).join('')}
                    </div>
                </div>
                <div class="details-info">
                    <h3 style="color: var(--text-light); text-transform: uppercase; font-size: 0.9rem;">${p.brand}</h3>
                    <h1>${p.name}</h1>
                    <div class="meta">
                        <span style="background: var(--success); color: white; padding: 2px 8px; border-radius: 4px; font-size:0.9rem; font-weight:bold;">${p.rating} ★</span>
                        <span>${p.reviews} Ratings</span>
                        <span style="color: ${p.stock > 0 ? 'var(--success)' : 'var(--danger)'}">${p.stock > 0 ? 'In Stock' : 'Out of Stock'}</span>
                    </div>
                    <div class="price-block">
                        <span>₹${p.price.toLocaleString('en-IN')}</span>
                        ${p.oldPrice ? `<span style="text-decoration: line-through; color: var(--text-light); font-size: 1.2rem;">₹${p.oldPrice.toLocaleString('en-IN')}</span> <span style="color: var(--secondary); font-size: 1.2rem;">${p.discount}% OFF</span>` : ''}
                    </div>
                    <p class="desc">${p.description}</p>
                    
                    <div class="quantity-selector">
                        <button onclick="let q = document.getElementById('qty-${p.id}'); q.innerText = Math.max(1, parseInt(q.innerText)-1);">-</button>
                        <span id="qty-${p.id}">1</span>
                        <button onclick="let q = document.getElementById('qty-${p.id}'); q.innerText = Math.min(${p.stock}, parseInt(q.innerText)+1);">+</button>
                    </div>

                    <div class="details-actions">
                        <button class="btn btn-primary" onclick="app.addToCart(${p.id}, parseInt(document.getElementById('qty-${p.id}').innerText))"><i class="fas fa-shopping-cart"></i> Add to Cart</button>
                        <button class="btn btn-outline" style="color: ${inWishlist ? 'var(--danger)' : ''}; border-color: ${inWishlist ? 'var(--danger)' : ''};" onclick="app.toggleWishlist(${p.id}); this.style.color='var(--danger)'; this.style.borderColor='var(--danger)';"><i class="fas fa-heart"></i> ${inWishlist ? 'Wishlisted' : 'Wishlist'}</button>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('view-product-details').innerHTML = html;
        document.querySelectorAll('.page-view').forEach(el => el.classList.remove('active'));
        document.getElementById('view-product-details').classList.add('active');
        window.location.hash = `product-${id}`;
        window.scrollTo(0,0);
    },

    createProductCard(p) {
        const inWishlist = this.state.wishlist.includes(p.id);
        return `
            <div class="card product-card">
                ${p.discount ? `<div class="discount-badge">${p.discount}% OFF</div>` : ''}
                <button class="wishlist-btn ${inWishlist ? 'active' : ''}" onclick="app.toggleWishlist(${p.id}, event)">
                    <i class="${inWishlist ? 'fas' : 'far'} fa-heart"></i>
                </button>
                <img src="${p.images[0]}" alt="${p.name}" loading="lazy" onclick="app.showProductDetails(${p.id})">
                <div class="brand">${p.brand}</div>
                <div class="name" title="${p.name}" onclick="app.showProductDetails(${p.id})">${p.name}</div>
                <div class="rating"><i class="fas fa-star"></i> ${p.rating} (${p.reviews})</div>
                <div class="price-wrap">
                    <div class="price">₹${p.price.toLocaleString('en-IN')}</div>
                    ${p.oldPrice ? `<div class="old-price">₹${p.oldPrice.toLocaleString('en-IN')}</div>` : ''}
                </div>
                <div class="actions">
                    <button class="btn btn-primary" onclick="app.addToCart(${p.id})">Add to Cart</button>
                </div>
            </div>
        `;
    },

    addToCart(productId, qty = 1) {
        const existing = this.state.cart.find(i => i.id === productId);
        const product = this.data.products.find(p => p.id === productId);
        
        if(existing) {
            existing.quantity += qty;
            if(existing.quantity > product.stock) existing.quantity = product.stock;
        } else {
            this.state.cart.push({ id: productId, quantity: qty });
        }
        
        this.saveCart();
        this.showToast('Added to Cart', 'success');
    },

    updateCartQty(productId, change) {
        const item = this.state.cart.find(i => i.id === productId);
        const product = this.data.products.find(p => p.id === productId);
        if(item) {
            item.quantity += change;
            if(item.quantity <= 0) this.removeFromCart(productId);
            else if(item.quantity > product.stock) item.quantity = product.stock;
            else { this.saveCart(); this.renderCart(); }
        }
    },

    removeFromCart(productId) {
        this.state.cart = this.state.cart.filter(i => i.id !== productId);
        this.saveCart();
        this.renderCart();
        this.showToast('Item removed from cart', 'error');
    },

    saveCart() {
        localStorage.setItem('mm_cart', JSON.stringify(this.state.cart));
        this.updateCartBadge();
    },

    updateCartBadge() {
        const totalItems = this.state.cart.reduce((sum, item) => sum + item.quantity, 0);
        const badge = document.getElementById('cart-badge');
        badge.innerText = totalItems;
        totalItems > 0 ? badge.classList.remove('hidden') : badge.classList.add('hidden');
    },

    renderCart() {
        const container = document.getElementById('cart-container');
        if(this.state.cart.length === 0) {
            container.innerHTML = `<div class="empty-state card"><i class="fas fa-shopping-cart"></i><h3>Your cart is empty</h3><button class="btn btn-primary mt-2" onclick="app.navigate('products')">Continue Shopping</button></div>`;
            return;
        }

        let total = 0; let originalTotal = 0;
        const itemsHtml = this.state.cart.map(item => {
            const p = this.data.products.find(x => x.id === item.id);
            total += p.price * item.quantity;
            originalTotal += (p.oldPrice || p.price) * item.quantity;
            
            return `
                <div class="cart-item">
                    <img src="${p.images[0]}" alt="${p.name}">
                    <div class="cart-item-info">
                        <div class="cart-item-title">${p.name}</div>
                        <div class="text-light text-sm">${p.brand} | ${p.category}</div>
                        <div class="cart-item-price mt-1">₹${p.price.toLocaleString('en-IN')}</div>
                    </div>
                    <div class="quantity-selector" style="margin:0;">
                        <button onclick="app.updateCartQty(${p.id}, -1)">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="app.updateCartQty(${p.id}, 1)">+</button>
                    </div>
                    <div class="cart-item-remove" onclick="app.removeFromCart(${p.id})"><i class="fas fa-trash"></i></div>
                </div>
            `;
        }).join('');

        const discount = originalTotal - total;
        const tax = total * 0.18; // 18% GST for India
        const grandTotal = total + tax;

        container.innerHTML = `
            <div class="cart-layout">
                <div class="cart-items">${itemsHtml}</div>
                <div class="summary-card">
                    <h3 class="mb-2">Order Summary</h3>
                    <div class="summary-row"><span>Subtotal</span> <span>₹${originalTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span></div>
                    <div class="summary-row" style="color:var(--success)"><span>Discount</span> <span>-₹${discount.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span></div>
                    <div class="summary-row"><span>Estimated GST (18%)</span> <span>₹${tax.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span></div>
                    <div class="summary-row"><span>Shipping</span> <span>Free</span></div>
                    <div class="summary-row total"><span>Total</span> <span>₹${grandTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span></div>
                    <button class="btn btn-primary mt-2" style="width: 100%; font-size: 1.1rem;" onclick="app.navigate('checkout')">Proceed to Checkout</button>
                </div>
            </div>
        `;
    },

    toggleWishlist(productId, event) {
        if(event) event.stopPropagation();
        const index = this.state.wishlist.indexOf(productId);
        if(index > -1) {
            this.state.wishlist.splice(index, 1);
            this.showToast('Removed from Wishlist', 'error');
        } else {
            this.state.wishlist.push(productId);
            this.showToast('Added to Wishlist', 'success');
        }
        localStorage.setItem('mm_wishlist', JSON.stringify(this.state.wishlist));
        this.updateWishlistBadge();
        
        if(this.state.currentView === 'wishlist') this.renderWishlist();
        else if(this.state.currentView === 'products') this.filterProducts();
        else if(this.state.currentView === 'home') this.renderHome();
    },

    updateWishlistBadge() {
        const badge = document.getElementById('wishlist-badge');
        badge.innerText = this.state.wishlist.length;
        this.state.wishlist.length > 0 ? badge.classList.remove('hidden') : badge.classList.add('hidden');
    },

    renderWishlist() {
        const grid = document.getElementById('wishlist-grid');
        if(this.state.wishlist.length === 0) {
            grid.innerHTML = `<div class="empty-state card" style="grid-column: 1/-1"><i class="fas fa-heart"></i><h3>Your wishlist is empty</h3><button class="btn btn-primary mt-2" onclick="app.navigate('products')">Explore Products</button></div>`;
            grid.style.display = 'block';
        } else {
            grid.style.display = 'grid';
            const items = this.state.wishlist.map(id => this.data.products.find(p => p.id === id));
            grid.innerHTML = items.map(p => this.createProductCard(p)).join('');
        }
    },

    renderCheckout() {
        let total = 0;
        const itemsHtml = this.state.cart.map(item => {
            const p = this.data.products.find(x => x.id === item.id);
            total += p.price * item.quantity;
            return `<div class="summary-row text-sm"><span>${item.quantity}x ${p.name.substring(0,20)}...</span> <span>₹${(p.price * item.quantity).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span></div>`;
        }).join('');
        
        document.getElementById('checkout-summary-items').innerHTML = itemsHtml;
        const tax = total * 0.18; // 18% GST
        document.getElementById('checkout-totals').innerHTML = `
            <div class="summary-row"><span>Subtotal</span> <span>₹${total.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span></div>
            <div class="summary-row"><span>GST (18%)</span> <span>₹${tax.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span></div>
            <div class="summary-row total"><span>Total</span> <span>₹${(total + tax).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span></div>
        `;
    },

    processOrder() {
        const orderId = Math.floor(Math.random() * 900000) + 100000;
        this.state.cart = [];
        this.saveCart();
        document.getElementById('order-id').innerText = orderId;
        this.navigate('success');
    },

    auth: {
        login() {
            const email = document.getElementById('login-email').value;
            const name = email.split('@')[0];
            app.state.user = { name, email };
            localStorage.setItem('mm_user', JSON.stringify(app.state.user));
            app.setupAuthUI();
            app.showToast('Login Successful!', 'success');
            app.navigate('home');
        },
        register() {
            const email = document.getElementById('reg-email').value;
            const name = document.getElementById('reg-name').value;
            app.state.user = { name, email };
            localStorage.setItem('mm_user', JSON.stringify(app.state.user));
            app.setupAuthUI();
            app.showToast('Registration Successful!', 'success');
            app.navigate('home');
        },
        logout() {
            app.state.user = null;
            localStorage.removeItem('mm_user');
            app.setupAuthUI();
            app.showToast('Logged out successfully', 'error');
            app.navigate('home');
        }
    },

    setupAuthUI() {
        const nameDisplay = document.getElementById('user-name-display');
        if(this.state.user) {
            nameDisplay.innerText = `Hi, ${this.state.user.name}`;
            nameDisplay.style.display = 'inline';
        } else {
            nameDisplay.style.display = 'none';
        }
    },

    renderProfile() {
        if(!this.state.user) return this.navigate('login');
        document.getElementById('profile-details').innerHTML = `
            <div style="font-size: 4rem; color: var(--primary); margin-bottom: 1rem;"><i class="fas fa-user-circle"></i></div>
            <h3>${this.state.user.name}</h3>
            <p style="color: var(--text-light); margin-bottom: 2rem;">${this.state.user.email}</p>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 2rem;">
                <div class="card" style="padding: 1rem;"><h4>Orders</h4><p style="font-size: 1.5rem; color: var(--primary); font-weight: bold;">0</p></div>
                <div class="card" style="padding: 1rem;"><h4>Wishlist</h4><p style="font-size: 1.5rem; color: var(--primary); font-weight: bold;">${this.state.wishlist.length}</p></div>
            </div>
        `;
    },

    showToast(msg, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i> <span>${msg}</span>`;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s forwards';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    toggleTheme() {
        this.state.theme = this.state.theme === 'light' ? 'dark' : 'light';
        localStorage.setItem('mm_theme', this.state.theme);
        this.applyTheme();
    },

    applyTheme() {
        const icon = document.getElementById('theme-icon');
        if (this.state.theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            icon.classList.replace('fa-moon', 'fa-sun');
        } else {
            document.documentElement.removeAttribute('data-theme');
            icon.classList.replace('fa-sun', 'fa-moon');
        }
    }
};

function toggleMobileMenu() {
    const nav = document.getElementById('nav-categories');
    nav.style.display = nav.style.display === 'flex' ? 'none' : 'flex';
    nav.style.flexDirection = 'column';
    nav.style.position = 'absolute';
    nav.style.top = '100%';
    nav.style.left = '0';
    nav.style.width = '100%';
    nav.style.background = 'var(--surface)';
    nav.style.padding = '1rem';
    nav.style.boxShadow = 'var(--shadow-md)';
    nav.style.zIndex = '999';
}

window.addEventListener('DOMContentLoaded', () => app.init());