// Token Radar console. Reads window.RADAR (written beside dashboard/ by main.ts)
// and renders the board, a detail view for every protocol, filters and the Live
// view. No network: every byte it shows is in data.js. Deep links: the page
// honours ?view=detail&slug=<slug> and ?view=filtered&category=<name>.
(function () {
  var DATA = window.RADAR;
  var root = document.getElementById('app');
  root.setAttribute('aria-busy', 'false');

  /** Escape text for HTML. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** $2.75B / $514.2M / $48.1M / $5,000. */
  function money(n) {
    if (n == null || !isFinite(n)) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  function pct(n) {
    if (n == null || !isFinite(n)) return '—';
    var v = (Math.round(n * 100) / 100).toFixed(2) + '%';
    return n > 0 ? '+' + v : v;
  }

  function pctClass(n) {
    if (n == null) return '';
    return n > 0 ? 'up' : n < 0 ? 'down' : '';
  }

  function age(n) {
    if (n == null) return '—';
    if (n < 30) return n + 'd';
    if (n < 365) return Math.round(n / 30) + 'mo';
    return (n / 365).toFixed(1) + 'y';
  }

  var params = new URLSearchParams(window.location.search);
  var state = {
    q: params.get('q') || '',
    category: params.get('category') || '',
    chain: params.get('chain') || '',
    watchlist: params.get('watchlist') === '1',
    mintvl: params.get('mintvl') || '',
    sort: params.get('sort') || 'rank',
    dir: params.get('dir') === 'desc' ? 'desc' : 'asc',
    detail: params.get('view') === 'detail' ? params.get('slug') || '' : '',
  };

  var categories = [];
  var chains = [];
  DATA.rows.forEach(function (r) {
    if (r.category && categories.indexOf(r.category) === -1) categories.push(r.category);
    r.chains.forEach(function (c) { if (chains.indexOf(c) === -1) chains.push(c); });
  });
  categories.sort();
  chains.sort();

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var rows = DATA.rows.filter(function (r) {
      if (state.watchlist && !r.on_watchlist) return false;
      if (state.category && r.category !== state.category) return false;
      if (state.chain && r.chains.indexOf(state.chain) === -1) return false;
      if (state.mintvl && r.tvl_usd < Number(state.mintvl)) return false;
      if (q && (r.name + ' ' + r.slug + ' ' + (r.category || '')).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    var key = state.sort;
    var dir = state.dir === 'desc' ? -1 : 1;
    rows.sort(function (a, b) {
      var av = a[key];
      var bv = b[key];
      if (av == null && bv == null) return a.rank - b.rank;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'string') return av.localeCompare(bv) * dir;
      if (av !== bv) return (av - bv) * dir;
      return a.rank - b.rank;
    });
    return rows;
  }

  function sortArrow(key) {
    if (state.sort !== key) return '';
    return state.dir === 'asc' ? ' ↑' : ' ↓';
  }

  function headerCell(label, key) {
    return '<th class="sortable' + (key === 'implied_value_usd' || key === 'tvl_usd' || key === 'change_7d' || key === 'age_days' ? ' num' : '') +
      '" data-sort="' + key + '">' + label + sortArrow(key) + '</th>';
  }

  function render() {
    var rows = filtered();
    var detail = null;
    if (state.detail) {
      for (var i = 0; i < DATA.rows.length; i++) {
        if (DATA.rows[i].slug === state.detail) { detail = DATA.rows[i]; break; }
      }
    }
    var watchCount = DATA.rows.filter(function (r) { return r.on_watchlist; }).length;
    var html = '<div class="wrap">';
    html += '<header class="top"><div><div class="kicker">Token launch radar · model ' + esc(DATA.model_version) + '</div>' +
      '<h1>Which pre-token protocol is worth farming next?</h1>' +
      '<p class="lede">Every protocol below records no token. Each row is ranked by its implied ' +
      'launch value, computed from the snapshot alone: TVL, seven-day growth, time ' +
      'running with no token, and the chains it reaches. Protocols whose token ' +
      'already trades are set apart in the Live view, at the market\u2019s own value.</p></div></header>';
    html += '<div class="stats">' +
      '<div class="stat"><b>' + DATA.board_size + '</b><span>protocols ranked</span></div>' +
      '<div class="stat"><b>' + watchCount + '</b><span>on the watchlist</span></div>' +
      '<div class="stat"><b>' + DATA.early_size + '</b><span>early finds below the floor</span></div>' +
      '<div class="stat"><b>' + DATA.live_size + '</b><span>live tokens set aside</span></div>' +
      '<div class="stat"><b>' + esc(DATA.as_of) + '</b><span>snapshot date (UTC)</span></div></div>';
    html += '<div class="model"><code>implied = TVL × 0.30 × (1 + clamp(7d, −50, 150)% × 0.75) × (0.70 + min(age, 1460d) ÷ 1460 × 0.50) × (1 + 0.05 × min(chains − 1, 4))</code>' +
      '<p>Watchlist floor: ' + money(DATA.floor_usd) + ' TVL. Source: ' + esc(DATA.source_label) + '. ' +
      'The board states its own implied values; it does not predict whether or when any token is issued.</p></div>';
    html += '<div class="filters">' +
      '<label>Search<input type="search" id="f-q" placeholder="Name or slug" value="' + esc(state.q) + '"></label>' +
      '<label>Category<select id="f-cat"><option value="">All categories</option>' +
      categories.map(function (c) { return '<option' + (state.category === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<label>Chain<select id="f-chain"><option value="">All chains</option>' +
      chains.map(function (c) { return '<option' + (state.chain === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<label>Min TVL<select id="f-min"><option value="">Any</option>' +
      [['5000000', '$5M'], ['50000000', '$50M'], ['100000000', '$100M'], ['1000000000', '$1B']].map(function (o) {
        return '<option value="' + o[0] + '"' + (state.mintvl === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></label>' +
      '<label class="check"><input type="checkbox" id="f-watch"' + (state.watchlist ? ' checked' : '') + '> Watchlist only</label>' +
      '<button type="button" id="f-reset">Reset</button></div>';
    html += '<p class="count">Showing <b>' + rows.length + '</b> of ' + DATA.board_size + ' ranked protocols' +
      (state.category ? ' · category <b>' + esc(state.category) + '</b>' : '') +
      (state.chain ? ' · chain <b>' + esc(state.chain) + '</b>' : '') + '</p>';
    if (rows.length === 0) {
      html += '<div class="empty">No protocol matches these filters. Loosen the search or reset the filters.</div>';
    } else {
      html += '<table class="board"><thead><tr><th>#</th>' + headerCell('Protocol', 'name') +
        '<th>Category</th><th>Chains</th>' + headerCell('TVL', 'tvl_usd') +
        headerCell('7d', 'change_7d') + headerCell('Age', 'age_days') +
        headerCell('Implied value', 'implied_value_usd') + '</tr></thead><tbody>';
      rows.forEach(function (r) {
        html += '<tr data-slug="' + esc(r.slug) + '"' + (detail && detail.slug === r.slug ? ' class="selected"' : '') + '>' +
          '<td class="rank">' + r.rank + '</td>' +
          '<td class="name"><b>' + esc(r.name) + (r.on_watchlist ? ' <span class="star" title="On the watchlist">★</span>' : '') + '</b><small>' + esc(r.slug) + '</small></td>' +
          '<td>' + esc(r.category || '—') + '</td>' +
          '<td>' + r.chains.slice(0, 2).map(function (c) { return '<span class="tag">' + esc(c) + '</span>'; }).join(' ') +
          (r.chains.length > 2 ? ' <span class="tag">+' + (r.chains.length - 2) + '</span>' : '') + '</td>' +
          '<td class="num">' + money(r.tvl_usd) + '</td>' +
          '<td class="num ' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</td>' +
          '<td class="num">' + age(r.age_days) + '</td>' +
          '<td class="num"><b>' + money(r.implied_value_usd) + '</b></td></tr>';
      });
      html += '</tbody></table>';
    }
    if (detail) {
      var base = Math.round(detail.tvl_usd * DATA.model.base_multiple);
      html += '<section class="detail" id="detail"><h2>#' + detail.rank + ' · ' + esc(detail.name) + (detail.on_watchlist ? ' <span class="star">★ watchlist</span>' : '') + '</h2>' +
        '<p class="sub">' + esc(detail.slug) + ' · ' + esc(detail.category || 'no category') + ' · ' + detail.chains.map(esc).join(', ') +
        ' · tracked since ' + esc(detail.listed_at || 'unknown') + ' · records no token.</p>' +
        '<div class="breakdown">' +
        '<div><b>' + money(base) + '</b><span>base · TVL × 0.30</span></div>' +
        '<div><b>× ' + detail.growth_multiplier.toFixed(2) + '</b><span>growth · 7d ' + pct(detail.change_7d) + '</span></div>' +
        '<div><b>× ' + detail.maturity_multiplier.toFixed(2) + '</b><span>maturity · ' + age(detail.age_days) + ' with no token</span></div>' +
        '<div><b>× ' + detail.breadth_multiplier.toFixed(2) + '</b><span>breadth · ' + detail.chains.length + ' chain' + (detail.chains.length === 1 ? '' : 's') + '</span></div>' +
        '<div><b>' + money(detail.implied_value_usd) + '</b><span>implied launch value</span></div></div>' +
        '<h3>Farm plan — six steps, with cost and time</h3><ol class="steps">' +
        detail.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
        '<p class="note">This board states what a launch would be worth if the protocol\u2019s record ' +
        'stayed as it is. It does not predict a token, a date, or an airdrop.</p></section>';
    }
    html += '<section class="live"><h2>Live tokens — already trading, set apart</h2>' +
      '<p class="count">The market prices these; the radar does not rank them as launches. Top ' + DATA.live_size + ' by market cap.</p>' +
      '<table><thead><tr><th>Protocol</th><th>Category</th><th class="num">TVL</th><th class="num">Market cap</th><th class="num">7d</th></tr></thead><tbody>' +
      DATA.live.map(function (r) {
        return '<tr><td><b>' + esc(r.name) + '</b></td><td>' + esc(r.category || '—') + '</td>' +
          '<td class="num">' + money(r.tvl_usd) + '</td><td class="num">' + money(r.mcap_usd) + '</td>' +
          '<td class="num ' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</td></tr>';
      }).join('') + '</tbody></table></section>';
    html += '<footer>Token Radar · model ' + esc(DATA.model_version) + ' · snapshot ' + esc(DATA.as_of) +
      ' · ' + esc(DATA.source_label) + ' · Implied values are this entry\u2019s own claim, not a prediction.</footer>';
    html += '</div>';
    root.innerHTML = html;

    document.getElementById('f-q').addEventListener('input', function (e) {
      state.q = e.target.value; syncUrl(); render();
      // render() rebuilds the filters, so hand focus back to the search box
      // with the caret at the end, or typing would stop after one character.
      var q2 = document.getElementById('f-q');
      q2.focus();
      q2.setSelectionRange(q2.value.length, q2.value.length);
    });
    document.getElementById('f-cat').addEventListener('change', function (e) { state.category = e.target.value; syncUrl(); render(); });
    document.getElementById('f-chain').addEventListener('change', function (e) { state.chain = e.target.value; syncUrl(); render(); });
    document.getElementById('f-min').addEventListener('change', function (e) { state.mintvl = e.target.value; syncUrl(); render(); });
    document.getElementById('f-watch').addEventListener('change', function (e) { state.watchlist = e.target.checked; syncUrl(); render(); });
    document.getElementById('f-reset').addEventListener('click', function () {
      state.q = ''; state.category = ''; state.chain = ''; state.watchlist = false; state.mintvl = '';
      syncUrl(); render();
    });
    root.querySelectorAll('th.sortable').forEach(function (th) {
      th.addEventListener('click', function () {
        var key = th.getAttribute('data-sort');
        if (state.sort === key) state.dir = state.dir === 'asc' ? 'desc' : 'asc';
        else { state.sort = key; state.dir = key === 'name' ? 'asc' : 'desc'; }
        syncUrl(); render();
      });
    });
    root.querySelectorAll('tr[data-slug]').forEach(function (tr) {
      tr.addEventListener('click', function () {
        state.detail = state.detail === tr.getAttribute('data-slug') ? '' : tr.getAttribute('data-slug');
        syncUrl(); render();
        if (state.detail) {
          var d = document.getElementById('detail');
          if (d) d.scrollIntoView({ block: 'start' });
        }
      });
    });
    if (detail) {
      var d = document.getElementById('detail');
      if (d) d.scrollIntoView({ block: 'start' });
    }
  }

  function syncUrl() {
    var p = new URLSearchParams();
    if (state.detail) { p.set('view', 'detail'); p.set('slug', state.detail); }
    else if (state.category || state.chain || state.q || state.watchlist || state.mintvl) p.set('view', 'filtered');
    if (state.category) p.set('category', state.category);
    if (state.chain) p.set('chain', state.chain);
    if (state.q) p.set('q', state.q);
    if (state.watchlist) p.set('watchlist', '1');
    if (state.mintvl) p.set('mintvl', state.mintvl);
    if (state.sort !== 'rank' || state.dir !== 'asc') { p.set('sort', state.sort); p.set('dir', state.dir); }
    var qs = p.toString();
    window.history.replaceState(null, '', qs ? '?' + qs : window.location.pathname);
  }

  render();
})();
