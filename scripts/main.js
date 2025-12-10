import { openModal } from './modal.mjs';
import { formatPrice, createCardHTML } from './ui.mjs';

const DATA_URL = './data/stocks.json';
const METRICS_URL = './data/metrics.json';

let allStocks = [];
let displayed = 0;
const PAGE_SIZE = 6;
async function fetchJSON(url){
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Network error: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('Fetch error', err);
    return null;
  }
}

// getdates.js

// Set current year dynamically
const yearSpan = document.getElementById("currentyear");
const today = new Date();
yearSpan.textContent = today.getFullYear();

// Set last modified date dynamically
const lastModifiedParagraphs = document.querySelectorAll("footer p");
if (lastModifiedParagraphs.length > 1) {
  lastModifiedParagraphs[1].textContent = "Last Modified: " + document.lastModified;
}

async function init(){
  document.querySelectorAll('[id^="year"]').forEach(e => e.textContent = new Date().getFullYear());
  attachNavToggle();
  await loadData();
  attachUI();
}
function attachNavToggle(){
  document.querySelectorAll('.nav-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('aria-controls') || 'mainNav';
      const nav = document.getElementById(id);
      if (!nav) return;
      const expanded = nav.style.display === 'flex';
      nav.style.display = expanded ? 'none' : 'flex';
      btn.setAttribute('aria-expanded', String(!expanded));
    });
  });
}

async function loadData() {
    const data = await fetchJSON(DATA_URL);
  const metrics = await fetchJSON(METRICS_URL);
  if (data && Array.isArray(data.stocks)){
    allStocks = data.stocks;
    // persist a copy into localStorage if none
    if (!localStorage.getItem('lucia_stocks')){
      localStorage.setItem('lucia_stocks', JSON.stringify(allStocks));
    } else {
      // merge stored and remote to allow client additions
      try {
        const stored = JSON.parse(localStorage.getItem('lucia_stocks')) || [];
        // simple merge on symbol
        const map = new Map(stored.map(s=> [s.symbol, s]));
        for (const s of allStocks) if (!map.has(s.symbol)) map.set(s.symbol, s);
        allStocks = Array.from(map.values());
      } catch (e) { console.warn('LocalStorage parse error', e); }
    }
  }
  renderMetrics(metrics);
  renderInitialInstruments();
  populateSectorFilter();
  renderReports(data.reports || []);
}

function renderMetrics(metrics){
  const grid = document.getElementById('metricsGrid');
  if (!grid || !metrics) return;
  grid.innerHTML = '';
  const items = [
    { title: 'Market Cap', value: formatPrice(metrics.marketCap) },
    { title: 'Daily Volume', value: (metrics.dailyVolume ?? 0).toLocaleString() },
    { title: 'Active Traders', value: (metrics.activeTraders ?? 0).toLocaleString() }
  ];
  items.forEach(it => {
    const div = document.createElement('div');div.className = 'card';
    div.innerHTML = `<h4>${it.title}</h4><p>${it.value}</p>`;
    grid.appendChild(div);
  });
}

function renderReports(reports){
  const list = document.getElementById('reportsList');
  if (!list || !Array.isArray(reports)) return;
  list.innerHTML = '';
  reports.forEach(r => {
    const div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = `<h3>${r.title}</h3><p class="muted">${r.summary}</p>`;
    list.appendChild(div);
  });
}

function renderInitialInstruments(){
  displayed = 0;
  document.getElementById('instruments')?.replaceChildren();
  loadMore();
}

function loadMore(){
  const container = document.getElementById('instruments');
  if (!container) return;
  const next = allStocks.slice(displayed, displayed + PAGE_SIZE);
  next.forEach(s => {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = createCardHTML(s);
    container.appendChild(wrapper);
  });
  displayed += next.length;
}

function populateSectorFilter(){
  const sel = document.getElementById('sectorFilter');
    if (!sel) return;
  const sectors = Array.from(new Set(allStocks.map(s => s.sector).filter(Boolean))).sort();
  sectors.forEach(sec => {
    const opt = document.createElement('option'); opt.value = sec; opt.textContent = sec; sel.appendChild(opt);
  });
}

function attachUI(){
  // load more
  document.getElementById('loadMore')?.addEventListener('click', loadMore);

  // instrument buttons (delegation)
  document.getElementById('instruments')?.addEventListener('click', (e) => {
    const view = e.target.closest('button.view');
    const watch = e.target.closest('button.watch');
    if (view) {
      const symbol = view.dataset.symbol;
      const stock = allStocks.find(s => s.symbol === symbol);
      if (stock) {
        const html = `
          <p>${stock.company} • ${stock.sector}</p>
          <p><strong>${formatPrice(stock.price)}</strong> (${stock.change}%)</p>
          <p>${stock.description || ''}</p>
        `;
        openModal({ title: `${stock.symbol} Details`, html });
      }
    }
    if (watch){
        const symbol = watch.dataset.symbol;
      toggleWatch(symbol, watch);
    }
  });

  // stocks table page bindings
  const table = document.querySelector('#stocksTable tbody');
  if (table) renderStocksTable();

  // search & filter
  document.getElementById('search')?.addEventListener('input', filterStocks);
  document.getElementById('sectorFilter')?.addEventListener('change', filterStocks);

  // reports form
  document.getElementById('reportForm')?.addEventListener('submit', (e) => {
e.preventDefault();
    const days = Number(document.getElementById('days').value || 7);
    generateSampleReport(days);
  });


  // admin add
  document.getElementById('adminAdd')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const item = {
      symbol: form.symbol.value.trim().toUpperCase(),
      company: form.company.value.trim(),
      price: Number(form.price.value) || 0,
      change: 0,
      sector: form.sector.value.trim() || 'General'
       };
    addStockClientSide(item);
    form.reset();
  });

  // demo login
  document.getElementById('demoBtn')?.addEventListener('click', () => {
    alert('Demo login: redirected to dashboard');
    window.location.href = 'dashboard.html';
  });
}

function toggleWatch(symbol, btn){
  const key = 'lucia_watchlist';
  const current = JSON.parse(localStorage.getItem(key) || '[]');
  const exists = current.includes(symbol);
  const next = exists ? current.filter(s => s !== symbol) : [...current, symbol];
  localStorage.setItem(key, JSON.stringify(next));
  btn.textContent = exists ? 'Watch' : 'Remove';
  renderWatchlist();
}

function renderWatchlist(){
  const key = 'lucia_watchlist';
  const list = JSON.parse(localStorage.getItem(key) || '[]');
  const el = document.getElementById('watchlist');
  if (!el) return;
  el.innerHTML = '';
  list.forEach(sym => {
    const stock = allStocks.find(s => s.symbol === sym);
    const li = document.createElement('li'); li.className = 'list-item';
    li.innerHTML = `<span>${stock?.symbol || sym} — ${stock?.company || ''}</span><small>${stock ? formatPrice(stock.price) : ''}</small>`;
    el.appendChild(li);
  });
}

function renderStocksTable(filtered = null){
  const tbody = document.querySelector('#stocksTable tbody');
  if (!tbody) return;
  const rows = (filtered || allStocks).map(s => {
    return `
      <tr>
        <td>${s.symbol}</td>
        <td>${s.company}</td>
        <td>${formatPrice(s.price)}</td>
        <td class="muted">${s.change.toFixed(2)}%</td>
        <td><button class="btn view" data-symbol="${s.symbol}">Details</button></td>
      </tr>
    `;
  });
  tbody.innerHTML = rows.join('');
}

function filterStocks(){
  const q = document.getElementById('search')?.value.toLowerCase() || '';
  const sec = document.getElementById('sectorFilter')?.value || '';
  let filtered = allStocks.filter(s => {
    const matchesQ = s.symbol.toLowerCase().includes(q) || s.company.toLowerCase().includes(q);
    const matchesSec = sec ? s.sector === sec : true;
    return matchesQ && matchesSec;
  });
  renderStocksTable(filtered);
}

function generateSampleReport(days){
  // simple sample: sum of recent prices and volume (demo). Use array reduce.
  const sample = allStocks.slice(0,10);
  const total = sample.reduce((acc,s) => acc + (s.price || 0), 0);
  const avg = total / sample.length;
  const out = document.getElementById('reportOutput');
  if (out) out.innerHTML = `<p>Sample ${days}-day report: Average price of sample instruments: ${formatPrice(avg)}</p>`;
}

function addStockClientSide(item){
  try{
    const key = 'lucia_stocks';
    const stored = JSON.parse(localStorage.getItem(key) || '[]');
    stored.push(item);
    localStorage.setItem(key, JSON.stringify(stored));
    allStocks = stored;
    alert('Stock added client-side to localStorage (demo)');
    renderInitialInstruments();
    renderStocksTable();
    populateSectorFilter();
  } catch (e){ console.error('addStock error', e); }
}
document.addEventListener('DOMContentLoaded', init);

