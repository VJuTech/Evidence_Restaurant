// Provide local confirmation for the contact form without sending private data elsewhere.
document.getElementById('contact-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  alert('Thank you. Your message has been prepared for the Evidence team.');
  form.reset();
});
