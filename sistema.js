// Sistema Cardozo fora do Claude: login da equipe, dados e arquivos no Supabase, IA pela função "ia".
(function () {
  const URL_SB = 'https://onjhvdoabpbflkvjlxsg.supabase.co';
  const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9uamh2ZG9hYnBiZmxrdmpseHNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczNTUzMjAsImV4cCI6MjExMjkzMTMyMH0.rz7zBco4EMkWLCA5Yj7TvTzsntousyoxeoZEwTsI54Q';
  const sb = window.supabase.createClient(URL_SB, ANON, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  window.__sb = sb;
  let token = null, liberar, recuperando = false;
  const pronto = new Promise(r => (liberar = r));

  // ---------- app instalável ----------
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data && e.data.pedirToken && e.ports[0]) e.ports[0].postMessage({ token });
    });
  }
  const avisaSW = () => { try { navigator.serviceWorker && navigator.serviceWorker.controller && navigator.serviceWorker.controller.postMessage({ token }); } catch (e) {} };
  async function esperaSW() {
    if (!('serviceWorker' in navigator) || navigator.serviceWorker.controller) return;
    await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), new Promise(r => setTimeout(r, 6000))]);
  }

  // ---------- tela de entrada ----------
  const css = `#lgn{position:fixed;inset:0;z-index:99999;background:#1d2b44;display:flex;align-items:center;justify-content:center;padding:20px;font:16px/1.5 Inter,system-ui,sans-serif}
#lgn .lgbx{background:#fff;color:#141b2b;border-radius:14px;padding:24px;width:100%;max-width:380px;box-shadow:0 10px 40px #0005}
#lgn img{display:block;max-width:220px;margin:0 auto 14px}#lgn h2{font:700 19px Montserrat,sans-serif;margin:0 0 14px;text-align:center}
#lgn label{display:block;font-size:13px;font-weight:600;color:#5b6476;margin:10px 0 4px}#lgn input{width:100%;box-sizing:border-box;font:16px Inter,sans-serif;padding:12px;border:1px solid #cfd5df;border-radius:8px;color:#141b2b;background:#fff}
#lgn button{width:100%;margin-top:16px;min-height:48px;border:0;border-radius:8px;background:#c1272d;color:#fff;font:700 16px Inter,sans-serif;cursor:pointer}#lgn button:disabled{opacity:.6}
#lgn .lglk{background:none;color:#1d2b44;font-weight:600;text-decoration:underline;margin-top:8px;min-height:40px}#lgn .lgms{margin-top:12px;font-size:14px;color:#c1272d;min-height:1em;text-align:center}`;
  function tela(modo) {
    let el = document.getElementById('lgn');
    if (!el) {
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      el = document.createElement('div'); el.id = 'lgn'; document.body.appendChild(el);
    }
    const logo = '<img alt="Cardozo Avaliação de Imóveis" src="icones/icone-192.png" style="max-width:96px">';
    if (modo === 'nova') {
      el.innerHTML = `<form class="lgbx">${logo}<h2>Criar nova senha</h2><label for="lgS">Nova senha (mínimo 8)</label><input id="lgS" type="password" autocomplete="new-password" minlength="8" required><button>Salvar senha e entrar</button><p class="lgms" id="lgM" role="status"></p></form>`;
      el.querySelector('form').onsubmit = async ev => {
        ev.preventDefault(); const b = el.querySelector('button'); b.disabled = true;
        const { error } = await sb.auth.updateUser({ password: document.getElementById('lgS').value });
        b.disabled = false;
        if (error) { document.getElementById('lgM').textContent = 'Não salvou: ' + error.message; return; }
        recuperando = false; history.replaceState(null, '', location.pathname); confere();
      };
      return;
    }
    if (modo === 'sem') {
      el.innerHTML = `<div class="lgbx">${logo}<h2>Sem acesso</h2><p>Este e-mail não está na equipe da Cardozo.</p><button id="lgX">Sair</button></div>`;
      document.getElementById('lgX').onclick = () => sb.auth.signOut();
      return;
    }
    el.innerHTML = `<form class="lgbx">${logo}<h2>Sistema Cardozo</h2><label for="lgE">E-mail</label><input id="lgE" type="email" autocomplete="username" required><label for="lgS">Senha</label><input id="lgS" type="password" autocomplete="current-password" required><button>Entrar</button><button type="button" class="lglk" id="lgR">Esqueci a senha</button><button type="button" class="lglk" id="lgP">Primeiro acesso (criar senha)</button><p class="lgms" id="lgM" role="status"></p></form>`;
    el.querySelector('form').onsubmit = async ev => {
      ev.preventDefault(); const b = el.querySelector('button'); b.disabled = true; document.getElementById('lgM').textContent = '';
      const { error } = await sb.auth.signInWithPassword({ email: document.getElementById('lgE').value.trim(), password: document.getElementById('lgS').value });
      b.disabled = false;
      if (error) document.getElementById('lgM').textContent = /invalid/i.test(error.message) ? 'E-mail ou senha incorretos.' : error.message;
    };
    document.getElementById('lgP').onclick = async () => {
      const em = document.getElementById('lgE').value.trim(), pw = document.getElementById('lgS').value, M = document.getElementById('lgM');
      if (!em || pw.length < 8) { M.style.color = '#c1272d'; M.textContent = 'Escreva seu e-mail e uma senha nova (mínimo 8) acima e toque de novo.'; return; }
      const { data, error } = await sb.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: location.origin + location.pathname } });
      M.style.color = error ? '#c1272d' : '#1a7f37';
      if (error) { M.textContent = /registered|exists/i.test(error.message) ? 'Este e-mail já tem cadastro. Use Entrar ou Esqueci a senha.' : 'Não criou: ' + error.message; return; }
      M.textContent = data.session ? 'Cadastro feito.' : 'Pronto! Enviamos um e-mail de confirmação. Abra o link e depois entre aqui com a senha que você criou.';
    };
    document.getElementById('lgR').onclick = async () => {
      const em = document.getElementById('lgE').value.trim();
      if (!em) { document.getElementById('lgM').textContent = 'Escreva seu e-mail acima e toque de novo.'; return; }
      const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname });
      document.getElementById('lgM').style.color = error ? '#c1272d' : '#1a7f37';
      document.getElementById('lgM').textContent = error ? 'Não enviou: ' + error.message : 'Enviamos um link para seu e-mail. Abra o link neste aparelho.';
    };
  }

  async function confere() {
    const { data } = await sb.auth.getSession();
    const s = data.session;
    if (!s) { tela('entrar'); return; }
    token = s.access_token; avisaSW();
    if (recuperando) { tela('nova'); return; }
    const { data: ok } = await sb.rpc('is_equipe');
    if (!ok) { tela('sem'); return; }
    await esperaSW(); avisaSW();
    const el = document.getElementById('lgn'); if (el) el.remove();
    liberar(true);
  }
  sb.auth.onAuthStateChange((ev, s) => {
    token = s ? s.access_token : null; avisaSW();
    if (ev === 'PASSWORD_RECOVERY') { recuperando = true; tela('nova'); return; }
    if (ev === 'SIGNED_OUT') { location.reload(); return; }
    if (ev === 'SIGNED_IN' && !document.body.dataset.ok) { document.body.dataset.ok = 1; setTimeout(confere, 0); }
  });
  if (/type=recovery/.test(location.hash)) recuperando = true;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', confere); else confere();
  window.sistemaSair = () => sb.auth.signOut();

  // ---------- banco (no lugar do armazenamento do Claude) ----------
  const erro = (msg, code) => Object.assign(new Error(msg), { code });
  const parte = p => { const i = p.indexOf('/'); return [p.slice(0, i), p.slice(i + 1)]; };
  const limpa = d => JSON.parse(JSON.stringify(d === undefined ? {} : d));
  const db = {
    doc(path) {
      const [col, id] = parte(path);
      return {
        id,
        async get() {
          const { data, error } = await sb.from('sistema_docs').select('data').eq('col', col).eq('id', id).maybeSingle();
          if (error) throw erro(error.message, 'db');
          return { id, exists: !!data, data: () => (data ? data.data : undefined) };
        },
        async set(d) {
          const { error } = await sb.from('sistema_docs').upsert({ col, id, data: limpa(d), updated_at: new Date().toISOString() });
          if (error) throw erro(error.message, 'db');
        },
        async update(d) {
          const { error } = await sb.rpc('sistema_merge', { p_col: col, p_id: id, p_patch: limpa(d) });
          if (error) throw erro(error.message, 'db');
        },
        async delete() {
          const { error } = await sb.from('sistema_docs').delete().eq('col', col).eq('id', id);
          if (error) throw erro(error.message, 'db');
        },
      };
    },
    collection(col) {
      return {
        async get() {
          const docs = []; const N = 500;
          for (let de = 0; ; de += N) {
            const { data, error } = await sb.from('sistema_docs').select('id,data').eq('col', col).order('id').range(de, de + N - 1);
            if (error) throw erro(error.message, 'db');
            for (const r of data) docs.push({ id: r.id, exists: true, data: () => r.data });
            if (data.length < N) break;
          }
          return { docs, size: docs.length, empty: !docs.length };
        },
      };
    },
  };

  // ---------- leitura dos arquivos guardados direto do banco (não depende do service worker) ----------
  const fetchOrig = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const m = url.match(/\/_blob\/([^?#]+)/);
      if (m) {
        const id = decodeURIComponent(m[1]);
        const { data, error } = await sb.storage.from('sistema').download(id);
        if (!error && data) return new Response(data, { status: 200, headers: { 'Content-Type': data.type || 'application/octet-stream' } });
        throw new Error('Não consegui baixar o arquivo guardado (' + ((error && (error.message || error.statusCode)) || 'sem resposta') + ')');
      }
    } catch (e) { if (/baixar o arquivo/.test(e.message)) throw e; }
    return fetchOrig(input, init);
  };

  // ---------- arquivos ----------
  const assets = {
    async upload(f) {
      const ext = ((f.name || '').match(/\.[a-z0-9]{1,6}$/i) || [''])[0].toLowerCase();
      const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)) + ext;
      const { error } = await sb.storage.from('sistema').upload(id, f, { contentType: f.type || 'application/octet-stream', upsert: false });
      if (error) throw erro(error.message, 'upload');
      return { id, url: '/_blob/' + id, contentType: f.type || '' };
    },
  };

  // ---------- baixar arquivos ----------
  const downloads = {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data], { type: /\.csv$/i.test(filename) ? 'text/csv' : 'application/octet-stream' });
      const file = new File([blob], filename, { type: blob.type || 'application/pdf' });
      const celular = /iPhone|iPad|Android/i.test(navigator.userAgent);
      if (celular && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: filename }); return; } catch (e) { if (e.name === 'AbortError') throw erro('cancelado', 'declined'); }
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    },
  };

  // ---------- IA ----------
  const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
  async function reduz(blob) {
    if (!/^image\//.test(blob.type) || blob.size < 900000) return blob;
    try {
      const bmp = await createImageBitmap(blob); const k = Math.min(1, 1568 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
    } catch (e) { return blob; }
  }
  function lerJSON(t) {
    t = String(t || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    try { return JSON.parse(t); } catch (e) {}
    const i = t.search(/[\[{]/); const j = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
    if (i >= 0 && j > i) { try { return JSON.parse(t.slice(i, j + 1)); } catch (e) {} }
    throw erro('resposta fora do formato', 'invalid_json');
  }
  function avisoIA(t) {
    let b = document.getElementById('avisoIA');
    if (!b) { b = document.createElement('div'); b.id = 'avisoIA'; b.setAttribute('role', 'alert');
      b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:84px;z-index:99998;background:#c1272d;color:#fff;padding:14px 44px 14px 16px;border-radius:10px;font:600 15px/1.4 Inter,system-ui,sans-serif;box-shadow:0 6px 24px #0004';
      const x = document.createElement('button'); x.textContent = '×'; x.setAttribute('aria-label', 'Fechar');
      x.style.cssText = 'position:absolute;top:4px;right:6px;background:none;border:0;color:#fff;font-size:26px;min-width:40px;min-height:40px;cursor:pointer';
      x.onclick = () => b.remove(); b.appendChild(document.createElement('span')); b.appendChild(x); document.body.appendChild(b); }
    b.firstChild.textContent = t;
  }
  // Fila: uma chamada à IA por vez, com pausa curta entre elas (o plano grátis do Google limita pedidos por minuto).
  let fila = Promise.resolve(), ultimaIA = 0;
  function chamarIA(prompt, opts = {}) {
    const p = fila.then(async () => {
      for (let t = 0; ; t++) {
        const falta = 1000 - (Date.now() - ultimaIA); if (falta > 0) await new Promise(r => setTimeout(r, falta));
        ultimaIA = Date.now();
        try { return await chamarIA1(prompt, opts); }
        catch (e) {
          if (e.code !== 'rate_limited' || t >= 3) throw e;
          const s = Math.min(Math.max(e.espera || 30, 10), 65);
          avisoIA('O Google pediu uma pausa (limite do plano grátis). Continuo sozinho em ' + s + ' segundos, não feche a tela.');
          await new Promise(r => setTimeout(r, s * 1000));
          const b = document.getElementById('avisoIA'); if (b) b.remove();
        }
      }
    });
    fila = p.catch(() => {});
    return p;
  }
  async function chamarIA1(prompt, opts = {}) {
      const anexos = [];
      for (let x of (opts.images || []).slice(0, 20)) {
        if (typeof x === 'string') x = await (await fetch(x)).blob();
        if (x && x.url && !(x instanceof Blob)) x = await (await fetch(x.url)).blob();
        x = await reduz(x);
        anexos.push({ type: x.type || 'image/jpeg', data: await b64(x) });
      }
      const { data } = await sb.auth.getSession();
      if (!data.session) throw erro('sessão', 'session_expired');
      let r;
      try {
        r = await fetch(URL_SB + '/functions/v1/ia', {
          method: 'POST', signal: opts.signal,
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token, apikey: ANON },
          body: JSON.stringify({ prompt, anexos, webSearch: !!opts.webSearch, rapido: opts.modelTier === 'quick' }),
        });
      } catch (e) { if (e.name === 'AbortError') throw erro('parado', 'cancelled'); throw erro('Sem internet', 'network'); }
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const code = r.status === 401 ? 'session_expired' : j.code === 'refusal' ? 'refused' : j.code === 'limite' ? 'rate_limited' : j.code || 'failed';
        if (j.code === 'sem_chave') avisoIA('A IA ainda não está ligada: falta cadastrar a chave grátis do Google (GEMINI_API_KEY) no Supabase. O resto do Sistema funciona normalmente.');
        if (j.code === 'chave') avisoIA('A chave do Google (GEMINI_API_KEY) foi recusada. Confira se copiou a chave inteira. Detalhe: ' + (j.erro || ''));
        throw Object.assign(erro(j.erro || 'Falha na IA', code), { espera: j.espera || 0 });
      }
      return String(j.texto || '');
  }
  // Igual ao Claude: sample(texto) devolve {text}; sample.json(texto) devolve o JSON já lido.
  const sample = async (prompt, opts = {}) => ({ text: await chamarIA(prompt, opts) });
  sample.json = async (prompt, opts = {}) => lerJSON(await chamarIA(prompt, opts));
  sample.limits = async () => ({ webSearch: true, images: true });

  const caps = { db, assets, downloads, sample };
  window.claude = { use: async nome => { await pronto; return caps[nome] || null; } };
})();
