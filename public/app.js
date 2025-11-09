const addrInput = document.getElementById('addr');
const scanBtn = document.getElementById('scanBtn');
const resultSect = document.getElementById('result');
const card = document.getElementById('card');
const psLink = document.getElementById('ps');
const ptLink = document.getElementById('pt');
const dsLink = document.getElementById('ds');

const aboutBtn = document.getElementById('aboutBtn');
const aboutModal = document.getElementById('about');
const closeAbout = document.getElementById('closeAbout');

aboutBtn.addEventListener('click', (e)=>{ e.preventDefault(); aboutModal.classList.remove('hidden'); });
closeAbout && closeAbout.addEventListener('click', ()=> aboutModal.classList.add('hidden'));

scanBtn.addEventListener('click', async () => {
  const addr = addrInput.value.trim();
  if(!addr){ alert('Enter an address'); return; }
  card.innerHTML = '<p>Scanning…</p>';
  resultSect.classList.remove('hidden');
  try {
    const res = await fetch('/api/scan?address=' + encodeURIComponent(addr));
    const data = await res.json();
    if(data.error){
      card.innerHTML = '<pre>' + data.error + '</pre>';
      return;
    }
    const heur = (data.heuristics && data.heuristics.length)? data.heuristics.join(', ') : 'none detected';
    const owner = data.owner || 'unknown';
    const html = `
      <p><strong>${data.name || '-'} (${data.symbol || '-'})</strong></p>
      <p>Address: <code>${data.address}</code></p>
      <p>Decimals: ${data.decimals} • Total supply: ${data.totalSupply}</p>
      <p>Owner: <code>${owner}</code></p>
      <p>Heuristics: ${heur}</p>
      <p>Links: <a class="link" href="${data.links.pulseScan}" target="_blank">PulseScan</a> • <a class="link" href="${data.links.pumpTires}" target="_blank">pump.tires</a> • <a class="link" href="${data.links.dexScreener}" target="_blank">DexScreener</a></p>
    `;
    card.innerHTML = html;
    psLink.href = data.links.pulseScan;
    ptLink.href = data.links.pumpTires;
    dsLink.href = data.links.dexScreener;
  } catch (e){
    card.innerHTML = '<pre>Error scanning: ' + e.message + '</pre>';
  }
});
