export function formatPrice(v){
    const num = typeof v === 'number' ? v : parseFloat(v || 0);
      return num.toLocaleString(undefined,{style:'currency',currency:'USD',minimumFractionDigits:2});
}

export function createCardHTML(stock){
  return `
    <article class="card">
      <h3>${stock.symbol} — ${stock.company}</h3>
      <p>${stock.sector} • ${stock.country || 'N/A'}</p>
      <p><strong>${formatPrice(stock.price)}</strong> <span class="muted">(${stock.change.toFixed(2)}%)</span></p>
      <div style="display:flex;gap:.5rem;margin-top:.6rem">
        <button data-symbol="${stock.symbol}" class="btn view">Details</button>
        <button data-symbol="${stock.symbol}" class="btn secondary watch">${stock.watch ? 'Remove' : 'Watch'}</button>
      </div>
    </article>
  `;
}


