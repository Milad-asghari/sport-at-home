(function () {
  try {
    var raw = localStorage.getItem('homefield_state_v1');
    if (!raw) return;
    var parsed = JSON.parse(raw);
    if (parsed && parsed.profile && parsed.profile.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {
    document.documentElement.classList.remove('dark');
  }
})();
