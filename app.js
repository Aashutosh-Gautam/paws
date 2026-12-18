(() => {
  const { products, testimonials } = window.PAWS_DATA;

  const FREE_SHIPPING_THRESHOLD = 50;
  const SHIPPING_FEE = 6;
  const PROMO_CODES = { PAWS15: 0.15 };

  // State
  const state = {
    petFilter: "all",
    categoryFilter: "all",
    sortBy: "featured",
    searchQuery: "",
    wishlistOnly: false,
    cart: loadStorage("paws_cart", []),
    wishlist: loadStorage("paws_wishlist", []),
    promoCode: loadStorage("paws_promo", ""),
    quiz: {
      step: 0,
      answers: {}
    }
  };

  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }

  const formatMoney = (n) => `$${n.toFixed(2)}`;

  // Elements
  const els = {
    productGrid: document.getElementById("productGrid"),
    catalogStatusText: document.getElementById("catalogStatusText"),
    petPills: document.querySelectorAll("[data-pet-filter]"),
    categoryFilter: document.getElementById("categoryFilter"),
    sortSelect: document.getElementById("sortSelect"),
    categoryCards: document.querySelectorAll("[data-category-card]"),
    resetFiltersTopBtn: document.getElementById("resetFiltersTopBtn"),
    jumpPetBtns: document.querySelectorAll("[data-jump-pet]"),

    searchToggleBtn: document.getElementById("searchToggleBtn"),
    searchDrawer: document.getElementById("searchDrawer"),
    searchForm: document.getElementById("searchForm"),
    searchInput: document.getElementById("searchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),

    wishlistFilterBtn: document.getElementById("wishlistFilterBtn"),
    wishlistCountBadge: document.getElementById("wishlistCountBadge"),

    cartOpenBtn: document.getElementById("cartOpenBtn"),
    cartCloseBtn: document.getElementById("cartCloseBtn"),
    cartDrawer: document.getElementById("cartDrawer"),
    cartCountBadge: document.getElementById("cartCountBadge"),
    drawerCount: document.getElementById("drawerCount"),
    shippingMeterText: document.getElementById("shippingMeterText"),
    shippingMeterFill: document.getElementById("shippingMeterFill"),
    cartItemsContainer: document.getElementById("cartItemsContainer"),
    promoForm: document.getElementById("promoForm"),
    promoInput: document.getElementById("promoInput"),
    cartSubtotal: document.getElementById("cartSubtotal"),
    discountRow: document.getElementById("discountRow"),
    cartDiscount: document.getElementById("cartDiscount"),
    cartShipping: document.getElementById("cartShipping"),
    cartTotal: document.getElementById("cartTotal"),
    openCheckoutBtn: document.getElementById("openCheckoutBtn"),

    quickViewModal: document.getElementById("quickViewModal"),
    qvCloseBtn: document.getElementById("qvCloseBtn"),
    quickViewBody: document.getElementById("quickViewBody"),

    checkoutModal: document.getElementById("checkoutModal"),
    checkoutCloseBtn: document.getElementById("checkoutCloseBtn"),
    checkoutBody: document.getElementById("checkoutBody"),

    quizContainer: document.getElementById("quizContainer"),
    reviewsGrid: document.getElementById("reviewsGrid"),
    newsletterForm: document.getElementById("newsletterForm"),
    newsletterEmail: document.getElementById("newsletterEmail"),
    newsletterFeedback: document.getElementById("newsletterFeedback"),

    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    mobileNav: document.getElementById("mobileNav"),
    backdrop: document.getElementById("backdrop"),
    toast: document.getElementById("toast")
  };

  // Toast helper
  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove("show");
    }, 2600);
  }

  // Filtering & Sorting
  function getFilteredProducts() {
    let list = products.slice();

    if (state.wishlistOnly) {
      list = list.filter((p) => state.wishlist.includes(p.id));
    }

    if (state.petFilter !== "all") {
      list = list.filter((p) => {
        if (p.pet === state.petFilter) return true;
        // Include shared Dogs & Cats items when filtering either dogs or cats
        if ((state.petFilter === "dogs" || state.petFilter === "cats") && p.petLabel.includes("Dogs & Cats")) {
          return true;
        }
        return false;
      });
    }

    if (state.categoryFilter !== "all") {
      list = list.filter((p) => p.category === state.categoryFilter);
    }

    if (state.searchQuery.trim()) {
      const q = state.searchQuery.trim().toLowerCase();
      list = list.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.shortDesc.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.petLabel.toLowerCase().includes(q)
      );
    }

    if (state.sortBy === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (state.sortBy === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (state.sortBy === "rating") {
      list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    }

    return list;
  }

  function renderCatalog() {
    const filtered = getFilteredProducts();

    // Sync filter UI
    els.petPills.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.petFilter === state.petFilter && !state.wishlistOnly);
    });
    els.categoryFilter.value = state.categoryFilter;
    els.sortSelect.value = state.sortBy;

    // Sync category cards
    els.categoryCards.forEach((card) => {
      const target = card.dataset.categoryCard;
      const isActive = target === "grooming"
        ? state.categoryFilter === "grooming"
        : (state.petFilter === target && state.categoryFilter === "all");
      card.classList.toggle("active", isActive && !state.wishlistOnly);
    });

    // Status text
    if (state.wishlistOnly) {
      els.catalogStatusText.textContent = `Showing ${filtered.length} saved item${filtered.length === 1 ? "" : "s"} in your wishlist.`;
    } else if (state.searchQuery.trim()) {
      els.catalogStatusText.textContent = `Found ${filtered.length} item${filtered.length === 1 ? "" : "s"} matching "${state.searchQuery.trim()}".`;
    } else {
      els.catalogStatusText.textContent = `Showing ${filtered.length} handcrafted essential${filtered.length === 1 ? "" : "s"}.`;
    }

    if (filtered.length === 0) {
      els.productGrid.innerHTML = `
        <div class="empty-catalog" style="grid-column: 1 / -1;">
          <h3 style="font-family: var(--font-display); margin: 0 0 8px;">No essentials matched those filters</h3>
          <p style="color: var(--ink-secondary); margin: 0 0 18px;">Try clearing your search or switching pet categories.</p>
          <button class="btn btn-primary btn-sm" id="emptyResetBtn">Reset All Filters</button>
        </div>
      `;
      document.getElementById("emptyResetBtn").addEventListener("click", resetFilters);
      return;
    }

    els.productGrid.innerHTML = filtered.map((product) => {
      const isSaved = state.wishlist.includes(product.id);
      const badgeClass = product.badgeStyle ? `product-badge ${product.badgeStyle}` : "product-badge";

      return `
        <article class="product-card">
          <div class="product-media" data-quick-view="${product.id}">
            <img src="${product.image}" alt="${product.name}" loading="lazy" />
            ${product.badge ? `<span class="${badgeClass}">${product.badge}</span>` : ""}
            <button
              class="wishlist-btn ${isSaved ? "saved" : ""}"
              data-wishlist-toggle="${product.id}"
              aria-label="${isSaved ? "Remove from saved items" : "Save item"}"
              title="${isSaved ? "Saved" : "Save for later"}"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
            </button>
          </div>

          <div class="product-body">
            <span class="product-pet-tag">${product.petLabel} • ${product.categoryLabel}</span>
            <h3 class="product-title" data-quick-view="${product.id}">${product.name}</h3>
            <div class="product-rating">
              <span class="stars" aria-hidden="true">★</span>
              <strong>${product.rating.toFixed(1)}</strong>
              <span>(${product.reviews} reviews)</span>
            </div>
            <p class="product-desc-short">${product.shortDesc}</p>

            <div class="product-footer">
              <div class="product-price">
                ${formatMoney(product.price)}
                ${product.oldPrice ? `<span class="old-price">${formatMoney(product.oldPrice)}</span>` : ""}
              </div>
              <button class="btn btn-sm btn-primary" data-add-cart="${product.id}">Add to Bag</button>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function resetFilters() {
    state.petFilter = "all";
    state.categoryFilter = "all";
    state.sortBy = "featured";
    state.searchQuery = "";
    state.wishlistOnly = false;
    els.searchInput.value = "";
    renderCatalog();
  }

  // Wishlist
  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    const product = products.find((p) => p.id === productId);
    if (idx === -1) {
      state.wishlist.push(productId);
      showToast(`Saved "${product.name}" to your wishlist`);
    } else {
      state.wishlist.splice(idx, 1);
      showToast(`Removed "${product.name}" from wishlist`);
    }
    saveStorage("paws_wishlist", state.wishlist);
    updateBadges();
    renderCatalog();
  }

  // Cart logic
  function addToCart(productId, variant = null, quantity = 1) {
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const chosenVariant = variant || product.variants[0];
    const existing = state.cart.find((item) => item.id === productId && item.variant === chosenVariant);

    if (existing) {
      existing.qty += quantity;
    } else {
      state.cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        variant: chosenVariant,
        qty: quantity
      });
    }

    saveStorage("paws_cart", state.cart);
    updateBadges();
    renderCart();
    showToast(`Added ${product.name} to your bag`);
  }

  function updateCartQty(index, delta) {
    if (!state.cart[index]) return;
    state.cart[index].qty += delta;
    if (state.cart[index].qty <= 0) {
      state.cart.splice(index, 1);
    }
    saveStorage("paws_cart", state.cart);
    updateBadges();
    renderCart();
  }

  function getCartTotals() {
    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discountRate = PROMO_CODES[state.promoCode] || 0;
    const discount = subtotal * discountRate;
    const afterDiscount = Math.max(0, subtotal - discount);
    const shipping = subtotal === 0 ? 0 : (afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE);
    const total = afterDiscount + shipping;
    return { subtotal, discount, afterDiscount, shipping, total };
  }

  function renderCart() {
    const itemCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
    els.drawerCount.textContent = itemCount;

    const { subtotal, discount, afterDiscount, shipping, total } = getCartTotals();

    // Free shipping meter
    const pct = Math.min(100, (afterDiscount / FREE_SHIPPING_THRESHOLD) * 100);
    els.shippingMeterFill.style.width = `${pct}%`;
    if (afterDiscount >= FREE_SHIPPING_THRESHOLD) {
      els.shippingMeterText.innerHTML = "<strong>Unlocked!</strong> You qualify for free carbon-neutral shipping.";
    } else {
      const remaining = FREE_SHIPPING_THRESHOLD - afterDiscount;
      els.shippingMeterText.innerHTML = `Add <strong>${formatMoney(remaining)}</strong> more for free shipping.`;
    }

    if (state.cart.length === 0) {
      els.cartItemsContainer.innerHTML = `
        <div style="text-align:center; padding: 48px 16px; color: var(--ink-secondary);">
          <p style="font-family: var(--font-display); font-size: 1.25rem; color: var(--ink-primary); margin: 0 0 8px;">Your bag is empty</p>
          <p style="margin: 0 0 20px; font-size: 0.92rem;">Treat your companion to something wholesome today.</p>
          <button class="btn btn-primary btn-sm" id="emptyCartBrowseBtn">Browse Essentials</button>
        </div>
      `;
      document.getElementById("emptyCartBrowseBtn").addEventListener("click", () => {
        closeOverlays();
        document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
      });
    } else {
      els.cartItemsContainer.innerHTML = state.cart.map((item, idx) => `
        <div class="cart-item">
          <img src="${item.image}" alt="${item.name}" />
          <div class="cart-item-info">
            <h4>${item.name}</h4>
            <div class="cart-item-variant">${item.variant}</div>
            <div class="cart-item-controls">
              <div class="qty-stepper">
                <button type="button" data-qty-dec="${idx}" aria-label="Decrease quantity">−</button>
                <span>${item.qty}</span>
                <button type="button" data-qty-inc="${idx}" aria-label="Increase quantity">+</button>
              </div>
              <strong>${formatMoney(item.price * item.qty)}</strong>
            </div>
          </div>
        </div>
      `).join("");
    }

    els.cartSubtotal.textContent = formatMoney(subtotal);
    if (discount > 0) {
      els.discountRow.style.display = "flex";
      els.cartDiscount.textContent = `-${formatMoney(discount)}`;
    } else {
      els.discountRow.style.display = "none";
    }
    els.cartShipping.textContent = subtotal === 0 ? "$0.00" : (shipping === 0 ? "Free" : formatMoney(shipping));
    els.cartTotal.textContent = formatMoney(total);
    els.openCheckoutBtn.disabled = state.cart.length === 0;
  }

  function updateBadges() {
    const cartCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
    els.cartCountBadge.textContent = cartCount;
    els.cartCountBadge.classList.toggle("hidden", cartCount === 0);

    const wishCount = state.wishlist.length;
    els.wishlistCountBadge.textContent = wishCount;
    els.wishlistCountBadge.classList.toggle("hidden", wishCount === 0);
  }

  // Overlays (Drawer & Modals)
  function closeOverlays() {
    els.cartDrawer.classList.remove("open");
    els.quickViewModal.classList.remove("open");
    els.checkoutModal.classList.remove("open");
    els.backdrop.classList.remove("open");
  }

  function openCart() {
    closeOverlays();
    renderCart();
    els.cartDrawer.classList.add("open");
    els.backdrop.classList.add("open");
  }

  function openQuickView(productId) {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    let selectedVariant = product.variants[0];

    closeOverlays();
    els.quickViewBody.innerHTML = `
      <div class="quickview-grid">
        <div class="quickview-img">
          <img src="${product.image}" alt="${product.name}" />
        </div>
        <div>
          <span class="product-pet-tag">${product.petLabel} • ${product.categoryLabel}</span>
          <h2 id="qvTitle" style="font-family: var(--font-display); font-size: 1.75rem; margin: 6px 0 8px;">${product.name}</h2>
          <div class="product-rating" style="margin-bottom: 12px;">
            <span class="stars">★★★★★</span>
            <strong>${product.rating.toFixed(1)}</strong>
            <span>(${product.reviews} verified reviews)</span>
          </div>
          <div style="font-size: 1.35rem; font-weight: 700; margin-bottom: 14px;">
            ${formatMoney(product.price)}
            ${product.oldPrice ? `<span style="font-size: 1rem; color: var(--ink-muted); text-decoration: line-through; margin-left: 8px;">${formatMoney(product.oldPrice)}</span>` : ""}
          </div>
          <p style="color: var(--ink-secondary); font-size: 0.95rem; margin: 0 0 16px;">${product.fullDesc}</p>

          <div style="font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;">Select Option</div>
          <div class="variant-pills" id="qvVariantList">
            ${product.variants.map((v, i) => `
              <button type="button" class="variant-pill ${i === 0 ? "active" : ""}" data-variant="${v}">${v}</button>
            `).join("")}
          </div>

          <div style="background: var(--bg-cream); padding: 12px 14px; border-radius: var(--radius-sm); font-size: 0.85rem; color: var(--ink-secondary); margin-bottom: 20px;">
            <strong style="color: var(--ink-primary);">Ingredients &amp; Materials:</strong> ${product.materials}
          </div>

          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn btn-primary" id="qvAddBtn" style="flex: 1;">Add to Bag — ${formatMoney(product.price)}</button>
          </div>
        </div>
      </div>
    `;

    els.quickViewBody.querySelectorAll("[data-variant]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedVariant = btn.dataset.variant;
        els.quickViewBody.querySelectorAll("[data-variant]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    document.getElementById("qvAddBtn").addEventListener("click", () => {
      addToCart(product.id, selectedVariant, 1);
      openCart();
    });

    els.quickViewModal.classList.add("open");
    els.backdrop.classList.add("open");
  }

  function openCheckout() {
    if (state.cart.length === 0) return;
    const { total } = getCartTotals();

    closeOverlays();
    els.checkoutBody.innerHTML = `
      <span class="section-eyebrow">Express Checkout</span>
      <h2 id="checkoutTitle" style="font-family: var(--font-display); font-size: 1.65rem; margin: 0 0 6px;">Complete your Paws order</h2>
      <p style="color: var(--ink-secondary); font-size: 0.92rem; margin: 0 0 16px;">Order total: <strong>${formatMoney(total)}</strong> (1% donated to local animal shelters)</p>

      <form class="checkout-grid" id="checkoutForm">
        <div class="form-row-2">
          <div class="field">
            <label for="coName">Pet Parent Name</label>
            <input id="coName" type="text" required placeholder="Alex Rivera" />
          </div>
          <div class="field">
            <label for="coPetName">Pet's Name (for a treat note!)</label>
            <input id="coPetName" type="text" placeholder="Barnaby" />
          </div>
        </div>
        <div class="field">
          <label for="coEmail">Email for Tracking</label>
          <input id="coEmail" type="email" required placeholder="alex@example.com" />
        </div>
        <div class="field">
          <label for="coAddress">Shipping Address</label>
          <input id="coAddress" type="text" required placeholder="123 Oakwood Lane, Portland, OR" />
        </div>
        <button type="submit" class="btn btn-primary" style="margin-top: 8px;">Place Order (${formatMoney(total)})</button>
      </form>
    `;

    document.getElementById("checkoutForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const petName = document.getElementById("coPetName").value.trim() || "your companion";
      const orderNum = `PAWS-${Math.floor(10000 + Math.random() * 90000)}`;

      state.cart = [];
      saveStorage("paws_cart", state.cart);
      updateBadges();
      renderCart();

      els.checkoutBody.innerHTML = `
        <div style="text-align: center; padding: 18px 8px;">
          <div style="width: 56px; height: 56px; border-radius: 50%; background: var(--accent-sage-soft); color: var(--accent-sage); display: grid; place-items: center; margin: 0 auto 14px; font-size: 1.5rem;">✓</div>
          <h2 style="font-family: var(--font-display); margin: 0 0 8px;">Order ${orderNum} Confirmed!</h2>
          <p style="color: var(--ink-secondary); margin: 0 0 22px;">
            Thank you for shopping with Paws! We're packing a fresh box for <strong>${petName}</strong> and have sent your receipt.
          </p>
          <button class="btn btn-primary" id="doneCheckoutBtn">Back to Store</button>
        </div>
      `;
      document.getElementById("doneCheckoutBtn").addEventListener("click", closeOverlays);
    });

    els.checkoutModal.classList.add("open");
    els.backdrop.classList.add("open");
  }

  // Interactive Pet Match Quiz
  const quizSteps = [
    {
      key: "pet",
      question: "Who are we shopping for today?",
      options: [
        { label: "🐶 Dog or Puppy", value: "dogs" },
        { label: "🐱 Cat or Kitten", value: "cats" },
        { label: "🐰 Bunny or Small Pet", value: "small" },
        { label: "🐾 Multi-Pet Household", value: "all" }
      ]
    },
    {
      key: "priority",
      question: "What's their biggest daily need?",
      options: [
        { label: "🥣 Wholesome Nutrition", value: "nutrition" },
        { label: "🛋️ Better Sleep & Comfort", value: "rest" },
        { label: "🎾 Play & Enrichment", value: "play" },
        { label: "✨ Coat & Skin Care", value: "grooming" }
      ]
    },
    {
      key: "vibe",
      question: "How would you describe their energy?",
      options: [
        { label: "⚡ Endless Zoomies", value: "active" },
        { label: "☁️ Cozy Couch Potato", value: "calm" },
        { label: "🤍 Gentle Senior", value: "senior" },
        { label: "🌱 Balanced & Curious", value: "all-ages" }
      ]
    }
  ];

  function renderQuiz() {
    const stepIdx = state.quiz.step;

    const progressHtml = `
      <div class="quiz-progress">
        ${quizSteps.map((_, i) => `<div class="quiz-step-bar ${i <= stepIdx ? "done" : ""}"></div>`).join("")}
      </div>
    `;

    if (stepIdx < quizSteps.length) {
      const current = quizSteps[stepIdx];
      els.quizContainer.innerHTML = `
        ${progressHtml}
        <span class="section-eyebrow" style="margin-bottom: 4px;">Question ${stepIdx + 1} of ${quizSteps.length}</span>
        <h3 class="quiz-question">${current.question}</h3>
        <div class="quiz-options">
          ${current.options.map((opt) => `
            <button type="button" class="quiz-option" data-quiz-choice="${opt.value}">${opt.label}</button>
          `).join("")}
        </div>
        ${stepIdx > 0 ? `<button type="button" class="btn btn-sm btn-secondary" id="quizBackBtn" style="margin-top: 16px;">← Back</button>` : ""}
      `;

      els.quizContainer.querySelectorAll("[data-quiz-choice]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.quiz.answers[current.key] = btn.dataset.quizChoice;
          state.quiz.step += 1;
          renderQuiz();
        });
      });

      const backBtn = document.getElementById("quizBackBtn");
      if (backBtn) {
        backBtn.addEventListener("click", () => {
          state.quiz.step = Math.max(0, state.quiz.step - 1);
          renderQuiz();
        });
      }
    } else {
      // Score products based on answers
      const { pet, priority, vibe } = state.quiz.answers;
      const scored = products
        .filter((p) => pet === "all" || p.pet === pet || p.quizTags.includes(pet))
        .map((p) => {
          let score = 0;
          if (p.quizTags.includes(priority)) score += 3;
          if (p.quizTags.includes(vibe)) score += 2;
          return { product: p, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 2)
        .map((x) => x.product);

      els.quizContainer.innerHTML = `
        <div class="quiz-progress">
          ${quizSteps.map(() => `<div class="quiz-step-bar done"></div>`).join("")}
        </div>
        <span class="section-eyebrow">Your Custom Match</span>
        <h3 class="quiz-question" style="margin-bottom: 6px;">Tailored Picks Ready to Pack</h3>
        <p style="font-size: 0.88rem; color: var(--ink-secondary); margin: 0;">Selected for your companion's routine and comfort.</p>

        <div class="quiz-result-grid">
          ${scored.map((p) => `
            <div class="quiz-rec-item">
              <img src="${p.image}" alt="${p.name}" />
              <strong style="font-size: 0.94rem; line-height: 1.25;">${p.name}</strong>
              <span style="font-size: 0.86rem; color: var(--ink-secondary);">${formatMoney(p.price)}</span>
              <button type="button" class="btn btn-sm btn-primary" data-quiz-add="${p.id}">Add to Bag</button>
            </div>
          `).join("")}
        </div>

        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          <button type="button" class="btn btn-sm btn-sage" id="quizAddAllBtn">Add Both to Bag</button>
          <button type="button" class="btn btn-sm btn-secondary" id="quizRetakeBtn">Retake Quiz</button>
        </div>
      `;

      els.quizContainer.querySelectorAll("[data-quiz-add]").forEach((btn) => {
        btn.addEventListener("click", () => addToCart(btn.dataset.quizAdd));
      });
      document.getElementById("quizAddAllBtn").addEventListener("click", () => {
        scored.forEach((p) => addToCart(p.id));
        openCart();
      });
      document.getElementById("quizRetakeBtn").addEventListener("click", () => {
        state.quiz = { step: 0, answers: {} };
        renderQuiz();
      });
    }
  }

  // Reviews
  function renderReviews() {
    els.reviewsGrid.innerHTML = testimonials.map((t) => `
      <article class="review-card">
        <div>
          <div class="stars" style="margin-bottom: 10px;" aria-label="${t.stars} out of 5 stars">★★★★★</div>
          <p class="review-quote">“${t.quote}”</p>
        </div>
        <div class="review-author">
          <div>
            <strong>${t.author}</strong>
            <span>${t.pet}</span>
          </div>
          <span style="color: var(--accent-sage); font-weight: 600;">Verified Buyer</span>
        </div>
      </article>
    `).join("");
  }

  // Event Listeners
  els.petPills.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.wishlistOnly = false;
      state.petFilter = btn.dataset.petFilter;
      renderCatalog();
    });
  });

  els.categoryFilter.addEventListener("change", (e) => {
    state.wishlistOnly = false;
    state.categoryFilter = e.target.value;
    renderCatalog();
  });

  els.sortSelect.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderCatalog();
  });

  els.categoryCards.forEach((card) => {
    card.addEventListener("click", () => {
      const target = card.dataset.categoryCard;
      state.wishlistOnly = false;
      if (target === "grooming") {
        state.petFilter = "all";
        state.categoryFilter = "grooming";
      } else {
        state.petFilter = target;
        state.categoryFilter = "all";
      }
      renderCatalog();
      document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
    });
  });

  els.jumpPetBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      state.wishlistOnly = false;
      state.petFilter = btn.dataset.jumpPet;
      state.categoryFilter = "all";
      els.mobileNav.classList.remove("open");
      renderCatalog();
      document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
    });
  });

  els.resetFiltersTopBtn.addEventListener("click", () => {
    resetFilters();
    document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
  });

  // Search
  els.searchToggleBtn.addEventListener("click", () => {
    els.searchDrawer.classList.toggle("open");
    if (els.searchDrawer.classList.contains("open")) {
      els.searchInput.focus();
    }
  });

  els.searchInput.addEventListener("input", (e) => {
    state.wishlistOnly = false;
    state.searchQuery = e.target.value;
    renderCatalog();
  });

  els.searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
  });

  els.clearSearchBtn.addEventListener("click", () => {
    state.searchQuery = "";
    els.searchInput.value = "";
    renderCatalog();
  });

  // Wishlist toggle filter
  els.wishlistFilterBtn.addEventListener("click", () => {
    state.wishlistOnly = !state.wishlistOnly;
    renderCatalog();
    document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
  });

  // Delegated product grid & quick-view triggers
  document.addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-add-cart]");
    if (addBtn) {
      addToCart(addBtn.dataset.addCart);
      return;
    }

    const wishBtn = e.target.closest("[data-wishlist-toggle]");
    if (wishBtn) {
      e.stopPropagation();
      toggleWishlist(wishBtn.dataset.wishlistToggle);
      return;
    }

    const qvTrigger = e.target.closest("[data-quick-view]");
    if (qvTrigger) {
      openQuickView(qvTrigger.dataset.quickView);
      return;
    }

    const decBtn = e.target.closest("[data-qty-dec]");
    if (decBtn) {
      updateCartQty(Number(decBtn.dataset.qtyDec), -1);
      return;
    }

    const incBtn = e.target.closest("[data-qty-inc]");
    if (incBtn) {
      updateCartQty(Number(incBtn.dataset.qtyInc), 1);
    }
  });

  // Cart & Modals
  els.cartOpenBtn.addEventListener("click", openCart);
  els.cartCloseBtn.addEventListener("click", closeOverlays);
  els.qvCloseBtn.addEventListener("click", closeOverlays);
  els.checkoutCloseBtn.addEventListener("click", closeOverlays);
  els.backdrop.addEventListener("click", closeOverlays);
  els.openCheckoutBtn.addEventListener("click", openCheckout);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeOverlays();
  });

  // Promo form
  els.promoForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const code = els.promoInput.value.trim().toUpperCase();
    if (PROMO_CODES[code]) {
      state.promoCode = code;
      saveStorage("paws_promo", code);
      renderCart();
      showToast(`Code ${code} applied — 15% off!`);
    } else {
      showToast("Invalid code. Try PAWS15 for 15% off.");
    }
  });

  // Newsletter
  els.newsletterForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = els.newsletterEmail.value.trim();
    if (!email) return;
    els.newsletterFeedback.textContent = `Welcome to the pack, ${email}! Use code PAWS15 at checkout for 15% off.`;
    els.newsletterForm.reset();
  });

  // Mobile Menu
  els.mobileMenuBtn.addEventListener("click", () => {
    els.mobileNav.classList.toggle("open");
  });

  // Initial render
  if (state.promoCode) {
    els.promoInput.value = state.promoCode;
  }
  updateBadges();
  renderCatalog();
  renderQuiz();
  renderReviews();
})();
