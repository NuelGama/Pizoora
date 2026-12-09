'use strict';

const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.main-nav');

const closeMenu = () => {
  navigation?.classList.remove('open');
  menuToggle?.setAttribute('aria-expanded', 'false');
  menuToggle?.setAttribute('aria-label', 'Abrir menu');
};

menuToggle?.addEventListener('click', () => {
  const isOpen = navigation.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
});

navigation?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu();
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.site-header')) closeMenu();
});
window.addEventListener('scroll', () => {
  document.querySelector('.site-header')?.classList.toggle('scrolled', window.scrollY > 15);
}, { passive: true });

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.remove('waiting');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  document.querySelectorAll('.reveal').forEach((item) => {
    if (item.getBoundingClientRect().top > window.innerHeight) {
      item.classList.add('waiting');
      observer.observe(item);
    }
  });
}

const filters = [...document.querySelectorAll('[data-filter]')];
const search = document.querySelector('#product-search');
const products = [...document.querySelectorAll('#menu-products .product-card')];
let category = new URLSearchParams(location.search).get('categoria') || 'all';
if (!filters.some((button) => button.dataset.filter === category)) category = 'all';

const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function filterProducts() {
  let visible = 0;
  products.forEach((product) => {
    const matches = (category === 'all' || product.dataset.category === category)
      && normalize(product.dataset.name).includes(normalize(search?.value || ''));
    product.hidden = !matches;
    if (matches) {
      visible += 1;
      product.classList.remove('waiting');
    }
  });

  filters.forEach((button) => {
    const active = button.dataset.filter === category;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const emptyState = document.querySelector('#no-results');
  if (emptyState) emptyState.hidden = visible > 0;
}

filters.forEach((button) => button.addEventListener('click', () => {
  category = button.dataset.filter;
  filterProducts();
}));
search?.addEventListener('input', filterProducts);
if (filters.length) filterProducts();

document.querySelectorAll('img[data-fallback]').forEach((image) => {
  image.addEventListener('error', () => {
    const fallback = new URL(image.dataset.fallback, location.href).href;
    if (image.src !== fallback) image.src = fallback;
  }, { once: true });
});

const productDialog = document.querySelector('#product-dialog');
const dialogImage = document.querySelector('#product-dialog-image');
const dialogCategory = document.querySelector('#product-dialog-category');
const dialogTitle = document.querySelector('#product-dialog-title');
const dialogDescription = document.querySelector('#product-dialog-description');
const dialogNote = document.querySelector('#product-dialog-note');
const dialogPriceLabel = document.querySelector('#product-dialog-price-label');
const dialogPrice = document.querySelector('#product-dialog-price');
const sizePicker = document.querySelector('#product-size-picker');
const sizeOptions = document.querySelector('#product-size-options');
const flavorDetails = document.querySelector('#product-flavors');
const flavorLabel = document.querySelector('#product-flavors-label');
const flavorList = document.querySelector('#product-flavor-list');
const whatsappLink = document.querySelector('#product-whatsapp-link');
const categoryNames = {
  combo: 'Combos da casa',
  salgada: 'Pizza artesanal · salgada',
  doce: 'Pizza artesanal · doce',
  bebida: 'Bebida'
};

function openProductDetails(card) {
  if (!productDialog || productDialog.open) return;

  const title = card.querySelector('h3')?.textContent.trim() || 'Produto Maiver’s';
  const description = card.querySelector('.product-info>p')?.textContent.trim() || '';
  const image = card.querySelector('.product-photo img');
  const priceText = card.querySelector('.product-price')?.textContent.trim() || '';
  const sizes = card.dataset.sizes ? JSON.parse(card.dataset.sizes) : [];
  const flavors = card.dataset.flavors ? JSON.parse(card.dataset.flavors) : [];

  dialogImage.src = image?.getAttribute('src') || '';
  dialogImage.alt = image?.alt || title;
  dialogCategory.textContent = categoryNames[card.dataset.category] || 'Cardápio Maiver’s';
  dialogTitle.textContent = title;
  dialogDescription.textContent = description;
  dialogPriceLabel.textContent = sizes.length ? 'A partir de' : 'Preço';
  dialogNote.textContent = sizes.length
    ? 'O valor inicial pode mudar conforme o sabor, a borda e os adicionais escolhidos.'
    : 'Somente delivery em Saquarema. Consulte a disponibilidade no cardápio online.';
  sizePicker.hidden = sizes.length === 0;
  sizeOptions.replaceChildren();
  flavorDetails.hidden = flavors.length === 0;
  flavorDetails.open = false;
  flavorLabel.textContent = `${flavors.length} sabores disponíveis`;
  flavorList.replaceChildren();
  flavors.forEach((flavor) => {
    const item = document.createElement('li');
    item.textContent = flavor;
    flavorList.append(item);
  });

  const setPriceAndWhatsApp = (selectedSize) => {
    dialogPrice.textContent = selectedSize ? `R$ ${selectedSize.price}` : priceText;
    const order = selectedSize ? `${title}, tamanho ${selectedSize.name}` : title;
    whatsappLink.href = `https://wa.me/5522992481997?text=${encodeURIComponent(`Olá! Gostaria de pedir ${order}.`)}`;
  };

  sizes.forEach((size, index) => {
    const label = document.createElement('label');
    label.className = 'product-size-choice';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'product-size';
    input.value = size.name;
    input.checked = index === 0;
    const detail = document.createElement('span');
    const sizeName = document.createElement('b');
    sizeName.textContent = size.name;
    const sizeDetail = document.createElement('small');
    sizeDetail.textContent = size.detail;
    detail.append(sizeName, sizeDetail);
    const amount = document.createElement('strong');
    amount.textContent = `R$ ${size.price}`;
    label.append(input, detail, amount);
    input.addEventListener('change', () => setPriceAndWhatsApp(size));
    sizeOptions.append(label);
  });

  setPriceAndWhatsApp(sizes[0]);
  productDialog.showModal();
}

products.forEach((card) => {
  card.addEventListener('click', () => openProductDetails(card));
  card.addEventListener('keydown', (event) => {
    if (event.target !== card || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    openProductDetails(card);
  });
});

document.querySelector('[data-close-dialog]')?.addEventListener('click', () => productDialog.close());
productDialog?.addEventListener('click', (event) => {
  if (event.target === productDialog) productDialog.close();
});
