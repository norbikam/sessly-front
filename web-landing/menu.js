(function () {
  document.querySelectorAll('[data-menu]').forEach((button) => {
    const menu = document.getElementById(button.getAttribute('aria-controls') || '');
    if (!menu) return;
    button.addEventListener('click', () => {
      const willOpen = menu.hasAttribute('hidden');
      if (willOpen) menu.removeAttribute('hidden');
      else menu.setAttribute('hidden', '');
      button.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      button.setAttribute('aria-label', willOpen ? 'Zamknij menu' : 'Otwórz menu');
    });
  });
})();
