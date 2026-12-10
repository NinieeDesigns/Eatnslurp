(() => {
  const { BRAND_INFO, MENU_ITEMS, UYO_ZONES } = window.EATNSLURP_DATA;

  const KITCHEN_REELS = [
    {
      id: "reel-1",
      platform: "Instagram",
      url: "https://www.instagram.com/eatnslurp_official/reel/DguKpe0A1tb/",
      title: "Stir-fried rice & spiced veggies",
      meta: "@eatnslurp_official • Instagram",
      videoSrc: "assets/videos/kitchen-1.mp4",
    },
    {
      id: "reel-2",
      platform: "TikTok",
      url: "https://www.tiktok.com/@eatnslurp?_r=1&_t=ZS-9C4FhWDBZeJ",
      title: "Chicken & yam peppersoup",
      meta: "@eatnslurp • TikTok",
      videoSrc: "assets/videos/kitchen-5.mp4",
    },
    {
      id: "reel-3",
      platform: "Instagram",
      url: "https://www.instagram.com/eatnslurp_official/reel/DguKJCSg9E3/",
      title: "Sumptuous assorted meat stew",
      meta: "@eatnslurp_official • Instagram",
      videoSrc: "assets/videos/kitchen-2.mp4",
    },
    {
      id: "reel-4",
      platform: "TikTok",
      url: "https://www.tiktok.com/@eatnslurp?_r=1&_t=ZS-9C4FhWDBZeJ",
      title: "Packed vegetable soup litres",
      meta: "@eatnslurp • TikTok",
      videoSrc: "assets/videos/kitchen-4.mp4",
    },
  ];

  const STORAGE_KEY = "eatnslurp_order_bag_v1";
  const MOBILE_ALL_LIMIT = 4;
  const mobileMq = window.matchMedia("(max-width: 880px)");

  const state = {
    activeCategory: "all",
    searchQuery: "",
    mobileAllExpanded: false,
    panelStep: 1,
    globalSoupSize: "1 Litre",
    globalStewSize: "2 Litres",
    cardSelections: {},
    cart: loadCart(),
  };

  for (const item of MENU_ITEMS) {
    state.cardSelections[item.id] = {
      variantIndex: 0,
      optionIndex: 0,
      qty: 1,
    };
  }

  // ==========================================================================
  // UTILITIES
  // ==========================================================================

  function formatNaira(amount) {
    return `₦${Number(amount || 0).toLocaleString("en-NG")}`;
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignore storage quota errors
    }
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getItemCountInBag(itemId) {
    return state.cart
      .filter((entry) => entry.id === itemId)
      .reduce((sum, entry) => sum + entry.qty, 0);
  }

  // ==========================================================================
  // SMART MENU STAGE RENDERING
  // ==========================================================================

  function getFilteredItems() {
    const q = state.searchQuery.trim().toLowerCase();
    return MENU_ITEMS.filter((item) => {
      if (q) {
        const haystack = `${item.name} ${item.description} ${item.badge || ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
        return state.activeCategory === "all" || item.category === state.activeCategory;
      }
      return state.activeCategory === "all" || item.category === state.activeCategory;
    });
  }

  function renderMenu() {
    const stage = document.getElementById("menu-stage");
    if (!stage) return;

    const items = getFilteredItems();
    if (items.length === 0) {
      stage.innerHTML = `
        <div class="cart-empty" style="padding: 3rem 1.5rem;">
          <p style="margin: 0 0 0.75rem; font-weight: 600;">No dishes matched "${escapeHtml(state.searchQuery)}".</p>
          <button type="button" class="pill-btn pill-btn--dark" id="reset-search-btn">Show all dishes</button>
        </div>
      `;
      document.getElementById("reset-search-btn")?.addEventListener("click", () => {
        state.activeCategory = "all";
        state.searchQuery = "";
        const searchInput = document.getElementById("menu-search");
        if (searchInput) searchInput.value = "";
        syncCategoryUI("all");
        renderMenu();
      });
      return;
    }

    // Use the smart interactive Litre Builder for "soups" and "stews" when not searching across all
    if (state.activeCategory === "soups" || state.activeCategory === "stews") {
      stage.innerHTML = buildLitreBuilderHTML(state.activeCategory, items);
      return;
    }

    const useMobileCap =
      state.activeCategory === "all" &&
      !state.searchQuery.trim() &&
      mobileMq.matches &&
      items.length > MOBILE_ALL_LIMIT;

    const visibleItems =
      useMobileCap && !state.mobileAllExpanded ? items.slice(0, MOBILE_ALL_LIMIT) : items;

    const remainingCount = items.length - MOBILE_ALL_LIMIT;
    const seeMoreHtml = useMobileCap
      ? `
        <div class="menu-see-more-wrap">
          <button
            type="button"
            class="pill-btn ${state.mobileAllExpanded ? "pill-btn--outline-dark" : "pill-btn--dark"} menu-see-more-btn"
            data-action="toggle-mobile-all"
            aria-expanded="${state.mobileAllExpanded ? "true" : "false"}"
          >
            ${state.mobileAllExpanded ? "Show less" : `See more (${remainingCount} more dishes)`}
          </button>
        </div>
      `
      : "";

    stage.innerHTML = `<div class="menu-grid">${visibleItems.map((item) => buildDishCardHTML(item)).join("")}</div>${seeMoreHtml}`;
  }

  function buildLitreBuilderHTML(category, items) {
    const isSoups = category === "soups";
    const globalSizes = isSoups
      ? ["1 Litre", "2 Litres", "3 Litres", "4 Litres", "5 Litres"]
      : ["2 Litres", "2.5 Litres", "3.4 Litres", "4 Litres", "5 Litres"];
    const activeGlobal = isSoups ? state.globalSoupSize : state.globalStewSize;

    const globalSizePills = globalSizes
      .map(
        (size) => `
        <button
          type="button"
          class="variant-pill ${size === activeGlobal ? "is-selected" : ""}"
          data-action="set-global-size"
          data-category="${category}"
          data-size="${size}"
        >
          ${size}
        </button>
      `
      )
      .join("");

    const renderRow = (item) => {
      const sel = state.cardSelections[item.id];
      const activeVariant = item.variants[sel.variantIndex] || item.variants[0];
      const inBag = getItemCountInBag(item.id);
      const variantPills = item.variants
        .map(
          (v, idx) => `
          <button
            type="button"
            class="variant-pill ${idx === sel.variantIndex ? "is-selected" : ""}"
            data-action="select-variant"
            data-item-id="${item.id}"
            data-index="${idx}"
          >
            ${escapeHtml(v.label)}
          </button>
        `
        )
        .join("");

      return `
        <article class="litre-row" data-item-id="${item.id}">
          <img src="${item.image}" alt="${escapeHtml(item.name)}" class="litre-row-thumb" loading="lazy" decoding="async" width="76" height="76" />
          <div>
            <div class="litre-row-title-line">
              <h3>${escapeHtml(item.name)}</h3>
              ${inBag > 0 ? `<span class="in-bag-tag tabular-nums">${inBag} in bag</span>` : ""}
            </div>
            <p class="litre-row-desc">${escapeHtml(item.description)}</p>
            <div class="variant-pills" style="margin-top: 0.5rem;">${variantPills}</div>
          </div>
          <div class="litre-row-controls">
            <span class="litre-row-price tabular-nums">${formatNaira(activeVariant.price)}</span>
            <div class="qty-stepper" aria-label="Quantity selector">
              <button type="button" class="qty-btn" data-action="card-qty" data-delta="-1" data-item-id="${item.id}" aria-label="Decrease quantity">&minus;</button>
              <span class="qty-value tabular-nums">${sel.qty}</span>
              <button type="button" class="qty-btn" data-action="card-qty" data-delta="1" data-item-id="${item.id}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="add-dish-btn" data-action="add-to-cart" data-item-id="${item.id}" style="flex: 0 0 auto; min-width: 110px;">
              Add &bull; ${formatNaira(activeVariant.price * sel.qty)}
            </button>
          </div>
        </article>
      `;
    };

    let rowsSectionHtml = "";
    if (!isSoups) {
      const litreStews = items.filter((i) => i.variants.length > 1);
      const fishStews = items.filter((i) => i.variants.length === 1);
      rowsSectionHtml = `
        ${litreStews.length ? `<div class="litre-rows-list">${litreStews.map(renderRow).join("")}</div>` : ""}
        ${fishStews.length ? `<h3 class="litre-subhead">Special fish selections (15 pcs)</h3><div class="litre-rows-list">${fishStews.map(renderRow).join("")}</div>` : ""}
      `;
    } else {
      rowsSectionHtml = `<div class="litre-rows-list">${items.map(renderRow).join("")}</div>`;
    }

    return `
      <div class="litre-builder-wrap">
        <div class="litre-size-bar" role="group" aria-label="Select pot volume">
          <span class="litre-size-label">Select pot volume:</span>
          <div class="litre-global-sizes">${globalSizePills}</div>
        </div>
        ${rowsSectionHtml}
      </div>
    `;
  }

  function buildDishCardHTML(item) {
    const sel = state.cardSelections[item.id];
    const activeVariant = item.variants[sel.variantIndex] || item.variants[0];
    const inBag = getItemCountInBag(item.id);

    const variantButtons = item.variants
      .map(
        (v, idx) => `
        <button
          type="button"
          class="variant-pill ${idx === sel.variantIndex ? "is-selected" : ""}"
          data-action="select-variant"
          data-item-id="${item.id}"
          data-index="${idx}"
        >
          ${escapeHtml(v.label)}
        </button>
      `
      )
      .join("");

    const optionButtons = item.options
      ? `
        <div>
          <span class="config-label">${escapeHtml(item.optionsLabel || "Option")}</span>
          <div class="variant-pills">
            ${item.options
              .map(
                (opt, idx) => `
              <button
                type="button"
                class="variant-pill ${idx === sel.optionIndex ? "is-selected" : ""}"
                data-action="select-option"
                data-item-id="${item.id}"
                data-index="${idx}"
              >
                ${escapeHtml(opt)}
              </button>
            `
              )
              .join("")}
          </div>
        </div>
      `
      : "";

    return `
      <article class="dish-card" data-item-id="${item.id}">
        <div class="dish-card-media">
          <img src="${item.image}" alt="${escapeHtml(item.name)}" loading="lazy" decoding="async" />
          ${item.badge ? `<span class="dish-badge">${escapeHtml(item.badge)}</span>` : ""}
        </div>
        <div class="dish-card-body">
          <div class="dish-header">
            <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
              <h3 class="dish-name">${escapeHtml(item.name)}</h3>
              ${inBag > 0 ? `<span class="in-bag-tag tabular-nums">${inBag} in bag</span>` : ""}
            </div>
            <span class="dish-price tabular-nums">${formatNaira(activeVariant.price)}</span>
          </div>
          <p class="dish-desc">${escapeHtml(item.description)}</p>
          <div class="dish-config">
            ${optionButtons}
            <div>
              <span class="config-label">Size / portion</span>
              <div class="variant-pills">${variantButtons}</div>
            </div>
            <div class="dish-actions">
              <div class="qty-stepper" aria-label="Quantity selector">
                <button type="button" class="qty-btn" data-action="card-qty" data-delta="-1" data-item-id="${item.id}" aria-label="Decrease quantity">&minus;</button>
                <span class="qty-value tabular-nums">${sel.qty}</span>
                <button type="button" class="qty-btn" data-action="card-qty" data-delta="1" data-item-id="${item.id}" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="add-dish-btn" data-action="add-to-cart" data-item-id="${item.id}">
                Add &bull; ${formatNaira(activeVariant.price * sel.qty)}
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function updateSingleItemUI(itemId) {
    const item = MENU_ITEMS.find((m) => m.id === itemId);
    if (!item) return;
    const card = document.querySelector(`#menu-stage [data-item-id="${itemId}"]`);
    if (!card) return;

    const sel = state.cardSelections[itemId];
    const activeVariant = item.variants[sel.variantIndex] || item.variants[0];
    const inBag = getItemCountInBag(itemId);

    // Update variant pills
    card.querySelectorAll('[data-action="select-variant"]').forEach((pill) => {
      pill.classList.toggle("is-selected", Number(pill.dataset.index) === sel.variantIndex);
    });

    // Update option pills
    card.querySelectorAll('[data-action="select-option"]').forEach((pill) => {
      pill.classList.toggle("is-selected", Number(pill.dataset.index) === sel.optionIndex);
    });

    // Update price, qty, and add button text
    const priceEl = card.querySelector(".dish-price, .litre-row-price");
    if (priceEl) priceEl.textContent = formatNaira(activeVariant.price);

    const qtyEl = card.querySelector(".qty-value");
    if (qtyEl) qtyEl.textContent = String(sel.qty);

    const addBtn = card.querySelector('[data-action="add-to-cart"]');
    if (addBtn) addBtn.innerHTML = `Add &bull; ${formatNaira(activeVariant.price * sel.qty)}`;

    syncItemBagTag(card, inBag);
  }

  function syncItemBagTag(card, inBag) {
    let tag = card.querySelector(".in-bag-tag");
    if (inBag > 0) {
      if (!tag) {
        tag = document.createElement("span");
        tag.className = "in-bag-tag tabular-nums";
        const anchor = card.querySelector(".litre-row-title-line, .dish-header > div");
        if (anchor) anchor.appendChild(tag);
      }
      tag.textContent = `${inBag} in bag`;
    } else if (tag) {
      tag.remove();
    }
  }

  function refreshAllInBagTags() {
    document.querySelectorAll("#menu-stage [data-item-id]").forEach((card) => {
      const id = card.dataset.itemId;
      syncItemBagTag(card, getItemCountInBag(id));
    });
  }

  function handleMenuStageClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;

    const { action, itemId } = btn.dataset;

    if (action === "toggle-mobile-all") {
      state.mobileAllExpanded = !state.mobileAllExpanded;
      renderMenu();
      if (!state.mobileAllExpanded) {
        document.getElementById("menu")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    if (action === "set-global-size") {
      const { category, size } = btn.dataset;
      if (category === "soups") state.globalSoupSize = size;
      if (category === "stews") state.globalStewSize = size;
      MENU_ITEMS.filter((m) => m.category === category).forEach((m) => {
        const idx = m.variants.findIndex((v) => v.label === size);
        if (idx !== -1) state.cardSelections[m.id].variantIndex = idx;
      });
      // Update global bar pills + each row in place (no image reload!)
      document.querySelectorAll('#menu-stage [data-action="set-global-size"]').forEach((p) => {
        p.classList.toggle("is-selected", p.dataset.size === size);
      });
      MENU_ITEMS.filter((m) => m.category === category).forEach((m) => updateSingleItemUI(m.id));
      return;
    }

    const item = MENU_ITEMS.find((m) => m.id === itemId);
    if (!item) return;
    const sel = state.cardSelections[itemId];

    if (action === "select-variant") {
      sel.variantIndex = Number(btn.dataset.index) || 0;
      updateSingleItemUI(itemId);
    } else if (action === "select-option") {
      sel.optionIndex = Number(btn.dataset.index) || 0;
      updateSingleItemUI(itemId);
    } else if (action === "card-qty") {
      const delta = Number(btn.dataset.delta) || 0;
      sel.qty = Math.max(1, Math.min(25, sel.qty + delta));
      updateSingleItemUI(itemId);
    } else if (action === "add-to-cart") {
      addItemToCart(item, sel);
      sel.qty = 1;
      updateSingleItemUI(itemId);
    }
  }

  // ==========================================================================
  // CART, QUICK SIDES & 2-STEP ORDER PANEL
  // ==========================================================================

  function addItemToCart(item, sel) {
    const variant = item.variants[sel.variantIndex] || item.variants[0];
    const chosenOption = item.options ? item.options[sel.optionIndex] : null;
    const cartKey = `${item.id}__${variant.label}__${chosenOption || ""}`;

    const existing = state.cart.find((entry) => entry.key === cartKey);
    if (existing) {
      existing.qty += sel.qty;
    } else {
      state.cart.push({
        key: cartKey,
        id: item.id,
        name: item.name,
        variantLabel: variant.label,
        optionLabel: chosenOption,
        unitPrice: variant.price,
        qty: sel.qty,
      });
    }

    saveCart();
    renderCart();
    showToast(`Added ${sel.qty}x ${item.name} (${variant.label})`);
  }

  function renderQuickSides() {
    const container = document.getElementById("quick-side-pills");
    if (!container) return;
    const sides = MENU_ITEMS.filter((item) => item.category === "sides");
    container.innerHTML = sides
      .map((side) => {
        const price = side.variants[0].price;
        return `
          <button type="button" class="quick-side-btn" data-quick-side="${side.id}">
            + ${escapeHtml(side.name.replace("Boiled / Fried ", ""))} (${formatNaira(price)})
          </button>
        `;
      })
      .join("");
  }

  function renderCart() {
    const listEl = document.getElementById("cart-list");
    const countEl = document.getElementById("summary-item-count");
    const subtotalEl = document.getElementById("summary-subtotal");
    const totalEl = document.getElementById("summary-total");
    const step2TotalEl = document.getElementById("step2-total");
    const headerBadge = document.getElementById("header-bag-count");
    const panelBagCount = document.getElementById("panel-bag-count");

    const totalUnits = state.cart.reduce((sum, entry) => sum + entry.qty, 0);
    const subtotal = state.cart.reduce((sum, entry) => sum + entry.unitPrice * entry.qty, 0);

    if (countEl) countEl.textContent = String(totalUnits);
    if (subtotalEl) subtotalEl.textContent = formatNaira(subtotal);
    if (totalEl) totalEl.textContent = formatNaira(subtotal);
    if (step2TotalEl) step2TotalEl.textContent = formatNaira(subtotal);
    if (headerBadge) headerBadge.textContent = String(totalUnits);
    if (panelBagCount) panelBagCount.textContent = String(totalUnits);

    if (!listEl) return;

    if (state.cart.length === 0) {
      listEl.innerHTML = `
        <div class="cart-empty">
          Your bag is empty. Select a peppersoup bowl, litre pot, or side on the left.
        </div>
      `;
      return;
    }

    listEl.innerHTML = state.cart
      .map(
        (entry) => `
        <div class="cart-item" data-cart-key="${escapeHtml(entry.key)}">
          <div>
            <p class="cart-item-title">${escapeHtml(entry.name)}</p>
            <div class="cart-item-meta">
              ${escapeHtml(entry.variantLabel)}${entry.optionLabel ? ` &bull; ${escapeHtml(entry.optionLabel)}` : ""} &bull; ${formatNaira(entry.unitPrice)} each
            </div>
          </div>
          <div class="cart-item-controls">
            <button type="button" class="cart-mini-btn" data-cart-action="dec" data-key="${escapeHtml(entry.key)}" aria-label="Decrease">&minus;</button>
            <span class="tabular-nums" style="min-width: 18px; text-align: center; font-weight: 700; font-size: 0.85rem;">${entry.qty}</span>
            <button type="button" class="cart-mini-btn" data-cart-action="inc" data-key="${escapeHtml(entry.key)}" aria-label="Increase">+</button>
            <span class="cart-item-price tabular-nums" style="min-width: 72px;">${formatNaira(entry.unitPrice * entry.qty)}</span>
          </div>
        </div>
      `
      )
      .join("");
  }

  function handleCartListClick(e) {
    const btn = e.target.closest("[data-cart-action]");
    if (!btn) return;

    const { cartAction, key } = btn.dataset;
    const idx = state.cart.findIndex((entry) => entry.key === key);
    if (idx === -1) return;

    if (cartAction === "inc") {
      state.cart[idx].qty += 1;
    } else if (cartAction === "dec") {
      state.cart[idx].qty -= 1;
      if (state.cart[idx].qty <= 0) {
        state.cart.splice(idx, 1);
      }
    }

    saveCart();
    renderCart();
    refreshAllInBagTags();
    if (state.cart.length === 0) {
      setPanelStep(1);
    }
  }

  function setPanelStep(step) {
    state.panelStep = step;
    const p1 = document.getElementById("panel-step-1");
    const p2 = document.getElementById("panel-step-2");
    const t1 = document.getElementById("step-tab-bag");
    const t2 = document.getElementById("step-tab-delivery");

    if (step === 2 && state.cart.length === 0) {
      showToast("Add at least one dish to your bag first.");
      return;
    }

    p1?.classList.toggle("is-hidden", step !== 1);
    p2?.classList.toggle("is-hidden", step !== 2);
    t1?.classList.toggle("is-active", step === 1);
    t2?.classList.toggle("is-active", step === 2);
  }

  function syncCategoryUI(category) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const active = b.dataset.cat === category;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  // ==========================================================================
  // WHATSAPP CHECKOUT & RECEIPT
  // ==========================================================================

  function populateUyoZones() {
    const select = document.getElementById("cust-zone");
    if (!select || !Array.isArray(UYO_ZONES)) return;
    select.innerHTML = UYO_ZONES.map(
      (zone) => `<option value="${escapeHtml(zone)}">${escapeHtml(zone)}</option>`
    ).join("");
  }

  function initDateDefaults() {
    const dateInput = document.getElementById("cust-date");
    if (!dateInput) return;
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const todayIso = `${yyyy}-${mm}-${dd}`;
    dateInput.min = todayIso;
    if (!dateInput.value) dateInput.value = todayIso;
  }

  function formatDateDisplay(isoDate) {
    if (!isoDate) return "(Not selected)";
    const parsed = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString("en-NG", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function formatTimeDisplay(time24) {
    if (!time24 || !time24.includes(":")) return time24 || "(Not selected)";
    const [hStr, mStr] = time24.split(":");
    let h = Number(hStr);
    const suffix = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${mStr} ${suffix}`;
  }

  function getFormDetails() {
    return {
      name: document.getElementById("cust-name")?.value.trim() || "",
      phone: document.getElementById("cust-phone")?.value.trim() || "",
      zone: document.getElementById("cust-zone")?.value || "",
      date: document.getElementById("cust-date")?.value || "",
      time: document.getElementById("cust-time")?.value || "",
      address: document.getElementById("cust-address")?.value.trim() || "",
      notes: document.getElementById("cust-notes")?.value.trim() || "",
    };
  }

  function buildOrderSummaryText(requireDetails = false) {
    if (state.cart.length === 0) {
      showToast("Please add at least one dish to your order first.");
      return null;
    }

    const form = getFormDetails();
    if (requireDetails && (!form.name || !form.phone || !form.address || !form.date || !form.time)) {
      showToast("Please enter your name, phone, address, day, and time wanted.");
      if (!form.name) document.getElementById("cust-name")?.focus();
      else if (!form.phone) document.getElementById("cust-phone")?.focus();
      else if (!form.address) document.getElementById("cust-address")?.focus();
      else if (!form.date) document.getElementById("cust-date")?.focus();
      else document.getElementById("cust-time")?.focus();
      return null;
    }

    const subtotal = state.cart.reduce((sum, entry) => sum + entry.unitPrice * entry.qty, 0);
    const lines = [
      "🍲 *NEW EATNSLURP ORDER*",
      "──────────────────────",
      ...state.cart.map((entry, i) => {
        const opt = entry.optionLabel ? ` [${entry.optionLabel}]` : "";
        return `${i + 1}. ${entry.qty}x ${entry.name} (${entry.variantLabel}${opt}) — ${formatNaira(entry.unitPrice * entry.qty)}`;
      }),
      "──────────────────────",
      `Food subtotal: ${formatNaira(subtotal)}`,
      "Dispatch fee: Confirmed on WhatsApp",
      "",
      `Customer: ${form.name || "(Not entered yet)"}`,
      `Phone: ${form.phone || "(Not entered yet)"}`,
      `Delivery area: ${form.zone}`,
      `Day wanted: ${formatDateDisplay(form.date)}`,
      `Time wanted: ${formatTimeDisplay(form.time)}`,
      `Address: ${form.address || "(Not entered yet)"}`,
    ];

    if (form.notes) {
      lines.push(`Notes / Off-menu: ${form.notes}`);
    }
    lines.push("", "Note: Off-menu demands attract additional charges.");

    return lines.join("\n");
  }

  function buildWhatsAppUrl(text) {
    return `https://wa.me/${BRAND_INFO.phoneIntl}?text=${encodeURIComponent(text)}`;
  }

  // ==========================================================================
  // KITCHEN REELS & MODALS
  // ==========================================================================

  function renderVideos() {
    const grid = document.getElementById("video-grid");
    if (!grid) return;

    grid.innerHTML = KITCHEN_REELS.map(
      (reel) => `
      <a
        class="video-card reveal"
        href="${reel.url}"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Watch ${escapeHtml(reel.title)} on ${escapeHtml(reel.platform)}"
      >
        <div class="video-thumb-wrap">
          <video
            data-src="${reel.videoSrc}"
            data-lazy-video
            preload="none"
            muted
            loop
            playsinline
            webkit-playsinline
          ></video>
          <span class="video-tag">${escapeHtml(reel.platform)}</span>
          <span class="video-ext-badge" aria-hidden="true">
            <span>Open ${escapeHtml(reel.platform)}</span>
            <span>&#8599;</span>
          </span>
        </div>
        <div class="video-meta">
          <h4>${escapeHtml(reel.title)}</h4>
          <p>${escapeHtml(reel.meta)}</p>
        </div>
      </a>
    `
    ).join("");
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("is-open");
    document.body.style.overflow = "hidden";
    if (id === "mobile-drawer") {
      document.getElementById("mobile-menu-btn")?.setAttribute("aria-expanded", "true");
    }
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("is-open");
    document.body.style.overflow = "";
    if (id === "mobile-drawer") {
      document.getElementById("mobile-menu-btn")?.setAttribute("aria-expanded", "false");
    }
  }

  // ==========================================================================
  // SMART VIDEO LOADER & VIEWPORT PLAYBACK (Prevents 20MB initial download stampede)
  // ==========================================================================

  function hydrateVideo(vid) {
    if (!vid || vid.dataset.hydrated === "true") return;
    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;
    vid.setAttribute("muted", "");
    vid.setAttribute("playsinline", "");
    vid.setAttribute("webkit-playsinline", "");
    const src = vid.dataset.src;
    if (src) {
      vid.src = src;
      vid.preload = "auto";
      vid.load();
    }
    vid.dataset.hydrated = "true";
  }

  function safePlayVideo(vid) {
    if (!vid) return;
    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;
    const p = vid.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {});
    }
  }

  function initSmartVideos() {
    // Ensure primary center hero video is explicitly muted/playsInline for iOS Safari
    const heroPrimary = document.querySelector(".hero-video-stage video[src]");
    if (heroPrimary) safePlayVideo(heroPrimary);

    // 1. Desktop-only Hero side panels (never downloaded on <=880px mobile screens)
    const sideVideos = Array.from(document.querySelectorAll("video[data-hero-side]"));
    const desktopMq = window.matchMedia("(min-width: 881px)");
    const syncHeroSideVideos = () => {
      if (desktopMq.matches) {
        sideVideos.forEach((vid) => {
          hydrateVideo(vid);
          safePlayVideo(vid);
        });
      } else {
        sideVideos.forEach((vid) => vid.pause());
      }
    };
    syncHeroSideVideos();
    if (typeof desktopMq.addEventListener === "function") {
      desktopMq.addEventListener("change", syncHeroSideVideos);
    } else if (typeof desktopMq.addListener === "function") {
      desktopMq.addListener(syncHeroSideVideos);
    }

    // One-time touch/click unlock for iOS Low Power Mode where autoplay pauses until first interaction
    const unlockIOSVideos = () => {
      const heroSec = document.querySelector(".hero");
      if (heroSec) {
        const rect = heroSec.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight && heroPrimary && heroPrimary.paused) {
          safePlayVideo(heroPrimary);
        }
      }
    };
    window.addEventListener("touchstart", unlockIOSVideos, { once: true, passive: true });
    window.addEventListener("click", unlockIOSVideos, { once: true, passive: true });

    // 2. Pause Hero videos when scrolled completely past the hero to save iOS hardware decoders
    const heroSection = document.querySelector(".hero");
    if (heroSection && typeof IntersectionObserver === "function") {
      const heroVideos = Array.from(heroSection.querySelectorAll("video"));
      const heroObs = new IntersectionObserver(
        (entries) => {
          const visible = entries[0]?.isIntersecting;
          heroVideos.forEach((vid) => {
            if (visible) {
              if (!vid.hasAttribute("data-hero-side") || desktopMq.matches) {
                safePlayVideo(vid);
              }
            } else {
              vid.pause();
            }
          });
        },
        { threshold: 0.01 }
      );
      heroObs.observe(heroSection);
    }

    // 3. Lazy-load & viewport-play/pause all below-the-fold videos (#story, #guide, #videos)
    const lazyVideos = Array.from(document.querySelectorAll("video[data-lazy-video]"));
    if (!lazyVideos.length) return;

    if (typeof IntersectionObserver !== "function") {
      lazyVideos.forEach((vid) => {
        hydrateVideo(vid);
        safePlayVideo(vid);
      });
      return;
    }

    const loadObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const vid = entry.target;
          if (entry.isIntersecting) {
            hydrateVideo(vid);
            safePlayVideo(vid);
          } else if (vid.dataset.hydrated === "true") {
            vid.pause();
          }
        });
      },
      { rootMargin: "80px 0px", threshold: 0.01 }
    );

    lazyVideos.forEach((vid) => loadObs.observe(vid));
  }

  // ==========================================================================
  // FULL-SCREEN SEQUENTIAL VIDEO ROTATOR (Events — viewport-aware lazy load)
  // ==========================================================================

  function initVideoRotator(stageId, maxClipMs = 7000) {
    const stage = document.getElementById(stageId);
    if (!stage) return;
    const videos = Array.from(stage.querySelectorAll("video.stage-video"));
    if (videos.length === 0) return;

    let currentIdx = 0;
    let advanceTimer = null;
    let isVisible = false;

    const showIndex = (nextIdx) => {
      clearTimeout(advanceTimer);
      const prev = videos[currentIdx];
      const next = videos[nextIdx];

      hydrateVideo(next);
      if (next.readyState >= 1) {
        try {
          next.currentTime = 0;
        } catch {
          // Ignore seek errors on unbuffered iOS Safari streams
        }
      }
      next.classList.add("is-active");
      if (isVisible) safePlayVideo(next);

      if (prev && prev !== next) {
        prev.classList.remove("is-active");
        setTimeout(() => {
          if (!prev.classList.contains("is-active")) {
            prev.pause();
          }
        }, 750);
      }

      currentIdx = nextIdx;
      if (isVisible && videos.length > 1) {
        advanceTimer = setTimeout(() => {
          showIndex((currentIdx + 1) % videos.length);
        }, maxClipMs);
      }
    };

    videos.forEach((vid, idx) => {
      vid.addEventListener("ended", () => {
        if (idx === currentIdx && isVisible) {
          showIndex((currentIdx + 1) % videos.length);
        }
      });
    });

    const startStage = () => {
      if (isVisible) return;
      isVisible = true;
      hydrateVideo(videos[currentIdx]);
      videos[currentIdx].classList.add("is-active");
      safePlayVideo(videos[currentIdx]);
      if (videos.length > 1) {
        // Pre-hydrate next clip only once user approaches Events section
        hydrateVideo(videos[(currentIdx + 1) % videos.length]);
        clearTimeout(advanceTimer);
        advanceTimer = setTimeout(() => {
          showIndex((currentIdx + 1) % videos.length);
        }, maxClipMs);
      } else {
        videos[0].loop = true;
      }
    };

    const pauseStage = () => {
      isVisible = false;
      clearTimeout(advanceTimer);
      videos.forEach((v) => v.pause());
    };

    if (typeof IntersectionObserver !== "function") {
      startStage();
      return;
    }

    const stageObs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          startStage();
        } else {
          pauseStage();
        }
      },
      { rootMargin: "360px 0px", threshold: 0.01 }
    );
    stageObs.observe(stage);
  }

  // ==========================================================================
  // NON-DISRUPTIVE SCROLL REVEALS (IntersectionObserver + self-cleaning fallback)
  // ==========================================================================

  function initScrollReveals() {
    const targets = Array.from(document.querySelectorAll(".reveal"));
    if (!targets.length) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || typeof IntersectionObserver !== "function") {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    let pending = new Set(targets);
    let rafId = 0;

    const markVisible = (el) => {
      el.classList.add("is-visible");
      pending.delete(el);
      if (pending.size === 0) {
        window.removeEventListener("scroll", onScrollFallback);
      }
    };

    const revealVisibleInViewport = () => {
      rafId = 0;
      pending.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 60) {
          markVisible(el);
        }
      });
    };

    const onScrollFallback = () => {
      if (!rafId && pending.size > 0) {
        rafId = window.requestAnimationFrame(revealVisibleInViewport);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            markVisible(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -30px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    revealVisibleInViewport();
    if (pending.size > 0) {
      window.addEventListener("scroll", onScrollFallback, { passive: true });
    }
  }

  // ==========================================================================
  // BOOTSTRAP
  // ==========================================================================

  function init() {
    const allBtn = document.getElementById("tab-all-btn");
    if (allBtn) allBtn.textContent = `All dishes (${MENU_ITEMS.length})`;

    populateUyoZones();
    initDateDefaults();
    renderMenu();
    renderQuickSides();
    renderCart();
    renderVideos();
    initSmartVideos();
    initVideoRotator("events-video-stage", 7500);
    initScrollReveals();

    // Header backdrop on scroll
    const header = document.getElementById("site-header");
    const syncHeader = () => {
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });

    // Smooth anchor navigation
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const href = anchor.getAttribute("href");
        if (!href || href === "#") return;
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    // Re-sync All dishes mobile 4-card cap if viewport crosses 880px
    const onMobileMqChange = () => {
      if (state.activeCategory === "all") renderMenu();
    };
    if (typeof mobileMq.addEventListener === "function") {
      mobileMq.addEventListener("change", onMobileMqChange);
    } else if (typeof mobileMq.addListener === "function") {
      mobileMq.addListener(onMobileMqChange);
    }

    // Category tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeCategory = btn.dataset.cat;
        syncCategoryUI(state.activeCategory);
        renderMenu();
      });
    });

    // Search filter (light debounce prevents DOM thrashing on mobile typing)
    let searchTimer = 0;
    document.getElementById("menu-search")?.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => renderMenu(), 120);
    });

    // Menu & Cart interactions
    document.getElementById("menu-stage")?.addEventListener("click", handleMenuStageClick);
    document.getElementById("cart-list")?.addEventListener("click", handleCartListClick);

    // Quick sides pairing buttons
    document.getElementById("quick-side-pills")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-quick-side]");
      if (!btn) return;
      const side = MENU_ITEMS.find((m) => m.id === btn.dataset.quickSide);
      if (!side) return;
      addItemToCart(side, { variantIndex: 0, optionIndex: 0, qty: 1 });
      refreshAllInBagTags();
    });

    document.getElementById("clear-bag-btn")?.addEventListener("click", () => {
      if (state.cart.length === 0) return;
      state.cart = [];
      saveCart();
      renderCart();
      refreshAllInBagTags();
      setPanelStep(1);
      showToast("Order bag cleared");
    });

    // 2-Step Order Panel switching
    document.getElementById("step-tab-bag")?.addEventListener("click", () => setPanelStep(1));
    document.getElementById("step-tab-delivery")?.addEventListener("click", () => setPanelStep(2));
    document.getElementById("go-delivery-btn")?.addEventListener("click", () => setPanelStep(2));
    document.getElementById("back-to-bag-btn")?.addEventListener("click", () => setPanelStep(1));

    // WhatsApp checkout (with iOS Safari / in-app browser popup-blocker fallback)
    document.getElementById("checkout-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (state.cart.length === 0) {
        setPanelStep(1);
        showToast("Please add at least one dish to your order first.");
        return;
      }
      const summary = buildOrderSummaryText(true);
      if (!summary) return;
      const url = buildWhatsAppUrl(summary);
      const popup = window.open(url, "_blank", "noopener,noreferrer");
      if (!popup) {
        window.location.href = url;
      }
    });

    // Receipt preview modal
    document.getElementById("preview-receipt-btn")?.addEventListener("click", () => {
      const summary = buildOrderSummaryText(false);
      if (!summary) return;
      document.getElementById("receipt-text").textContent = summary;
      document.getElementById("modal-wa-link").href = buildWhatsAppUrl(summary);
      openModal("receipt-modal");
    });

    document.getElementById("copy-receipt-btn")?.addEventListener("click", async () => {
      const text = document.getElementById("receipt-text")?.textContent || "";
      try {
        await navigator.clipboard.writeText(text);
        showToast("Order summary copied!");
      } catch {
        showToast("Select and copy the summary text above.");
      }
    });

    // Flyer Lightbox
    document.querySelectorAll("[data-flyer-src]").forEach((card) => {
      card.addEventListener("click", () => {
        document.getElementById("flyer-modal-title").textContent = card.dataset.flyerTitle || "Menu Flyer";
        document.getElementById("flyer-modal-img").src = card.dataset.flyerSrc;
        openModal("flyer-modal");
      });
    });

    // Mobile Drawer
    document.getElementById("mobile-menu-btn")?.addEventListener("click", () => openModal("mobile-drawer"));
    document.querySelectorAll(".mobile-nav-link").forEach((link) => {
      link.addEventListener("click", () => closeModal("mobile-drawer"));
    });

    // Modal Close handlers
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop.is-open").forEach((m) => closeModal(m.id));
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
