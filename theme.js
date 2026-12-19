/* Runs before the page draws: the colour theme the visitor picked last time (no flash of the wrong one).
   A file, not an inline script, so the published site can forbid inline scripts (sitepublish.py). */
try {
  var t = localStorage.getItem('theme');
  if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t;
} catch (e) { /* storage blocked: the system theme is used */ }
/* No other website may show this one inside its own page (to pass it off as its own, or to lay buttons over it).
   GitHub Pages can't send the header that forbids it, so the page looks for itself: nothing is shown in a frame. */
if (window.top !== window.self) {
  document.documentElement.style.display = 'none';
  try { window.top.location = window.self.location.href; } catch (e) { /* the frame forbids it: the page stays empty */ }
}
