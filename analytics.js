// Yandex Metrika: public counter configuration; no form values are sent.
(function (m, e, t, r, i, k, a) {
  m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
  m[i].l = 1 * new Date();
  for (var j = 0; j < e.scripts.length; j++) {
    if (e.scripts[j].src === r) return;
  }
  k = e.createElement(t); a = e.getElementsByTagName(t)[0];
  k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
})(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js?id=114788968', 'ym');

window.ym(114788968, 'init', {
  ssr: true, clickmap: true, ecommerce: 'dataLayer',
  referrer: document.referrer, url: location.href,
  accurateTrackBounce: true, trackLinks: true, webvisor: false
});

// A blocked/unavailable counter must never prevent the success page.
window.oporaTrackLeadSuccess = function () {
  return new Promise(function (resolve) {
    var finished = false;
    var timer;
    function done() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve();
    }
    timer = setTimeout(done, 1500);
    try {
      if (typeof window.ym !== 'function') return done();
      window.ym(114788968, 'reachGoal', 'lead_submit_success', {}, done);
    } catch (_) { done(); }
  });
};
