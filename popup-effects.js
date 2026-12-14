/* ===== POPUP 3 (Golden Egg) — timer, progress, sparkles, user list ===== */
(function () {
  "use strict";
  var started = false;
  function startEggFx() {
    if (started) return;
    started = true;

    var eggs = document.getElementById('ckEggsBox');
    if (eggs) {
      for (var i = 0; i < 12; i++) {
        var st = document.createElement('div');
        st.className = 'ck-egg-star';
        st.style.top = (Math.floor(Math.random() * 80) + 10) + '%';
        st.style.left = (Math.floor(Math.random() * 80) + 10) + '%';
        st.style.animationDelay = (Math.random() * 2).toFixed(2) + 's';
        eggs.appendChild(st);
      }
    }

    var hours = document.getElementById('eggHours');
    var minutes = document.getElementById('eggMinutes');
    var seconds = document.getElementById('eggSeconds');
    var h = 20, m = 51, s = 58;
    setInterval(function () {
      s--;
      if (s < 0) { s = 59; m--; }
      if (m < 0) { m = 59; h--; }
      if (h < 0) { h = 0; m = 0; s = 0; }
      if (hours) hours.innerText = String(h).padStart(2, '0');
      if (minutes) minutes.innerText = String(m).padStart(2, '0');
      if (seconds) seconds.innerText = String(s).padStart(2, '0');
    }, 1000);

    var fill = document.getElementById('ckEggFill');
    var ptext = document.getElementById('ckEggPText');
    if (fill && ptext) {
      setTimeout(function () { fill.style.width = '20%'; }, 100);
      var startTs = null, dur = 2000;
      function step(ts) {
        if (!startTs) startTs = ts;
        var p = Math.min((ts - startTs) / dur, 1);
        ptext.innerText = Math.round(p * 20) + '%';
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    var listEl = document.getElementById('ckEggList');
    if (listEl) {
      var chars = 'abcdefghijklmnopqrstuvwxyz';
      function genUser() {
        var u = chars[Math.floor(Math.random() * 26)] + chars[Math.floor(Math.random() * 26)] + '***' + chars[Math.floor(Math.random() * 26)];
        var r = Math.random();
        var amt = r > 0.9 ? '888,888.00' : (r > 0.5 ? (Math.random() * 50 + 10).toFixed(2) : (Math.random() * 9 + 1).toFixed(2));
        return '<li class="ck-egg-item"><span>' + u + '</span><span class="ck-egg-amt">৳ ' + amt + '</span></li>';
      }
      var html = '';
      for (var i = 0; i < 20; i++) html += genUser();
      listEl.innerHTML = html + html;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startEggFx);
  } else {
    startEggFx();
  }

  /* Eggs image click closes the popup (like the original design) */
  var eggsImg = document.getElementById('ckEggsImg');
  if (eggsImg) {
    eggsImg.addEventListener('click', function () {
      var b = document.getElementById('depositCloseBottom');
      if (b) b.click();
    });
  }
})();
