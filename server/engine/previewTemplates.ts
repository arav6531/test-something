// ---------------------------------------------------------------------------
// Forge Engine v1 — Rich Interactive Domain App Templates
// Generates genuinely usable, interactive, sober dark-charcoal apps tailored
// to the user's prompt (never dry telemetry cards).
// Strict erasable TypeScript syntax for Node 22 native TS & tsx compatibility.
// ---------------------------------------------------------------------------

export interface PreviewTemplateContext {
  buildId: string;
  prompt: string;
  domain: string;
  domainTitle: string;
  routes: string[];
  chosenIds: string[];
  corpusTitle?: string;
}

function esc(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractHeadline(prompt: string, fallback: string): string {
  const cleaned = prompt
    .replace(/^(build|create|make|design|generate|give me)\s+(a|an|me|the)?\s*/i, '')
    .replace(/\s+(with|using|that has|including)\s+.+$/i, '')
    .trim();
  if (cleaned.length >= 4 && cleaned.length <= 48) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  return fallback;
}

const SHARED_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #151314;
    --bg-deep: #100E0F;
    --surface: #1E1C1D;
    --surface-hi: #282526;
    --border: #3D3031;
    --border-hi: #5B4041;
    --fg: #EDE5E5;
    --muted: #B8A6A6;
    --dim: #8D7C7C;
    --accent: #FFB2B7;
    --accent-solid: #E04B62;
    --warn: #FFC640;
    --ok: #64DCA0;
    --ok-bg: rgba(100, 220, 160, 0.12);
    --ease: cubic-bezier(0.22, 1, 0.36, 1);
  }
  body {
    background: var(--bg);
    color: var(--fg);
    font-family: -apple-system, BlinkMacSystemFont, "Lato", "Segoe UI", sans-serif;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
    padding: 0;
  }
  @keyframes riseIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .rise { animation: riseIn 420ms var(--ease) both; }
  .rise-2 { animation: riseIn 480ms var(--ease) 70ms both; }
  .rise-3 { animation: riseIn 540ms var(--ease) 140ms both; }
  nav.topbar {
    position: sticky; top: 0; z-index: 10;
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 20px;
    background: rgba(21, 19, 20, 0.92);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--border);
  }
  .brand { font-size: 14px; font-weight: 700; letter-spacing: -0.02em; color: var(--fg); display: flex; align-items: center; gap: 8px; }
  .brand-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
  .nav-links { display: flex; align-items: center; gap: 14px; font-size: 12px; color: var(--muted); }
  .nav-links button { background: none; border: 0; color: inherit; font-size: 12px; cursor: pointer; padding: 3px 6px; border-radius: 4px; transition: color 160ms var(--ease), background 160ms var(--ease); }
  .nav-links button:hover, .nav-links button.active { color: var(--fg); background: var(--surface-hi); }
  main.wrap { max-width: 820px; margin: 0 auto; padding: 24px 20px 32px; }
  h1 { font-size: 24px; font-weight: 600; letter-spacing: -0.03em; line-height: 1.2; color: var(--fg); }
  h2 { font-size: 15px; font-weight: 600; letter-spacing: -0.01em; color: var(--fg); }
  p.lead { font-size: 13px; color: var(--muted); margin-top: 8px; max-width: 560px; }
  .btn {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 8px 14px; border-radius: 6px; font-size: 12px; font-weight: 600;
    border: 1px solid var(--border-hi); background: var(--surface-hi); color: var(--fg);
    cursor: pointer; transition: all 180ms var(--ease);
  }
  .btn:hover { border-color: var(--accent); color: var(--accent); }
  .btn-primary { background: var(--accent-solid); border-color: var(--accent-solid); color: #FFF; }
  .btn-primary:hover { background: var(--accent); border-color: var(--accent); color: #2B0007; }
  .btn-ok { background: var(--ok-bg); border-color: rgba(100,220,160,0.45); color: var(--ok); }
  .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
  .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
  .card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 14px;
    transition: border-color 180ms var(--ease), transform 180ms var(--ease);
  }
  .card:hover { border-color: var(--border-hi); transform: translateY(-1px); }
  .input {
    width: 100%; padding: 8px 10px; border-radius: 6px; font-size: 12px;
    background: var(--bg-deep); border: 1px solid var(--border); color: var(--fg);
    outline: none; transition: border-color 160ms var(--ease);
  }
  .input:focus { border-color: var(--accent); }
  .mono { font-family: ui-monospace, "Spline Sans Mono", monospace; }
  .muted { color: var(--muted); }
  .dim { color: var(--dim); }
  .tag { font-size: 11px; padding: 2px 7px; border-radius: 999px; background: var(--surface-hi); color: var(--muted); border: 1px solid var(--border); }
  .tag-ok { color: var(--ok); background: var(--ok-bg); border-color: rgba(100,220,160,0.35); }
  .tag-warn { color: var(--warn); background: rgba(255,198,64,0.12); border-color: rgba(255,198,64,0.35); }
  .toast {
    margin-top: 12px; padding: 9px 12px; border-radius: 6px; font-size: 12px;
    background: var(--ok-bg); border: 1px solid rgba(100,220,160,0.4); color: var(--ok);
    display: none;
  }
  .toast.show { display: block; animation: riseIn 240ms var(--ease) both; }
  @media (prefers-reduced-motion: reduce) {
    .rise, .rise-2, .rise-3, .toast.show { animation: none !important; }
    .card, .btn { transition: none !important; }
  }
`;

export function renderRichPreviewApp(ctx: PreviewTemplateContext): string {
  const title = esc(extractHeadline(ctx.prompt, ctx.domainTitle));
  const subtitle = esc(ctx.prompt.trim() || ctx.domainTitle);
  const d = ctx.domain;

  // --- AI WORKSPACE & AGENTS ---
  if (d === 'ai') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${SHARED_CSS}
      .chat-box { display: flex; flex-direction: column; gap: 10px; min-height: 210px; margin-top: 14px; }
      .msg { padding: 11px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); font-size: 13px; }
      .msg.user { background: var(--surface-hi); border-color: var(--border-hi); align-self: flex-end; max-width: 82%; }
      .msg.bot { border-color: rgba(100,220,160,0.35); max-width: 92%; }
      .msg-role { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); margin-bottom: 4px; }
      .msg.bot .msg-role { color: var(--ok); }
      .composer { margin-top: 14px; display: flex; gap: 8px; padding: 10px; border-radius: 8px; background: var(--bg-deep); border: 1px solid var(--border-hi); }
      .tool-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 12px; }
    </style></head><body>
      <nav class="topbar">
        <div class="brand"><span class="brand-dot"></span><span>${title}</span></div>
        <div class="nav-links">
          <button class="active" onclick="switchTab('chat', this)">Chat</button>
          <button onclick="switchTab('rag', this)">Knowledge</button>
          <button onclick="switchTab('tools', this)">Tools</button>
        </div>
      </nav>
      <main class="wrap">
        <div class="rise">
          <h1>${title}</h1>
          <p class="lead">${subtitle}</p>
        </div>
        <section id="pane-chat" class="rise-2">
          <div class="chat-box" id="chat-log">
            <div class="msg bot">
              <div class="msg-role">Assistant · Local Retriever Ready</div>
              <div>Workspace initialized with streaming turns, cosine-similarity RAG search, and validated tool execution. Try sending a prompt below.</div>
            </div>
          </div>
          <div class="composer">
            <input class="input" id="ai-in" style="border:0;background:transparent" placeholder="Ask about indexed docs or run a tool..." onkeydown="if(event.key==='Enter')sendAi()" />
            <button class="btn btn-primary" onclick="sendAi()">Send</button>
          </div>
        </section>
        <section id="pane-rag" style="display:none;margin-top:16px" class="rise">
          <div style="display:flex;gap:8px;margin-bottom:12px">
            <input class="input" id="rag-q" placeholder="Search local document chunks..." oninput="filterDocs()" />
          </div>
          <div id="rag-list" style="display:flex;flex-direction:column;gap:8px"></div>
        </section>
        <section id="pane-tools" style="display:none;margin-top:16px" class="rise">
          <div style="display:flex;flex-direction:column;gap:8px">
            <div class="tool-row"><span><strong class="mono">search_index</strong> — Cosine top-k chunk lookup</span><span class="tag tag-ok">READY</span></div>
            <div class="tool-row"><span><strong class="mono">run_sql_readonly</strong> — Parameterized SELECT queries</span><span class="tag tag-ok">READY</span></div>
            <div class="tool-row"><span><strong class="mono">verify_json_schema</strong> — Strict 400/404/429/500 guard</span><span class="tag tag-ok">READY</span></div>
          </div>
          <div class="toast show" style="margin-top:12px">Connect any local or server-side model endpoint to /api/chat/stream when deploying.</div>
        </section>
      </main>
      <script>
        const DOCS = [
          { id: 'doc_1', title: 'Architecture Spec', text: 'Streaming turns over application/x-ndjson with JSON-only error envelopes.' },
          { id: 'doc_2', title: 'Retrieval Guide', text: 'Documents are split into 120-word chunks and ranked with TF cosine similarity.' },
          { id: 'doc_3', title: 'Tool Safety Policy', text: 'Every tool validates required arguments and enforces a 5000ms execution timeout.' }
        ];
        function switchTab(id, btn) {
          document.querySelectorAll('.nav-links button').forEach(b => b.classList.remove('active'));
          if (btn) btn.classList.add('active');
          ['chat', 'rag', 'tools'].forEach(p => document.getElementById('pane-' + p).style.display = p === id ? 'block' : 'none');
          if (id === 'rag') filterDocs();
        }
        function filterDocs() {
          const q = (document.getElementById('rag-q').value || '').toLowerCase();
          const list = DOCS.filter(d => (d.title + ' ' + d.text).toLowerCase().includes(q));
          document.getElementById('rag-list').innerHTML = list.map(d =>
            '<div class="card"><div style="display:flex;justify-content:space-between"><strong>' + d.title + '</strong><span class="tag">' + d.id + '</span></div><p class="muted" style="font-size:12px;margin-top:6px">' + d.text + '</p></div>'
          ).join('');
        }
        function sendAi() {
          const inp = document.getElementById('ai-in');
          const text = inp.value.trim();
          if (!text) return;
          inp.value = '';
          const log = document.getElementById('chat-log');
          const u = document.createElement('div');
          u.className = 'msg user rise';
          u.innerHTML = '<div class="msg-role">You</div><div></div>';
          u.lastChild.textContent = text;
          log.appendChild(u);
          const b = document.createElement('div');
          b.className = 'msg bot rise';
          b.innerHTML = '<div class="msg-role">Assistant · Tool Trace: search_index</div><div></div>';
          const lower = text.toLowerCase();
          const hit = DOCS.find(d => lower.split(/\\s+/).some(w => w.length > 3 && (d.title + ' ' + d.text).toLowerCase().includes(w))) || DOCS[0];
          b.lastChild.textContent = 'Retrieved [' + hit.title + ']: ' + hit.text + ' (Local preview sandbox — wire /api/chat/stream for live inference.)';
          log.appendChild(b);
          b.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
      </script>
    </body></html>`;
  }

  // --- SOFTWARE / KANBAN WORKSPACE ---
  if (d === 'software') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${SHARED_CSS}
      .board { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-top: 16px; }
      .col { background: var(--bg-deep); border: 1px solid var(--border); border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 8px; min-height: 180px; }
      .col h3 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); display: flex; justify-content: space-between; }
      .task-card { text-align: left; padding: 10px; border-radius: 6px; border: 1px solid var(--border-hi); background: var(--surface); color: var(--fg); font-size: 12px; cursor: pointer; transition: border-color 160ms var(--ease); }
      .task-card:hover { border-color: var(--accent); }
    </style></head><body>
      <nav class="topbar">
        <div class="brand"><span class="brand-dot"></span><span>${title}</span></div>
        <div class="nav-links"><span class="tag tag-ok">Cmd+K Ready</span></div>
      </nav>
      <main class="wrap">
        <div class="rise" style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap">
          <div><h1>${title}</h1><p class="lead">${subtitle}</p></div>
          <div style="display:flex;gap:8px">
            <input class="input" id="new-task" style="width:200px" placeholder="Add task..." onkeydown="if(event.key==='Enter')addTask()" />
            <button class="btn btn-primary" onclick="addTask()">Add</button>
          </div>
        </div>
        <div class="board rise-2" id="board"></div>
        <p class="dim" style="font-size:11px;margin-top:10px">Click any card to advance it to the next column.</p>
      </main>
      <script>
        const COLS = ['Backlog', 'Active', 'Review', 'Done'];
        const tasks = [
          { id: 1, title: 'Design API routes & schemas', col: 'Done' },
          { id: 2, title: 'Build interactive board UI', col: 'Active' },
          { id: 3, title: 'Add Cmd+K command launcher', col: 'Review' },
          { id: 4, title: 'Verify 400/404/429/500 JSON', col: 'Backlog' }
        ];
        function escHtml(s) {
          return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }
        function render() {
          document.getElementById('board').innerHTML = COLS.map(col => {
            const list = tasks.filter(t => t.col === col);
            return '<div class="col"><h3><span>' + escHtml(col) + '</span><span>' + list.length + '</span></h3>' +
              list.map(t => '<button class="task-card" onclick="move(' + Number(t.id) + ')">' + escHtml(t.title) + '</button>').join('') +
              '</div>';
          }).join('');
        }
        function move(id) {
          const t = tasks.find(x => x.id === id);
          if (t) { t.col = COLS[(COLS.indexOf(t.col) + 1) % COLS.length]; render(); }
        }
        function addTask() {
          const el = document.getElementById('new-task');
          const v = el.value.trim();
          if (!v) return;
          el.value = '';
          tasks.push({ id: Date.now(), title: v, col: 'Backlog' });
          render();
        }
        render();
      </script>
    </body></html>`;
  }

  // --- E-COMMERCE ---
  if (d === 'ecommerce') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${SHARED_CSS}
      .price { font-family: ui-monospace, monospace; font-size: 15px; font-weight: 600; color: var(--fg); }
      .prod-thumb { height: 74px; border-radius: 6px; background: linear-gradient(135deg, #252122, #181617); border: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; margin-bottom: 10px; }
      .cart-bar { margin-top: 18px; padding: 12px 14px; border-radius: 8px; background: var(--surface); border: 1px solid var(--border-hi); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
    </style></head><body>
      <nav class="topbar">
        <div class="brand"><span class="brand-dot"></span><span>${title}</span></div>
        <div class="nav-links">
          <button class="active" onclick="filterCat('all', this)">All</button>
          <button onclick="filterCat('hardware', this)">Hardware</button>
          <button onclick="filterCat('studio', this)">Studio</button>
          <button class="btn" id="cart-btn" onclick="checkout()">Cart (0)</button>
        </div>
      </nav>
      <main class="wrap">
        <div class="rise">
          <h1>${title}</h1>
          <p class="lead">${subtitle}</p>
        </div>
        <div class="grid-3 rise-2" style="margin-top:20px" id="catalog"></div>
        <div class="cart-bar rise-3">
          <div>
            <div style="font-size:12px;color:var(--muted)">Bag Subtotal</div>
            <div class="price" id="subtotal">$0.00</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <button class="btn" onclick="clearCart()">Clear</button>
            <button class="btn btn-primary" onclick="checkout()">Checkout</button>
          </div>
        </div>
        <div class="toast" id="toast"></div>
      </main>
      <script>
        const items = [
          { id: 1, name: 'Monolith Keyboard', cat: 'hardware', price: 189, tag: 'In Stock' },
          { id: 2, name: 'Studio Desk Mat', cat: 'studio', price: 48, tag: 'Popular' },
          { id: 3, name: 'Reference Monitor Lamp', cat: 'hardware', price: 124, tag: 'New' },
          { id: 4, name: 'Cable Organizer Kit', cat: 'studio', price: 32, tag: 'In Stock' },
          { id: 5, name: 'Aluminum Stand', cat: 'hardware', price: 79, tag: 'In Stock' },
          { id: 6, name: 'Field Notebook Set', cat: 'studio', price: 24, tag: 'Bundle' },
        ];
        let cart = [];
        let activeCat = 'all';
        function render() {
          const list = activeCat === 'all' ? items : items.filter(i => i.cat === activeCat);
          document.getElementById('catalog').innerHTML = list.map(i => \`
            <div class="card">
              <div class="prod-thumb"><span class="mono dim" style="font-size:11px">#\${i.cat.toUpperCase()}</span><span class="tag">\${i.tag}</span></div>
              <h2 style="font-size:13px">\${i.name}</h2>
              <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px">
                <span class="price">$\${i.price}</span>
                <button class="btn btn-primary" style="padding:5px 10px;font-size:11px" onclick="add(\${i.id})">Add</button>
              </div>
            </div>\`).join('');
        }
        function filterCat(c, el) {
          activeCat = c;
          document.querySelectorAll('.nav-links button:not(#cart-btn)').forEach(b => b.classList.remove('active'));
          el.classList.add('active');
          render();
        }
        function add(id) {
          const found = items.find(i => i.id === id);
          if (!found) return;
          cart.push(found);
          updateCart();
          showToast('Added ' + found.name + ' to bag.');
        }
        function clearCart() { cart = []; updateCart(); }
        function updateCart() {
          const total = cart.reduce((s, i) => s + i.price, 0);
          document.getElementById('cart-btn').textContent = 'Cart (' + cart.length + ')';
          document.getElementById('subtotal').textContent = '$' + total.toFixed(2);
        }
        function checkout() {
          if (!cart.length) return showToast('Your bag is empty — add an item first.');
          const total = cart.reduce((s, i) => s + i.price, 0);
          showToast('Order confirmed for ' + cart.length + ' item(s) · $' + total.toFixed(2) + ' (POST /api/orders 200 OK).');
          cart = []; updateCart();
        }
        function showToast(msg) {
          const t = document.getElementById('toast'); t.textContent = msg; t.className = 'toast show';
        }
        render();
      </script>
    </body></html>`;
  }

  // --- SAAS ---
  if (d === 'saas') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${SHARED_CSS}
      .toggle { display: inline-flex; padding: 3px; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); gap: 2px; margin-top: 14px; }
      .toggle button { border: 0; background: none; color: var(--muted); padding: 5px 12px; border-radius: 999px; font-size: 12px; cursor: pointer; transition: all 160ms var(--ease); }
      .toggle button.active { background: var(--surface-hi); color: var(--fg); }
      .amt { font-family: ui-monospace, monospace; font-size: 28px; font-weight: 700; color: var(--fg); margin: 10px 0 4px; }
      .feat { list-style: none; font-size: 12px; color: var(--muted); margin-top: 12px; display: flex; flex-direction: column; gap: 6px; }
      .feat li::before { content: "✓ "; color: var(--ok); }
      .tier-pro { border-color: var(--accent); }
    </style></head><body>
      <nav class="topbar">
        <div class="brand"><span class="brand-dot"></span><span>${title}</span></div>
        <div class="nav-links">
          <span class="tag tag-ok">Auth &amp; Webhooks Ready</span>
        </div>
      </nav>
      <main class="wrap">
        <div class="rise" style="text-align:center;display:flex;flex-direction:column;align-items:center">
          <h1>Simple pricing for modern teams</h1>
          <p class="lead">${subtitle}</p>
          <div class="toggle">
            <button class="active" id="b-mo" onclick="setBilling(false)">Monthly</button>
            <button id="b-yr" onclick="setBilling(true)">Annual · Save 20%</button>
          </div>
        </div>
        <div class="grid-3 rise-2" style="margin-top:20px" id="tiers"></div>
        <div class="card rise-3" style="margin-top:16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between">
          <div style="flex:1;min-width:180px">
            <div style="font-size:12px;font-weight:600">Start your workspace</div>
            <div style="font-size:11px;color:var(--muted)">Includes API keys, webhooks, and role-based access.</div>
          </div>
          <div style="display:flex;gap:8px;flex:1;min-width:220px">
            <input class="input" id="email" type="email" placeholder="you@company.com" />
            <button class="btn btn-primary" onclick="signup()">Start</button>
          </div>
        </div>
        <div class="toast" id="toast"></div>
      </main>
      <script>
        const plans = [
          { name: 'Starter', mo: 19, desc: 'Solo builders & side projects', feats: ['3 workspaces', '10k API calls/mo', 'Email support'] },
          { name: 'Pro', mo: 49, desc: 'Growing teams shipping daily', pro: true, feats: ['Unlimited projects', '250k API calls/mo', 'Webhook retries & SSO'] },
          { name: 'Scale', mo: 129, desc: 'Production control & SLAs', feats: ['Dedicated pool', 'Audit exports', 'Priority SLA'] },
        ];
        let annual = false;
        function render() {
          document.getElementById('tiers').innerHTML = plans.map(p => {
            const price = annual ? Math.round(p.mo * 0.8) : p.mo;
            return \`<div class="card \${p.pro ? 'tier-pro' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <h2>\${p.name}</h2>
                \${p.pro ? '<span class="tag" style="color:var(--accent);border-color:var(--accent)">Popular</span>' : ''}
              </div>
              <div class="amt">$\${price}<span style="font-size:12px;color:var(--dim);font-weight:400">/mo</span></div>
              <div style="font-size:12px;color:var(--muted)">\${p.desc}</div>
              <ul class="feat">\${p.feats.map(f => '<li>' + f + '</li>').join('')}</ul>
              <button class="btn \${p.pro ? 'btn-primary' : ''}" style="width:100%;justify-content:center;margin-top:14px" onclick="pick('\${p.name}', \${price})">Choose \${p.name}</button>
            </div>\`;
          }).join('');
        }
        function setBilling(isAnnual) {
          annual = isAnnual;
          document.getElementById('b-mo').classList.toggle('active', !isAnnual);
          document.getElementById('b-yr').classList.toggle('active', isAnnual);
          render();
        }
        function pick(name, price) {
          const t = document.getElementById('toast');
          t.textContent = 'Selected ' + name + ' ($' + price + '/mo' + (annual ? ' billed annually' : '') + ').';
          t.className = 'toast show';
        }
        function signup() {
          const e = document.getElementById('email').value.trim();
          const t = document.getElementById('toast');
          if (!e.includes('@')) { t.textContent = 'Please enter a valid work email.'; t.className = 'toast show'; return; }
          t.textContent = 'Workspace invite sent to ' + e + ' (200 OK).';
          t.className = 'toast show';
          document.getElementById('email').value = '';
        }
        render();
      </script>
    </body></html>`;
  }

  // --- BOOKING ---
  if (d === 'booking') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${SHARED_CSS}
      .slot { padding: 9px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg-deep); color: var(--fg); font-family: ui-monospace, monospace; font-size: 12px; cursor: pointer; transition: all 160ms var(--ease); }
      .slot:hover { border-color: var(--accent); }
      .slot.sel { background: var(--accent-solid); border-color: var(--accent-solid); color: #FFF; }
      .slot.booked { opacity: 0.4; text-decoration: line-through; cursor: not-allowed; }
    </style></head><body>
      <nav class="topbar">
        <div class="brand"><span class="brand-dot"></span><span>${title}</span></div>
        <span class="tag tag-ok">Live Slots</span>
      </nav>
      <main class="wrap">
        <div class="rise">
          <h1>${title}</h1>
          <p class="lead">Select an available time slot and confirm your reservation in seconds.</p>
        </div>
        <div class="grid-2 rise-2" style="margin-top:20px">
          <div class="card">
            <h2 style="margin-bottom:10px">Available Times</h2>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px" id="slots"></div>
          </div>
          <div class="card" style="display:flex;flex-direction:column;gap:10px">
            <h2>Your Details</h2>
            <input class="input" id="guest" placeholder="Full name" />
            <input class="input" id="email" type="email" placeholder="you@example.com" />
            <input class="input" id="note" placeholder="Optional note" />
            <button class="btn btn-primary" style="justify-content:center" onclick="reserve()">Confirm Booking</button>
          </div>
        </div>
        <div class="toast" id="toast"></div>
      </main>
      <script>
        const slots = ['09:00 AM','10:30 AM','12:00 PM','01:30 PM','03:00 PM','04:30 PM'];
        const booked = new Set(['12:00 PM']);
        let selected = '10:30 AM';
        function render() {
          document.getElementById('slots').innerHTML = slots.map(s => {
            const isBooked = booked.has(s);
            return \`<button class="slot \${s===selected?'sel':''} \${isBooked?'booked':''}" \${isBooked?'disabled':''} onclick="pick('\${s}')">\${s}</button>\`;
          }).join('');
        }
        function pick(s) { selected = s; render(); }
        function reserve() {
          const g = document.getElementById('guest').value.trim();
          const e = document.getElementById('email').value.trim();
          const t = document.getElementById('toast');
          if (!selected) { t.textContent = 'Choose a time slot first.'; t.className = 'toast show'; return; }
          if (!g || !e.includes('@')) { t.textContent = 'Enter your name and a valid email.'; t.className = 'toast show'; return; }
          booked.add(selected);
          t.textContent = 'Confirmed for ' + g + ' at ' + selected + ' — receipt sent to ' + e + '.';
          t.className = 'toast show';
          selected = slots.find(x => !booked.has(x)) || '';
          document.getElementById('guest').value = '';
          document.getElementById('email').value = '';
          render();
        }
        render();
      </script>
    </body></html>`;
  }

  // --- DASHBOARD ---
  if (d === 'dashboard') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${SHARED_CSS}
      .kpi-val { font-family: ui-monospace, monospace; font-size: 22px; font-weight: 700; color: var(--fg); margin-top: 4px; }
      .bars { display: flex; align-items: flex-end; gap: 8px; height: 110px; padding-top: 12px; }
      .bar { flex: 1; border-radius: 4px 4px 0 0; background: linear-gradient(180deg, var(--accent), rgba(255,178,183,0.28)); transition: height 360ms var(--ease); min-height: 8px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
      th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid var(--border); }
      th { color: var(--dim); font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; }
    </style></head><body>
      <nav class="topbar">
        <div class="brand"><span class="brand-dot"></span><span>${title}</span></div>
        <div class="nav-links">
          <button class="active" onclick="setRange('7d', this)">7D</button>
          <button onclick="setRange('30d', this)">30D</button>
          <button onclick="setRange('90d', this)">90D</button>
        </div>
      </nav>
      <main class="wrap">
        <div class="grid-3 rise" id="kpis"></div>
        <div class="card rise-2" style="margin-top:14px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <h2>Activity Trend</h2>
            <span class="mono muted" id="range-lbl" style="font-size:11px">Last 7 days</span>
          </div>
          <div class="bars" id="bars"></div>
        </div>
        <div class="card rise-3" style="margin-top:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
            <h2>Recent Events</h2>
            <input class="input" style="max-width:200px" placeholder="Filter events..." oninput="filterRows(this.value)" />
          </div>
          <table><thead><tr><th>Event</th><th>Status</th><th>Latency</th></tr></thead><tbody id="rows"></tbody></table>
        </div>
      </main>
      <script>
        const data = {
          '7d': { kpis: [['Active Users','12,480','+14%'],['Success Rate','99.6%','+0.2%'],['Median Latency','84ms','-11ms']], bars: [42,68,54,82,76,94,88] },
          '30d': { kpis: [['Active Users','48,910','+29%'],['Success Rate','99.4%','+0.4%'],['Median Latency','91ms','-18ms']], bars: [35,48,62,58,74,80,96] },
          '90d': { kpis: [['Active Users','134,200','+61%'],['Success Rate','99.2%','+0.9%'],['Median Latency','102ms','-34ms']], bars: [24,38,52,66,70,84,92] },
        };
        const events = [
          ['POST /api/orders','200 OK','62ms'],
          ['GET /api/metrics','200 OK','18ms'],
          ['POST /api/webhooks','200 OK','94ms'],
          ['GET /api/missing','404 JSON','6ms'],
        ];
        function setRange(r, btn) {
          document.querySelectorAll('.nav-links button').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          document.getElementById('range-lbl').textContent = 'Last ' + r;
          const d = data[r];
          document.getElementById('kpis').innerHTML = d.kpis.map(k => \`
            <div class="card">
              <div style="font-size:11px;color:var(--muted)">\${k[0]}</div>
              <div class="kpi-val">\${k[1]}</div>
              <div style="font-size:11px;color:var(--ok);margin-top:2px">\${k[2]}</div>
            </div>\`).join('');
          document.getElementById('bars').innerHTML = d.bars.map(h => \`<div class="bar" style="height:\${h}%"></div>\`).join('');
        }
        function filterRows(q) {
          const low = q.toLowerCase();
          document.getElementById('rows').innerHTML = events
            .filter(e => e.join(' ').toLowerCase().includes(low))
            .map(e => \`<tr><td class="mono">\${e[0]}</td><td><span class="tag \${e[1].startsWith('200')?'tag-ok':'tag-warn'}">\${e[1]}</span></td><td class="mono muted">\${e[2]}</td></tr>\`).join('');
        }
        setRange('7d', document.querySelector('.nav-links button'));
        filterRows('');
      </script>
    </body></html>`;
  }

  // --- DOCS ---
  if (d === 'docs') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${SHARED_CSS}
      .docs-grid { display: grid; grid-template-columns: 180px minmax(0,1fr); gap: 16px; margin-top: 16px; }
      .doc-nav button { width: 100%; text-align: left; padding: 7px 10px; border-radius: 6px; border: 0; background: none; color: var(--muted); font-size: 12px; cursor: pointer; }
      .doc-nav button.active, .doc-nav button:hover { background: var(--surface-hi); color: var(--fg); }
      pre { background: var(--bg-deep); border: 1px solid var(--border); border-radius: 6px; padding: 12px; font-family: ui-monospace, monospace; font-size: 11px; color: #D6C2C2; overflow-x: auto; margin-top: 10px; }
    </style></head><body>
      <nav class="topbar">
        <div class="brand"><span class="brand-dot"></span><span>${title}</span></div>
        <input class="input" style="max-width:210px" placeholder="Search docs..." oninput="searchDocs(this.value)" />
      </nav>
      <main class="wrap">
        <div class="docs-grid rise">
          <div class="doc-nav" id="dnav"></div>
          <article class="card" id="dbody"></article>
        </div>
      </main>
      <script>
        const pages = [
          { id: 'start', title: 'Quickstart', body: 'Install dependencies and launch the local server with strict JSON error envelopes enabled.', code: 'npm install\\nnpm run dev\\n# Server listening on http://localhost:3000' },
          { id: 'api', title: 'API Reference', body: 'Every /api/* endpoint responds with application/json, including 400, 404, 429, and 500 states.', code: 'curl -s localhost:3000/api/health\\n# { "ok": true, "jsonOnly": true }' },
          { id: 'auth', title: 'Authentication', body: 'Secrets stay server-side behind masked previews. Rotate keys without exposing raw tokens.', code: 'Authorization: Bearer fg_live_••••••••9x2M' },
        ];
        let activeId = 'start';
        let q = '';
        function render() {
          const list = pages.filter(p => (p.title + ' ' + p.body).toLowerCase().includes(q));
          document.getElementById('dnav').innerHTML = list.map(p => \`<button class="\${p.id===activeId?'active':''}" onclick="openPage('\${p.id}')">\${p.title}</button>\`).join('');
          const cur = list.find(p => p.id === activeId) || list[0] || pages[0];
          document.getElementById('dbody').innerHTML = \`
            <h1>\${cur.title}</h1>
            <p class="lead">\${cur.body}</p>
            <pre>\${cur.code}</pre>
            <button class="btn" style="margin-top:12px" onclick="copyCode(this)">Copy snippet</button>\`;
        }
        function openPage(id) { activeId = id; render(); }
        function searchDocs(val) { q = val.toLowerCase(); render(); }
        function copyCode(btn) { btn.textContent = 'Copied'; setTimeout(() => btn.textContent = 'Copy snippet', 1200); }
        render();
      </script>
    </body></html>`;
  }

  // --- SECURITY / CLI ---
  if (d === 'security' || d === 'cli') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${SHARED_CSS}
      .term { background: #0E0C0D; border: 1px solid var(--border-hi); border-radius: 8px; padding: 14px; font-family: ui-monospace, monospace; font-size: 12px; }
      .term-out { min-height: 120px; max-height: 200px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; }
    </style></head><body>
      <nav class="topbar">
        <div class="brand"><span class="brand-dot" style="background:var(--ok)"></span><span>${title}</span></div>
        <span class="tag tag-ok">Verified Build</span>
      </nav>
      <main class="wrap">
        <div class="rise">
          <h1>${title}</h1>
          <p class="lead">Interactive command console — try <span class="mono">help</span>, <span class="mono">scan</span>, <span class="mono">advisories</span>, or <span class="mono">clear</span>.</p>
        </div>
        <div class="term rise-2" style="margin-top:18px">
          <div class="term-out" id="tout">
            <div style="color:var(--ok)">$ forge-cli --status</div>
            <div class="muted">All 5 JSON-only security checks passed. Type "help" for commands.</div>
          </div>
          <form onsubmit="runCmd(event)" style="display:flex;gap:8px;border-top:1px solid var(--border);padding-top:8px">
            <span style="color:var(--accent)">$</span>
            <input id="tcmd" style="flex:1;background:none;border:0;color:var(--fg);font-family:inherit;font-size:12px;outline:none" placeholder="Enter command..." />
          </form>
        </div>
      </main>
      <script>
        function runCmd(e) {
          e.preventDefault();
          const inp = document.getElementById('tcmd');
          const c = inp.value.trim(); inp.value = '';
          if (!c) return;
          const out = document.getElementById('tout');
          if (c === 'clear') { out.innerHTML = ''; return; }
          const reply = c === 'help'
            ? 'Commands: help, scan, advisories, version, clear'
            : c === 'scan'
            ? 'Scanning workspace... 0 critical, 0 secrets leaked, JSON-only errors verified.'
            : c === 'advisories'
            ? 'CVE-2026-1042 [HIGH] Patched · CVE-2026-0881 [MED] Patched'
            : c === 'version'
            ? 'forge-cli 1.0.0 (native offline)'
            : 'Unknown command: ' + c;
          const cmdEl = document.createElement('div');
          cmdEl.style.color = 'var(--accent)';
          cmdEl.textContent = '$ ' + c;
          const repEl = document.createElement('div');
          repEl.style.color = 'var(--ok)';
          repEl.textContent = reply;
          out.appendChild(cmdEl);
          out.appendChild(repEl);
          out.scrollTop = out.scrollHeight;
        }
      </script>
    </body></html>`;
  }

  // --- API ---
  if (d === 'api') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${SHARED_CSS}
      pre { background: var(--bg-deep); border: 1px solid var(--border); border-radius: 6px; padding: 12px; font-family: ui-monospace, monospace; font-size: 11px; color: var(--ok); margin-top: 10px; min-height: 92px; }
    </style></head><body>
      <nav class="topbar">
        <div class="brand"><span class="brand-dot"></span><span>${title}</span></div>
        <span class="tag tag-ok">JSON-Only</span>
      </nav>
      <main class="wrap">
        <div class="rise">
          <h1>${title}</h1>
          <p class="lead">Probe endpoints below to preview validated JSON responses.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:16px" class="rise-2">
          <button class="btn btn-ok" onclick="probe(200)">GET /api/health</button>
          <button class="btn" onclick="probe(400)">POST /api/bad</button>
          <button class="btn" onclick="probe(404)">GET /api/missing</button>
          <button class="btn" onclick="probe(429)">GET /api/limit</button>
        </div>
        <pre id="res" class="rise-3">// Click an endpoint above to inspect JSON output</pre>
      </main>
      <script>
        function probe(code) {
          const map = {
            200: { ok: true, status: 200, service: 'forge-api', latencyMs: 14 },
            400: { ok: false, status: 400, code: 'BAD_REQUEST', field: 'prompt', jsonOnly: true },
            404: { ok: false, status: 404, code: 'NOT_FOUND', target: '/api/missing', jsonOnly: true },
            429: { ok: false, status: 429, code: 'RATE_LIMIT', retryAfter: 2, jsonOnly: true },
          };
          const el = document.getElementById('res');
          el.style.color = code === 200 ? 'var(--ok)' : code === 429 ? 'var(--warn)' : 'var(--accent)';
          el.textContent = JSON.stringify(map[code], null, 2);
        }
      </script>
    </body></html>`;
  }

  // --- PORTFOLIO / MOTION / SEO / GENERAL INTERACTIVE APP ---
  return `<!doctype html><html><head><meta charset="utf-8"><style>${SHARED_CSS}
    .hero { padding: 28px 0 18px; border-bottom: 1px solid var(--border); }
    .work-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-top: 16px; }
  </style></head><body>
    <nav class="topbar">
      <div class="brand"><span class="brand-dot"></span><span>${title}</span></div>
      <div class="nav-links">
        <button class="active" onclick="setTab('work', this)">Work</button>
        <button onclick="setTab('contact', this)">Contact</button>
      </div>
    </nav>
    <main class="wrap">
      <section class="hero rise">
        <h1>${title}</h1>
        <p class="lead">${subtitle}</p>
        <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
          <button class="btn btn-primary" onclick="setTab('work', document.querySelectorAll('.nav-links button')[0])">Explore Work</button>
          <button class="btn" onclick="setTab('contact', document.querySelectorAll('.nav-links button')[1])">Get in Touch</button>
        </div>
      </section>
      <section id="tab-work" class="rise-2">
        <div class="work-grid">
          <div class="card">
            <span class="tag">Featured</span>
            <h2 style="margin-top:8px">Kinetic Interface System</h2>
            <p class="muted" style="font-size:12px;margin-top:4px">Crisp motion choreography built with reduced-motion safeguards and fast load times.</p>
          </div>
          <div class="card">
            <span class="tag">Case Study</span>
            <h2 style="margin-top:8px">Design Architecture</h2>
            <p class="muted" style="font-size:12px;margin-top:4px">Modular layout tokens, accessible contrast ratios, and responsive mobile parity.</p>
          </div>
          <div class="card">
            <span class="tag tag-ok">Live</span>
            <h2 style="margin-top:8px">API &amp; Schema Pipeline</h2>
            <p class="muted" style="font-size:12px;margin-top:4px">Validated JSON endpoints with retry backoff and clean relational storage.</p>
          </div>
        </div>
      </section>
      <section id="tab-contact" style="display:none;margin-top:18px" class="rise">
        <div class="card" style="max-width:460px;display:flex;flex-direction:column;gap:10px">
          <h2>Send a message</h2>
          <input class="input" id="cname" placeholder="Your name" />
          <input class="input" id="cemail" type="email" placeholder="you@example.com" />
          <textarea class="input" id="cmsg" rows="3" placeholder="Tell me about your project..."></textarea>
          <button class="btn btn-primary" style="align-self:flex-start" onclick="sendMsg()">Send Message</button>
        </div>
        <div class="toast" id="toast"></div>
      </section>
    </main>
    <script>
      function setTab(name, btn) {
        document.querySelectorAll('.nav-links button').forEach(b => b.classList.remove('active'));
        if (btn) btn.classList.add('active');
        document.getElementById('tab-work').style.display = name === 'work' ? 'block' : 'none';
        document.getElementById('tab-contact').style.display = name === 'contact' ? 'block' : 'none';
      }
      function sendMsg() {
        const n = document.getElementById('cname').value.trim();
        const e = document.getElementById('cemail').value.trim();
        const t = document.getElementById('toast');
        if (!n || !e.includes('@')) { t.textContent = 'Enter your name and a valid email.'; t.className = 'toast show'; return; }
        t.textContent = 'Thanks, ' + n + '! Your inquiry has been received.';
        t.className = 'toast show';
        document.getElementById('cname').value = '';
        document.getElementById('cemail').value = '';
        document.getElementById('cmsg').value = '';
      }
    </script>
  </body></html>`;
}
