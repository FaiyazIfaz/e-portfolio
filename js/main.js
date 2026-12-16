const form = document.getElementById('form');
const status = document.getElementById('status');
form.addEventListener('submit', async e => {
  e.preventDefault();
  status.textContent = 'Sending...';
  try {
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
    const data = await res.json();
    if (data.success) { status.textContent = 'Message sent. Thank you.'; form.reset(); }
    else status.textContent = 'Could not send. Email me directly instead.';
  } catch {
    status.textContent = 'Network error. Email me directly instead.';
  }
});
