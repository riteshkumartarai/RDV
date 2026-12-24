const menu = document.querySelector('.menu-toggle');
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') === 'true';
  menu.setAttribute('aria-expanded', String(!open));
  document.querySelector('#nav-links').classList.toggle('open', !open);
});
document.querySelectorAll('#nav-links a').forEach(link => link.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', 'false');
  document.querySelector('#nav-links').classList.remove('open');
}));
document.querySelectorAll('[data-service]').forEach(link => link.addEventListener('click', () => {
  document.querySelector('[name=service]').value = link.dataset.service;
}));

const form = document.querySelector('#enquiry-form');
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const values = Object.fromEntries(new FormData(form));
  const message = [
    'Hello RDV, I would like to enquire about your services.',
    `Name: ${values.name.trim()}`,
    `Phone: ${values.phone.trim()}`,
    `Service: ${values.service.trim()}`,
    `City: ${values.city.trim()}`,
    ...(values.message?.trim() ? [`Details: ${values.message.trim()}`] : [])
  ].join('\n');
  const url = `https://wa.me/918299675262?text=${encodeURIComponent(message)}`;
  const status = document.querySelector('#form-status');
  status.textContent = 'WhatsApp will open with your enquiry. Please tap Send there. ';
  const retry = document.createElement('a');
  retry.href = url;
  retry.target = '_blank';
  retry.rel = 'noopener noreferrer';
  retry.textContent = 'Open WhatsApp again';
  status.append(retry);
  window.open(url, '_blank', 'noopener,noreferrer');
});
