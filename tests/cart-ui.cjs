const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync('public/services.html', 'utf8');
const script = fs.readFileSync('public/services.js', 'utf8');
const catalog = JSON.parse(fs.readFileSync('public/catalog.json', 'utf8'));

const dom = new JSDOM(html, {
  url: 'http://[::1]:3019/services',
  runScripts: 'outside-only'
});

const { window } = dom;

let openedUrl;

window.open = url => {
  openedUrl = url;
  return {};
};

window.fetch = async url => {
  assert.equal(url, '/catalog.json');
  return {
    ok: true,
    json: async () => catalog
  };
};

window.eval(script);

const tick = () => new Promise(resolve => setTimeout(resolve, 0));

async function main() {
  await tick();
  await tick();

  const doc = window.document;
  const find = selector => doc.querySelector(selector);

  assert.deepEqual(
    [...doc.querySelectorAll('#category-tabs [data-group]')]
      .slice(0, 3)
      .map(button => button.dataset.group),
    ['All services', 'Bathroom cleaning', 'Sofa & upholstery']
  );

  assert.equal(
    doc.querySelectorAll('.catalog-card').length,
    catalog.services.length
  );

  assert.ok(
    catalog.services.every(service =>
      service.variants.length ||
      (service.priceType === 'SAMPLE' && service.samplePricePaise > 0)
    ),
    'Every service has a rate-card price or labelled sample price'
  );

  assert.equal(
    doc.querySelectorAll('.catalog-card .service-photo img').length,
    catalog.services.length,
    'Every service has a mapped image'
  );

  for (const id of [
    'gel-pest',
    'chemical-pest',
    'herbal-pest',
    'bed-bug-pest',
    'mosquito-pest',
    'termite-pest'
  ]) {
    const card = find(`[data-service-id="${id}"]`);

    assert.match(card.textContent, /SAMPLE PRICE/);
    assert.ok(card.querySelector('.variant-select'));
    assert.ok(
      card.querySelector('img').getAttribute('src').includes('services-pest.png')
    );
  }

  for (const image of doc.querySelectorAll('.catalog-card .service-photo img')) {
    assert.ok(
      fs.existsSync(`public${image.getAttribute('src')}`),
      `Missing image ${image.getAttribute('src')}`
    );

    assert.equal(image.getAttribute('loading'), 'lazy');
  }

  const addon = find('[data-service-id="combo-addons"] .add-service');
  addon.click();

  assert.match(find('#toast').textContent, /combo first/);

  const search = find('#service-search');
  search.value = 'fabric sofa';
  search.dispatchEvent(new window.Event('input', { bubbles: true }));

  assert.equal(doc.querySelectorAll('.catalog-card').length, 1);

  find('[data-service-id="fabric-sofa"] .add-service').click();

  assert.equal(find('.cart-count').textContent, '1');
  assert.equal(find('#mobile-cart').hidden, false);
  assert.match(find('#mobile-cart-total').textContent, /498/);

  assert.equal(
    find('[data-service-id="fabric-sofa"] .card-stepper output').textContent,
    '1'
  );

  assert.equal(find('#toast-view').hidden, false);

  find('[data-service-id="fabric-sofa"] [data-card-delta="1"]').click();

  assert.equal(
    find('[data-service-id="fabric-sofa"] .card-stepper output').textContent,
    '2'
  );

  find('[data-service-id="fabric-sofa"] [data-card-delta="-1"]').click();

  const fabricSelect = find(
    '[data-service-id="fabric-sofa"] .variant-select'
  );

  fabricSelect.value = 'fabric-2';
  fabricSelect.dispatchEvent(
    new window.Event('change', { bubbles: true })
  );

  find('[data-service-id="fabric-sofa"] .add-service').click();

  assert.equal(find('.cart-count').textContent, '2');

  find('[data-service-id="fabric-sofa"] [data-card-delta="-1"]').click();

  assert.ok(find('[data-service-id="fabric-sofa"] .add-service'));

  fabricSelect.value = 'fabric-1';
  fabricSelect.dispatchEvent(
    new window.Event('change', { bubbles: true })
  );

  assert.equal(
    find('[data-service-id="fabric-sofa"] .card-stepper output').textContent,
    '1'
  );

  search.value = 'pest';
  search.dispatchEvent(new window.Event('input', { bubbles: true }));

  assert.match(find('[data-service-id="pest"]').textContent, /SAMPLE PRICE/);
  assert.match(find('[data-service-id="pest"]').textContent, /1,499/);

  find('[data-service-id="pest"] .add-service').click();

  find('#mobile-cart').click();

  assert.equal(find('#cart-overlay').hidden, false);

  assert.match(find('#cart-footer').textContent, /1,997/);
  assert.match(find('#cart-footer').textContent, /sample/i);

  find('#start-checkout').click();

  assert.equal(find('#checkout-overlay').hidden, false);
  assert.equal(find('.submit-request').disabled, false);

  const form = find('#checkout-form');

  for (const [name, value] of Object.entries({
    name: 'Example Customer',
    phone: '9999999999',
    address: '123 Test Street',
    city: 'Bengaluru',
    pincode: '560045',
    date: '2099-01-01',
    slot: '10:00–12:00'
  })) {
    form.elements[name].value = value;
  }

  assert.equal(
    form.querySelectorAll('[name="payment"]').length,
    1
  );

  assert.equal(
    form.querySelector('[value="LATER"]').checked,
    true
  );

  assert.equal(find('#demo-qr'), null);

  form.dispatchEvent(
    new window.Event('submit', {
      bubbles: true,
      cancelable: true
    })
  );

  assert.ok(
    openedUrl.startsWith('https://wa.me/918299675262?text=')
  );

  const message = new URL(openedUrl).searchParams.get('text');

  assert.match(message, /Fabric sofa cleaning/);
  assert.match(message, /Pest control/);
  assert.match(message, /123 Test Street, Bengaluru - 560045/);
  assert.match(message, /2099-01-01/);
  assert.match(message, /sample price/i);
  assert.match(message, /No payment has been made/);

  assert.match(
    find('#checkout-status').textContent,
    /tap Send/
  );

  assert.equal(
    find('.cart-count').textContent,
    '2',
    'Cart stays until the customer sends the message'
  );

  dom.window.close();

  console.log(
    'Cart UI checks passed: service quantities, variant changes, sample prices, cart, payment preference and WhatsApp request.'
  );
}

main().catch(error => {
  dom.window.close();
  console.error(error);
  process.exitCode = 1;
});