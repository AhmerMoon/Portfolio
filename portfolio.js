const menu = document.querySelector('#menu');
const links = document.querySelector('#links');
function toggleMenu(open) {
  links.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = () => toggleMenu(!links.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});

const sections = document.querySelectorAll('section');
function highlight() {
  const current = Array.from(sections).reverse().find(section => section.getBoundingClientRect().top <= 160);
  for (const a of links.children) {
    a.classList.toggle('active', a.hash === '#' + current?.id);
  }
}
window.addEventListener('scroll', highlight, {passive:true});
highlight();

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const hero = canvas.parentElement;
const motionButton = document.querySelector('#motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pointer = {x: -1000, y: -1000};
let paused = false;
let visible = false;
let frame;
let nodes = [];
let elapsed = 0;
let lastTime = 0;

function drawNetwork() {
  const {width, height} = hero.getBoundingClientRect();
  ctx.clearRect(0, 0, width, height);
  for (const point of nodes) {
    point.x = point.u * width + 16 * Math.cos(elapsed * 0.28 + point.phase);
    point.y = point.v * height + 18 * Math.sin(elapsed * 0.32 + point.phase);
    point.light = Math.max(0, 1 - Math.hypot(pointer.x - point.x, pointer.y - point.y) / 180);
  }
  const reach = Math.min(145, width * 0.26);
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance > reach) continue;
      const glow = Math.max(a.light, b.light);
      ctx.strokeStyle = glow > 0 ? '#76ebff' : '#ae92ff';
      ctx.globalAlpha = (1 - distance / reach) * (0.26 + glow * 0.68);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.fillStyle = a.light ? '#81eeff' : '#c7adff';
    ctx.globalAlpha = 0.62 + 0.22 * Math.sin(a.phase + elapsed);
    ctx.beginPath();
    ctx.arc(a.x, a.y, 1.5 + a.light * 2, 0, 2 * Math.PI);
    ctx.fill();
  }
}

function animate(time) {
  if (time - lastTime >= 32) {
    elapsed += Math.min(64, time - lastTime) / 1000;
    lastTime = time;
    drawNetwork();
  }
  frame = requestAnimationFrame(animate);
}

function syncMotion() {
  cancelAnimationFrame(frame);
  const still = paused || reducedMotion.matches;
  document.body.classList.toggle('paused', still);
  motionButton.hidden = reducedMotion.matches;
  motionButton.title = paused ? 'Resume animation' : 'Pause animation';
  motionButton.setAttribute('aria-label', motionButton.title);
  motionButton.textContent = paused ? '▶' : 'Ⅱ';
  if (visible && !still) frame = requestAnimationFrame(animate);
}

motionButton.onclick = () => {
  paused = !paused;
  syncMotion();
};
hero.addEventListener('pointermove', event => {
  const bounds = canvas.getBoundingClientRect();
  pointer.x = event.clientX - bounds.left;
  pointer.y = event.clientY - bounds.top;
});
hero.addEventListener('pointerleave', () => {
  pointer.x = pointer.y = -1000;
});
reducedMotion.addEventListener('change', syncMotion);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncMotion();
}).observe(hero);
new ResizeObserver(([entry]) => {
  const {width, height} = entry.target.getBoundingClientRect();
  const scale = Math.min(2, devicePixelRatio);
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const count = Math.min(130, Math.ceil(width * height / 5900));
  nodes = Array.from({length: count}, () => ({
    u: Math.random(), v: Math.random(), phase: Math.random() * Math.PI * 2
  }));
  drawNetwork();
}).observe(hero);

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.animate([{opacity:0,transform:'translateY(26px)'},{opacity:1,transform:'translateY(0)'}],{duration:650,easing:'ease-out'});
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('article,.feature,.intro,.art').forEach(item => observer.observe(item));
}

const address = document.querySelector('#contact a[href^="mailto:"]').textContent.trim();
document.querySelector('#copy').onclick = async () => {
  const feedback = document.querySelector('#copied');
  try {
    await navigator.clipboard.writeText(address);
    feedback.textContent = 'Email copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector('#contact a[href^="mailto:"]'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = 'Address selected. Use Copy on your device.';
  }
};

const form = document.querySelector('form');
form.onsubmit = async event => {
  event.preventDefault();
  const button = form.querySelector('button');
  const status = form.querySelector('output');
  button.disabled = true;
  status.textContent = 'Sending…';
  try {
    emailjs.init('oD1GfMfx9Sw4eKoHQ');
    await emailjs.send('service_ocl1s6w','template_552j313',{
      ...Object.fromEntries(new FormData(form)),
      to_email: address
    });
    form.reset();
    status.textContent = 'Message sent. Thank you!';
  } catch {
    const draft = new URL('https://mail.google.com/mail/');
    draft.search = new URLSearchParams({
      view: 'cm', fs: '1', to: address,
      su: 'Portfolio enquiry from ' + form.elements.from_name.value,
      body: form.elements.message.value + '\n\nReply to ' + form.elements.from_email.value
    });
    const retry = document.createElement('a');
    retry.href = draft.href;
    retry.target = '_blank';
    retry.rel = 'noopener';
    retry.textContent = 'Open draft in Gmail';
    status.replaceChildren('Could not send. ', retry);
  } finally {
    button.disabled = false;
  }
};

// Each slice has four edges and two caps so the cube stays solid mid-turn.
const cube = document.querySelector('.cube');
const sides = ['#22ce80', '#f3414b', '#286bff', '#ff8225'];
for (let row = 0; row < 3; row++) {
  const slice = document.createElement('div');
  slice.className = 'slice';
  for (const [index, color] of sides.entries()) {
    const edge = document.createElement('div');
    edge.style.transform = 'rotateY(' + index * 90 + 'deg) translateZ(72px)';
    for (let col = 0; col < 3; col++) {
      const sticker = document.createElement('i');
      sticker.style.backgroundColor = color;
      edge.append(sticker);
    }
    slice.append(edge);
  }
  for (const angle of [90, -90]) {
    const cap = document.createElement('div');
    cap.className = 'cap';
    cap.style.transform = 'rotateX(' + angle + 'deg) translateZ(24px)';
    if (row === 0 && angle === 90 || row === 2 && angle === -90) {
      for (let i = 0; i < 9; i++) cap.append(document.createElement('i'));
    }
    slice.append(cap);
  }
  cube.append(slice);
}

const preview = document.querySelector('#preview');
const previewImage = preview.querySelector('img');
for (const link of document.querySelectorAll('.portal-gallery a')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    previewImage.src = link.href;
    previewImage.alt = link.querySelector('img').alt;
    preview.showModal();
  });
}
preview.addEventListener('click', event => {
  if (event.target !== previewImage) preview.close();
});
