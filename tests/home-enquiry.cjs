const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

const dom = new JSDOM(fs.readFileSync('public/index.html', 'utf8'), {
  url: 'http://[::1]:3019/',
  runScripts: 'outside-only'
});

let openedUrl;

dom.window.open = url => {
  openedUrl = url;
  return {};
};

dom.window.eval(fs.readFileSync('public/app.js', 'utf8'));

const form = dom.window.document.querySelector('#enquiry-form');

for (const [name, value] of Object.entries({
  name: 'Example Customer',
  phone: '9999999999',
  service: 'Pest control',
  city: 'Bengaluru',
  message: 'Please call me'
})) {
  form.elements[name].value = value;
}

form.dispatchEvent(
  new dom.window.Event('submit', {
    bubbles: true,
    cancelable: true
  })
);

assert.ok(
  openedUrl.startsWith('https://wa.me/918299675262?text=')
);

const message = new URL(openedUrl).searchParams.get('text');

assert.match(message, /Example Customer/);
assert.match(message, /Pest control/);
assert.match(message, /Please call me/);

assert.match(
  dom.window.document.querySelector('#form-status').textContent,
  /tap Send/
);

dom.window.close();

console.log('Homepage WhatsApp enquiry check passed.');