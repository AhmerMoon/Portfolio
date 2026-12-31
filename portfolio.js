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
function stars() {
  canvas.width = canvas.parentElement.clientWidth;
  canvas.height = canvas.parentElement.clientHeight;
  for (let i = 0; i < canvas.width / 3; i++) {
    ctx.fillStyle = 'rgba(207,190,255,' + Math.random() * .7 + ')';
    ctx.beginPath();
    ctx.arc(Math.random()*canvas.width, Math.random()*canvas.height, Math.random()*1.4, 0, Math.PI*2);
    ctx.fill();
  }
}
new ResizeObserver(stars).observe(canvas.parentElement);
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
