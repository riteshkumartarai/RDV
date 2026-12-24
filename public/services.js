
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const currency = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value / 100);
  const storageKey = 'rdv-service-cart-v1';

  // Each entry points to one cell in a 3 × 3 sheet: [sheet, column, row].
  const serviceImages = {
    'fabric-sofa': ['cleaning', 0, 0], 'leather-sofa': ['cleaning', 1, 0], 'sofa-bed': ['cleaning', 2, 0],
    'carpet': ['cleaning', 0, 1], 'mattress': ['cleaning', 1, 1], 'recliner': ['cleaning', 2, 1],
    'weekly-bathroom': ['cleaning', 0, 2], 'intense-bathroom': ['cleaning', 1, 2], 'movein-bathroom': ['cleaning', 2, 2],
    'unfurnished-apartment': ['home', 0, 0], 'furnished-apartment': ['home', 1, 0], 'unfurnished-bungalow': ['home', 2, 0],
    'furnished-bungalow': ['home', 0, 1], 'combo': ['home', 1, 1], 'combo-addons': ['home', 2, 1],
    'pest': ['home', 0, 2], 'gel-pest': ['pest', 0, 0], 'chemical-pest': ['pest', 1, 0], 'herbal-pest': ['pest', 2, 0],
    'bed-bug-pest': ['pest', 0, 1], 'mosquito-pest': ['pest', 1, 1], 'termite-pest': ['pest', 2, 1],
    'interiors': ['home', 1, 2], 'painting': ['home', 2, 2],
    'carpentry': ['facilities', 0, 0], 'repairs': ['facilities', 1, 0], 'plumbing': ['facilities', 2, 0],
    'electrical': ['facilities', 0, 1], 'facility': ['facilities', 1, 1], 'housekeeping': ['facilities', 2, 1],
    'security': ['facilities', 0, 2], 'property': ['facilities', 1, 2], 'cctv': ['facilities', 2, 2],
    'network': ['technology', 0, 0], 'it-support': ['technology', 1, 0], 'cabling': ['technology', 2, 0],
    'office': ['technology', 0, 1], 'smart-security': ['technology', 1, 1]
  };

  const whatsappNumber = '918299675262';
  let catalog = null, cart = [], selectedGroup = 'All services', lastFocus = null;
  const search = $('#service-search'), list = $('#service-list');
  const cartOverlay = $('#cart-overlay'), checkoutOverlay = $('#checkout-overlay');

  const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  const byId = id => catalog?.services.find(service => service.id === id);
  const resolved = entry => {
    const service = byId(entry.serviceId);
    const variant = service?.variants.find(option => option.id === entry.variantId);
    return service && ((service.variants.length && variant) || (!service.variants.length && entry.variantId === null))
      ? { ...entry, service, variant }
      : null;
  };
  const itemPrice = item => item.variant?.pricePaise ?? item.service.samplePricePaise;
  const totals = () => {
    const items = cart.map(resolved).filter(Boolean);
    const subtotal = items.reduce((sum, item) => sum + itemPrice(item) * item.quantity, 0);
    const visit = items.some(item => item.service.priceType === 'RATE_CARD') ? catalog.visitFeePaise : 0;
    return { subtotal, visit, total: subtotal + visit, hasSamples: items.some(item => item.service.priceType === 'SAMPLE') };
  };

  function saveCart() {
    try { localStorage.setItem(storageKey, JSON.stringify(cart)); } catch { }
    renderCart();
    syncCardControls();
  }

  function showToast(message, canViewCart = false) {
    const toast = $('#toast');
    $('#toast-message').textContent = message;
    toast.querySelector('.toast-check').textContent = canViewCart ? '✓' : '!';
    $('#toast-view').hidden = !canViewCart;
    toast.classList.add('visible');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('visible'), canViewCart ? 5000 : 3000);
  }

  function drawCategories() {
    const available = [...new Set(catalog.services.map(service => service.group))];
    const first = ['Bathroom cleaning', 'Sofa & upholstery'];
    const groups = ['All services', ...first.filter(group => available.includes(group)), ...available.filter(group => !first.includes(group))];
    $('#category-tabs').innerHTML = groups.map(group =>
      `<button type="button" data-group="${escapeHtml(group)}" class="${selectedGroup === group ? 'selected' : ''}" aria-pressed="${selectedGroup === group}">${escapeHtml(group)} <span>↗</span></button>`
    ).join('');
  }

  function drawServices() {
    const query = search.value.trim().toLocaleLowerCase();
    const services = catalog.services.filter(service =>
      (selectedGroup === 'All services' || service.group === selectedGroup) &&
      `${service.name} ${service.description} ${service.group} ${service.variants.map(v => v.label).join(' ')}`.toLocaleLowerCase().includes(query)
    );

    $('#results-title').textContent = selectedGroup;
    $('#results-count').textContent = `${services.length} ${services.length === 1 ? 'service' : 'services'} to explore`;
    $('#empty-results').hidden = services.length !== 0;

    list.innerHTML = services.map(service => {
      const first = service.variants[0];
      const select = first
        ? `<label class="variant-label">CHOOSE AN OPTION<select class="variant-select" aria-label="Choose an option for ${escapeHtml(service.name)}">${service.variants.map(variant => `<option value="${escapeHtml(variant.id)}">${escapeHtml(variant.label)} · ${currency(variant.pricePaise)}</option>`).join('')}</select></label>`
        : `<div class="quote-note">Sample price for planning; final quote may vary.</div>`;

      const image = serviceImages[service.id];
      const photo = image
        ? `<div class="service-photo ${image[0] === 'pest' ? 'pest-photo' : ''}"><img src="/images/services-${image[0]}.${image[0] === 'pest' ? 'png' : 'webp'}" width="1536" height="1024" loading="lazy" decoding="async" alt="" style="--image-x:${image[1] * -100}%;--image-y:${image[2] * -100}%"><span>${escapeHtml(service.group)}</span></div>`
        : `<div class="service-photo service-photo-fallback"><span>${escapeHtml(service.group)}</span></div>`;

      return `<article class="catalog-card" data-service-id="${escapeHtml(service.id)}">${photo}<h4>${escapeHtml(service.name)}</h4><p class="card-description">${escapeHtml(service.description)}</p>${select}<details class="service-details"><summary>Good to know</summary><p>${escapeHtml(service.note)}</p></details><div class="catalog-card-bottom"><div class="card-price"><small>${service.priceType === 'SAMPLE' ? 'SAMPLE PRICE' : 'RATE-CARD PRICE'}</small><strong>${currency(first ? first.pricePaise : service.samplePricePaise)}</strong>${service.id === 'weekly-bathroom' ? '<span>per visit</span>' : !first ? '<span>final quote may vary</span>' : ''}</div><div class="card-cart-control"></div></div></article>`;
    }).join('');

    drawCategories();
    syncCardControls();
  }

  function syncCardControls() {
    document.querySelectorAll('.catalog-card').forEach(card => {
      const service = byId(card.dataset.serviceId);
      if (!service) return;

      const variantId = card.querySelector('.variant-select')?.value || null;
      const quantity = cart.find(entry => entry.serviceId === service.id && entry.variantId === variantId)?.quantity || 0;
      const container = card.querySelector('.card-cart-control');
      const existingStepper = container.querySelector('.card-stepper');

      if (quantity && existingStepper) {
        existingStepper.querySelector('output').textContent = quantity;
        existingStepper.querySelector('[data-card-delta="1"]').disabled = quantity >= 10;
      } else if (quantity) {
        container.innerHTML = `<div class="card-stepper" aria-label="Quantity of ${escapeHtml(service.name)}"><button type="button" data-card-delta="-1" aria-label="Remove one ${escapeHtml(service.name)}">−</button><output aria-live="polite">${quantity}</output><button type="button" data-card-delta="1" aria-label="Add one ${escapeHtml(service.name)}" ${quantity >= 10 ? 'disabled' : ''}>+</button></div>`;
      } else if (!container.querySelector('.add-service')) {
        container.innerHTML = `<button type="button" class="add-service" aria-label="Add ${escapeHtml(service.name)} to cart">Add <span>+</span></button>`;
      }
    });
  }

  function renderCart() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll('.cart-count').forEach(element => element.textContent = count);
    $('#mobile-cart').hidden = count === 0;
    document.body.classList.toggle('has-cart', count > 0);

    if (!catalog) return;

    const t = totals();
    $('#mobile-cart-total').textContent = `${currency(t.total)} ↗`;

    if (!cart.length) {
      $('#cart-content').innerHTML = '<div class="cart-empty"><div>▢</div><h3>Your cart is feeling a little empty.</h3><p>Choose a service to get started. You can add as many as you need.</p><button type="button" data-close="cart">Explore services ↗</button></div>';
      $('#cart-footer').innerHTML = '';
      return;
    }

    $('#cart-content').innerHTML = cart.map((entry, index) => {
      const item = resolved(entry);
      if (!item) return '';
      return `<div class="cart-item"><div class="cart-item-icon">${escapeHtml(item.service.icon)}</div><div class="cart-item-body"><strong>${escapeHtml(item.service.name)}</strong><small>${escapeHtml(item.variant?.label || 'Sample estimate · final quote may vary')}</small><div class="quantity"><button type="button" data-change="${index}" data-delta="-1" aria-label="Decrease ${escapeHtml(item.service.name)} quantity">−</button><span>${item.quantity}</span><button type="button" data-change="${index}" data-delta="1" aria-label="Increase ${escapeHtml(item.service.name)} quantity" ${item.quantity >= 10 ? 'disabled' : ''}>+</button><button class="remove-item" type="button" data-remove="${index}">Remove</button></div></div><b>${currency(itemPrice(item) * item.quantity)}</b></div>`;
    }).join('');

    $('#cart-footer').innerHTML = `${summary(t)}<p class="cart-disclaimer">${t.hasSamples ? 'Sample prices are illustrative and may change after RDV reviews the work. ' : ''}Final price and availability will be confirmed by our team.</p><button type="button" class="button checkout-button" id="start-checkout">Continue to details <span>↗</span></button><button type="button" class="keep-shopping" data-close="cart">Add more services</button>`;
  }

  function summary(t) {
    return `<div class="totals"><div><span>Services${t.hasSamples ? ' (includes sample prices)' : ''}</span><b>${currency(t.subtotal)}</b></div><div><span>Expert visit${t.visit ? '' : ' (if applicable)'}</span><b>${t.visit ? currency(t.visit) : 'To be confirmed'}</b></div><div class="total-line"><span>Estimated total</span><b>${currency(t.total)}</b></div></div>`;
  }

  function add(serviceId, variantId) {
    const service = byId(serviceId);
    if (!service) return;
    if (service.requiresService && !cart.some(item => item.serviceId === service.requiresService)) return showToast('Add a bedroom + living room combo first.');

    const existing = cart.find(item => item.serviceId === serviceId && item.variantId === variantId);
    if (existing && existing.quantity >= 10) return showToast('The maximum quantity is 10 per option.');

    if (existing) existing.quantity++;
    else cart.push({ serviceId, variantId, quantity: 1 });

    saveCart();
    showToast(`${service.name} added to your cart.`, true);

    const trigger = $('#open-cart');
    trigger.classList.remove('cart-bump');
    void trigger.offsetWidth;
    trigger.classList.add('cart-bump');
  }

  function change(index, delta, remove = false) {
    const item = cart[index];
    if (!item) return;

    if (remove || item.quantity + delta <= 0) cart.splice(index, 1);
    else item.quantity = Math.min(10, item.quantity + delta);

    if (!cart.some(entry => entry.serviceId === 'combo') && cart.some(entry => entry.serviceId === 'combo-addons')) {
      cart = cart.filter(entry => entry.serviceId !== 'combo-addons');
      showToast('Combo add-ons were removed with the combo.');
    }

    saveCart();
  }

  function openOverlay(overlay) {
    lastFocus = document.activeElement;
    overlay.hidden = false;
    document.body.classList.add('no-scroll');
    overlay.querySelector('button, input, select, textarea')?.focus();
  }

  function closeOverlay(overlay, restore = true) {
    overlay.hidden = true;
    if (cartOverlay.hidden && checkoutOverlay.hidden) document.body.classList.remove('no-scroll');
    if (restore && lastFocus?.isConnected) lastFocus.focus();
  }

  function showCheckout() {
    if (!cart.length) return;

    refreshTimeOptions();
    const items = cart.map(resolved).filter(Boolean);

    $('#checkout-items').innerHTML = items.map(item =>
      `<div class="checkout-item"><span>${escapeHtml(item.service.name)}<small>${escapeHtml(item.variant?.label || 'Sample estimate · final quote may vary')} · Qty ${item.quantity}</small></span><b>${currency(itemPrice(item) * item.quantity)}</b></div>`
    ).join('');

    $('#checkout-totals').innerHTML = summary(totals());
    $('#checkout-body').hidden = false;
    $('#checkout-status').textContent = '';

    const returnFocus = lastFocus;
    closeOverlay(cartOverlay, false);
    openOverlay(checkoutOverlay);
    lastFocus = returnFocus;
  }

  document.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const group = target.closest('[data-group]');
    if (group) {
      selectedGroup = group.dataset.group;
      drawServices();
    }

    if (target.closest('#clear-search')) {
      search.value = '';
      selectedGroup = 'All services';
      drawServices();
    }

    const addButton = target.closest('.add-service');
    if (addButton) {
      const card = addButton.closest('[data-service-id]');
      add(card.dataset.serviceId, card.querySelector('.variant-select')?.value || null);
    }

    const cardChange = target.closest('[data-card-delta]');
    if (cardChange) {
      const card = cardChange.closest('[data-service-id]');
      const variantId = card.querySelector('.variant-select')?.value || null;
      const index = cart.findIndex(item => item.serviceId === card.dataset.serviceId && item.variantId === variantId);

      if (index >= 0) {
        const delta = Number(cardChange.dataset.cardDelta);
        const removingLast = delta < 0 && cart[index].quantity === 1;
        change(index, delta);
        if (removingLast) card.querySelector('.add-service')?.focus();
      }
    }

    if (target.closest('#open-cart') || target.closest('#mobile-cart') || target.closest('#toast-view')) {
      $('#toast').classList.remove('visible');
      openOverlay(cartOverlay);
    }

    const changeButton = target.closest('[data-change]');
    if (changeButton) change(Number(changeButton.dataset.change), Number(changeButton.dataset.delta));

    const removeButton = target.closest('[data-remove]');
    if (removeButton) change(Number(removeButton.dataset.remove), 0, true);

    if (target.closest('#start-checkout')) showCheckout();

    const close = target.closest('[data-close]');
    if (close) closeOverlay(close.dataset.close === 'cart' ? cartOverlay : checkoutOverlay);

    if (target === cartOverlay) closeOverlay(cartOverlay);
    if (target === checkoutOverlay) closeOverlay(checkoutOverlay);
  });

  document.addEventListener('change', event => {
    const target = event.target;

    if (target.matches('.variant-select')) {
      const service = byId(target.closest('[data-service-id]').dataset.serviceId);
      const variant = service.variants.find(option => option.id === target.value);
      target.closest('.catalog-card').querySelector('.card-price strong').textContent = currency(variant.pricePaise);
      syncCardControls();
    }
  });

  document.addEventListener('keydown', event => {
    const overlay = !checkoutOverlay.hidden ? checkoutOverlay : !cartOverlay.hidden ? cartOverlay : null;
    if (!overlay) return;

    if (event.key === 'Escape') {
      closeOverlay(overlay);
      return;
    }

    if (event.key === 'Tab') {
      const focusable = [...overlay.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]')]
        .filter(element => element.getClientRects().length);

      if (!focusable.length) return;

      const first = focusable[0], last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  search.addEventListener('input', drawServices);

  const preferredDate = $('#preferred-date');

  function refreshTimeOptions() {
    const now = new Date();
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(now);

    const currentTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).format(now);

    preferredDate.min = today;

    const slotSelect = $('#checkout-form [name=slot]');
    [...slotSelect.options].filter(option => option.value).forEach(option => {
      option.disabled = preferredDate.value === today && option.value.slice(0, 5) <= currentTime;
    });

    if (slotSelect.selectedOptions[0]?.disabled) slotSelect.value = '';
  }

  preferredDate.addEventListener('change', refreshTimeOptions);
  refreshTimeOptions();

  $('#checkout-form').addEventListener('submit', event => {
    event.preventDefault();

    const form = event.currentTarget;
    if (!form.reportValidity() || !cart.length) return;

    refreshTimeOptions();

    const values = Object.fromEntries(new FormData(form));
    const items = cart.map(resolved).filter(Boolean);
    const estimate = totals();

    const lines = [
      'Hello RDV, I would like to request these services:',
      '',
      ...items.map((item, index) =>
        `${index + 1}. ${item.service.name}${item.variant ? ` — ${item.variant.label}` : ''} × ${item.quantity}: ${currency(itemPrice(item) * item.quantity)}${item.service.priceType === 'SAMPLE' ? ' (sample price)' : ''}`
      ),
      '',
      `Services: ${currency(estimate.subtotal)}`,
      `Expert visit: ${estimate.visit ? currency(estimate.visit) : 'To be confirmed'}`,
      `Estimated total: ${currency(estimate.total)}`,
      'Final price and availability are subject to RDV confirmation.',
      '',
      `Name: ${values.name.trim()}`,
      `Phone: ${values.phone.trim()}`,
      `Address: ${values.address.trim()}, ${values.city.trim()} - ${values.pincode.trim()}`,
      `Preferred date and time: ${values.date}, ${values.slot}`,
      ...(values.notes?.trim() ? [`Notes: ${values.notes.trim()}`] : []),
      'No payment has been made.'
    ];

    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
    const status = $('#checkout-status');

    status.textContent = 'WhatsApp will open with your request. Please tap Send there. Your order is not received until you send it. ';

    const retry = document.createElement('a');
    retry.href = url;
    retry.target = '_blank';
    retry.rel = 'noopener noreferrer';
    retry.textContent = 'Open WhatsApp again';
    status.append(retry);

    window.open(url, '_blank', 'noopener,noreferrer');
  });

  fetch('/catalog.json')
    .then(response => {
      if (!response.ok) throw new Error();
      return response.json();
    })
    .then(data => {
      catalog = data;

      const requestedGroup = new URLSearchParams(location.search).get('category');
      if (requestedGroup && catalog.services.some(service => service.group === requestedGroup)) {
        selectedGroup = requestedGroup;
      }

      try {
        const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
        if (Array.isArray(stored)) {
          cart = stored.filter(item =>
            item &&
            Number.isInteger(item.quantity) &&
            item.quantity >= 1 &&
            item.quantity <= 10 &&
            resolved(item)
          );
        }
      } catch {
        cart = [];
      }

      if (!cart.some(item => item.serviceId === 'combo')) {
        cart = cart.filter(item => item.serviceId !== 'combo-addons');
      }

      drawServices();
      saveCart();
    })
    .catch(() => {
      $('#results-count').textContent = 'Services unavailable';
      $('#catalog-error').hidden = false;
    });
})();
