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
const cartDialog = document.querySelector('#cart-dialog');
const dialogImage = document.querySelector('#product-dialog-image');
const dialogCategory = document.querySelector('#product-dialog-category');
const dialogTitle = document.querySelector('#product-dialog-title');
const dialogDescription = document.querySelector('#product-dialog-description');
const dialogNote = document.querySelector('#product-dialog-note');
const dialogPrice = document.querySelector('#product-dialog-price');
const sizePicker = document.querySelector('#product-size-picker');
const sizeOptions = document.querySelector('#product-size-options');
const choiceFields = document.querySelector('#product-choice-fields');
const addButton = document.querySelector('#product-add-button');
const cartItems = document.querySelector('#cart-items');
const cartEmpty = document.querySelector('#cart-empty');
const cartSummary = document.querySelector('#cart-summary');
const cartCount = document.querySelector('#cart-count');
const cartTitleCount = document.querySelector('#cart-title-count');
const liveRegion = document.querySelector('#cart-live-region');
const categoryNames = { combo: 'Combos da casa', salgada: 'Pizza artesanal · salgada', doce: 'Pizza artesanal · doce', bebida: 'Bebida' };
const groupNames = {
  'salgada-tradicional': 'Salgadas · Tradicionais',
  'salgada-especial': 'Salgadas · Especiais',
  'salgada-supreme': 'Salgadas · Supreme',
  'doce-tradicional': 'Doces · Tradicionais',
  'doce-especial': 'Doces · Especiais',
  'doce-supreme': 'Doces · Supreme'
};
const flavorGroups = {};

products.forEach((card) => {
  if (!card.dataset.flavors) return;
  const title = normalize(card.dataset.name);
  const tier = title.includes(' supreme') ? 'supreme' : title.includes(' especial') ? 'especial' : 'tradicional';
  const key = `${card.dataset.category}-${tier}`;
  flavorGroups[key] = JSON.parse(card.dataset.flavors);
  card.dataset.flavorGroup = key;
});

const loadCart = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('maivers-cart-v1') || '[]');
    return Array.isArray(saved) ? saved.filter((item) => item && typeof item.id === 'string' && Number.isFinite(item.priceCents) && Number.isInteger(item.quantity) && item.quantity > 0) : [];
  } catch {
    return [];
  }
};
let cart = loadCart();
let currentProduct = null;
let selectedSize = null;
let selectedFlavors = [];
let comboSelections = [];

function saveCart() {
  try { localStorage.setItem('maivers-cart-v1', JSON.stringify(cart)); } catch { /* O carrinho continua funcionando durante esta sessão. */ }
}

function toCents(value) {
  const numeric = String(value || '').replace(/[^\d,]/g, '').replace(',', '.');
  return Math.round(Number.parseFloat(numeric || '0') * 100);
}

function money(cents) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

function createFlavorPicker({ root, category, max, initialGroup, onChange }) {
  const groups = Object.keys(flavorGroups).filter((key) => key.startsWith(`${category}-`));
  const groupSelect = document.createElement('select');
  groupSelect.className = 'flavor-group-select';
  groupSelect.setAttribute('aria-label', 'Linha de sabores');
  groups.forEach((key) => {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = groupNames[key];
    groupSelect.append(option);
  });
  groupSelect.value = groups.includes(initialGroup) ? initialGroup : groups[0];

  const chips = document.createElement('div');
  chips.className = 'flavor-chips';
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', 'Escolha os sabores');
  const status = document.createElement('p');
  status.className = 'flavor-selection-status';
  let selected = [];

  const render = () => {
    chips.replaceChildren();
    (flavorGroups[groupSelect.value] || []).forEach((flavor) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'flavor-chip';
      chip.textContent = flavor;
      chip.setAttribute('aria-pressed', String(selected.includes(flavor)));
      chip.disabled = !selected.includes(flavor) && selected.length >= max;
      chip.addEventListener('click', () => {
        selected = selected.includes(flavor) ? selected.filter((item) => item !== flavor) : [...selected, flavor];
        render();
      });
      chips.append(chip);
    });
    status.textContent = selected.length ? `${selected.length} de até ${max} sabor${max === 1 ? '' : 'es'} escolhido${selected.length === 1 ? '' : 's'}.` : `Toque para escolher até ${max} sabor${max === 1 ? '' : 'es'}.`;
    onChange({ group: groupSelect.value, flavors: selected });
  };

  groupSelect.addEventListener('change', () => { selected = []; render(); });
  root.append(groupSelect, chips, status);
  render();
  return { getValue: () => ({ group: groupSelect.value, flavors: [...selected] }) };
}

function updateAddButton() {
  if (!currentProduct) return;
  const hasRequiredChoices = currentProduct.comboItems.length
    ? comboSelections.every((choice) => choice.flavors.length > 0)
    : !currentProduct.flavorsRequired || selectedFlavors.length > 0;
  addButton.disabled = !hasRequiredChoices;
  addButton.textContent = hasRequiredChoices ? `Adicionar ao carrinho · ${dialogPrice.textContent}` : 'Escolha ao menos 1 sabor';
}

function openProductDetails(card) {
  if (!productDialog || productDialog.open) return;
  const title = card.querySelector('h3')?.textContent.trim() || 'Produto Maiver’s';
  const description = card.querySelector('.product-info>p')?.textContent.trim() || '';
  const image = card.querySelector('.product-photo img');
  const sizes = card.dataset.sizes ? JSON.parse(card.dataset.sizes) : [];
  const comboItems = card.dataset.comboItems ? JSON.parse(card.dataset.comboItems) : [];
  const initialPrice = card.querySelector('.product-price')?.textContent.trim() || '';
  currentProduct = { card, title, description, priceText: initialPrice, sizes, comboItems, flavorsRequired: Boolean(card.dataset.flavors) };
  selectedSize = sizes[0] || null;
  selectedFlavors = [];
  comboSelections = [];

  dialogImage.src = image?.getAttribute('src') || '';
  dialogImage.alt = image?.alt || title;
  dialogCategory.textContent = categoryNames[card.dataset.category] || 'Cardápio Maiver’s';
  dialogTitle.textContent = title;
  dialogDescription.textContent = description;
  dialogNote.textContent = comboItems.length
    ? 'Escolha sabores sem sair desta página. O preço e a disponibilidade finais serão confirmados pelo WhatsApp.'
    : 'O pedido será enviado à Maiver’s pelo WhatsApp para confirmar disponibilidade e entrega.';
  dialogPrice.textContent = selectedSize ? `R$ ${selectedSize.price}` : initialPrice;
  choiceFields.replaceChildren();

  sizePicker.hidden = sizes.length === 0;
  sizeOptions.replaceChildren();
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
    input.addEventListener('change', () => {
      selectedSize = size;
      selectedFlavors = [];
      dialogPrice.textContent = `R$ ${size.price}`;
      renderSingleFlavorPicker();
      updateAddButton();
    });
    sizeOptions.append(label);
  });

  const renderSingleFlavorPicker = () => {
    choiceFields.replaceChildren();
    if (!card.dataset.flavorGroup) return;
    const max = selectedSize?.detail.includes('2 sabores') ? 2 : 1;
    const section = document.createElement('section');
    section.className = 'pizza-flavor-choice';
    const heading = document.createElement('h3');
    heading.textContent = `Escolha ${max === 1 ? '1 sabor' : 'até 2 sabores'}`;
    section.append(heading);
    const pickerRoot = document.createElement('div');
    pickerRoot.className = 'flavor-picker';
    createFlavorPicker({
      root: pickerRoot,
      category: card.dataset.category,
      max,
      initialGroup: card.dataset.flavorGroup,
      onChange: (choice) => { selectedFlavors = choice.flavors; updateAddButton(); }
    });
    section.append(pickerRoot);
    choiceFields.append(section);
  };

  if (comboItems.length) {
    comboItems.forEach((item, index) => {
      const section = document.createElement('fieldset');
      section.className = 'combo-pizza-choice';
      const legend = document.createElement('legend');
      legend.textContent = `${item.name} · ${item.size}`;
      const heading = document.createElement('p');
      heading.textContent = `Escolha até ${item.maxFlavors} sabor${item.maxFlavors === 1 ? '' : 'es'}`;
      const picker = document.createElement('div');
      picker.className = 'flavor-picker';
      const selection = { group: '', flavors: [] };
      comboSelections[index] = selection;
      createFlavorPicker({
        root: picker,
        category: item.category,
        max: item.maxFlavors,
        initialGroup: `${item.category}-tradicional`,
        onChange: (choice) => {
          selection.group = choice.group;
          selection.flavors = choice.flavors;
          updateAddButton();
        }
      });
      section.append(legend, heading, picker);
      choiceFields.append(section);
    });
  } else {
    renderSingleFlavorPicker();
  }

  updateAddButton();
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

function currentCartItem() {
  const { card, title, priceText, sizes, comboItems } = currentProduct;
  const priceCents = toCents(selectedSize?.price || priceText);
  let details = '';
  if (comboItems.length) {
    details = comboItems.map((item, index) => {
      const choice = comboSelections[index];
      return `${item.name} (${item.size}): ${groupNames[choice.group]} — ${choice.flavors.join(' + ')}`;
    }).join('\n');
    if (/guaran[aá]/i.test(currentProduct.description)) details += '\nInclui Guaraná Antarctica 1,5 L';
  } else if (sizes.length) {
    details = `${selectedSize.name}: ${groupNames[card.dataset.flavorGroup]} — ${selectedFlavors.join(' + ')}`;
  }
  const detailText = details || 'Unidade';
  return { id: `${title}|${priceCents}|${detailText}`, title, details: detailText, priceCents, quantity: 1 };
}

addButton?.addEventListener('click', () => {
  if (!currentProduct || addButton.disabled) return;
  const item = currentCartItem();
  const existing = cart.find((entry) => entry.id === item.id);
  if (existing) existing.quantity += 1;
  else cart.push(item);
  saveCart();
  renderCart();
  productDialog.close();
  cartDialog.showModal();
  liveRegion.textContent = `${item.title} adicionado ao carrinho.`;
});

function renderCart() {
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartCount.hidden = totalItems === 0;
  cartCount.textContent = String(totalItems);
  cartTitleCount.textContent = String(totalItems);
  cartEmpty.hidden = totalItems > 0;
  cartItems.hidden = totalItems === 0;
  cartSummary.hidden = totalItems === 0;
  cartItems.replaceChildren();
  const totalCents = cart.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);

  cart.forEach((item, index) => {
    const row = document.createElement('article');
    row.className = 'cart-row';
    const info = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = item.title;
    const details = document.createElement('p');
    details.textContent = item.details;
    info.append(title, details);
    const price = document.createElement('strong');
    price.className = 'cart-row-price';
    price.textContent = money(item.priceCents * item.quantity);
    const actions = document.createElement('div');
    actions.className = 'cart-row-actions';
    const quantity = document.createElement('span');
    quantity.textContent = `Quantidade: ${item.quantity}`;
    const controls = document.createElement('div');
    controls.className = 'cart-row-controls';
    [['−', 'decrease', 'Diminuir quantidade'], ['+', 'increase', 'Aumentar quantidade'], ['Remover', 'remove', 'Remover item']].forEach(([label, action, ariaLabel]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.cartAction = action;
      button.dataset.cartIndex = String(index);
      button.setAttribute('aria-label', ariaLabel);
      button.textContent = label;
      controls.append(button);
    });
    actions.append(quantity, controls);
    row.append(info, price, actions);
    cartItems.append(row);
  });

  document.querySelector('#cart-subtotal').textContent = money(totalCents);
  const message = [
    'Olá! Gostaria de confirmar este pedido da prévia da Maiver’s Pizzaria:',
    ...cart.map((item) => `• ${item.quantity}x ${item.title} — ${money(item.priceCents * item.quantity)}\n  ${item.details.replaceAll('\n', '\n  ')}`),
    `Subtotal dos produtos: ${money(totalCents)}`,
    'Podem confirmar disponibilidade, valor final e entrega?'
  ].join('\n');
  document.querySelector('#cart-checkout').href = `https://wa.me/5522992481997?text=${encodeURIComponent(message)}`;
  saveCart();
}

document.querySelector('[data-open-cart]')?.addEventListener('click', () => cartDialog.showModal());
document.querySelector('[data-close-dialog]')?.addEventListener('click', () => productDialog.close());
document.querySelector('[data-close-cart]')?.addEventListener('click', () => cartDialog.close());
productDialog?.addEventListener('click', (event) => { if (event.target === productDialog) productDialog.close(); });
cartDialog?.addEventListener('click', (event) => { if (event.target === cartDialog) cartDialog.close(); });
cartItems?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-cart-action]');
  if (!button) return;
  const index = Number(button.dataset.cartIndex);
  const item = cart[index];
  if (!item) return;
  if (button.dataset.cartAction === 'increase') item.quantity += 1;
  if (button.dataset.cartAction === 'decrease') item.quantity -= 1;
  if (button.dataset.cartAction === 'remove' || item.quantity <= 0) cart.splice(index, 1);
  renderCart();
});
document.querySelector('[data-browse-menu]')?.addEventListener('click', () => {
  cartDialog.close();
  document.querySelector('#cardapio')?.scrollIntoView({ behavior: 'smooth' });
});

renderCart();

