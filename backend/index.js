const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { ethers } = require('ethers');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('tiny'));

// Serve static frontend
app.use('/', express.static(path.join(__dirname, '..', 'public')));

// Environment
const RPC_URL = process.env.RPC_URL || 'https://rpc.pulsechain.com';
const provider = new ethers.JsonRpcProvider(RPC_URL);

// Helper: basic address validation
function isAddress(addr) {
  try {
    return ethers.isAddress(addr);
  } catch (e) {
    return false;
  }
}

app.get('/api/scan', async (req, res) => {
  const address = String(req.query.address || '').trim();
  if (!address || !isAddress(address)) {
    return res.status(400).json({ error: 'Invalid address' });
  }

  try {
    const code = await provider.getCode(address);
    if (!code || code === '0x') {
      return res.json({ address, error: 'No contract code found at this address' });
    }

    // Basic token view calls
    const token = new ethers.Contract(address, [
      'function name() view returns (string)',
      'function symbol() view returns (string)',
      'function decimals() view returns (uint8)',
      'function totalSupply() view returns (uint256)',
      'function owner() view returns (address)'
    ], provider);

    let name='-', symbol='-', decimals=18, totalSupply='-', owner=null;
    try { name = await token.name(); } catch(e){}
    try { symbol = await token.symbol(); } catch(e){}
    try { decimals = await token.decimals(); } catch(e){}
    try { totalSupply = (await token.totalSupply()).toString(); } catch(e){}
    try { owner = await token.owner(); } catch(e){ owner = null; }

    // Heuristic checks on bytecode
    const lower = code.toLowerCase();
    const patterns = [
      'blacklist', 'isblacklist', 'iswhitelisted', 'onlyowner', 'renounce',
      'settax', 'tax', 'swapandliquify', 'liquidity', 'maxtx', 'bot', 'cooldown'
    ];
    const found = patterns.filter(p => lower.includes(p)).slice(0,10);

    // Construct helpful links
    const pulseScanLink = `https://scan.pulsechain.com/address/${address}`;
    const pumpTiresLink = `https://pump.tires/token/${address}`;
    const dexScreenerLink = `https://dexscreener.com/pulsechain/0x${address.replace(/^0x/i,'')}`;

    // Result
    const result = {
      address,
      name,
      symbol,
      decimals,
      totalSupply,
      owner,
      heuristics: found,
      links: {
        pulseScan: pulseScanLink,
        pumpTires: pumpTiresLink,
        dexScreener: dexScreenerLink
      }
    };

    res.json(result);
  } catch (err) {
    console.error('scan error', err && err.message);
    res.status(500).json({ error: 'Scan failed', detail: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log('PulseGuard API running on', PORT));
