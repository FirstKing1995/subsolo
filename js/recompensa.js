/* Brasa · anúncio com prêmio e versão completa, igual para todos os jogos grátis.
   Cada jogo leva uma CÓPIA deste arquivo (assim funciona sem internet). A original fica em
   brasa-plataforma/brasa/site/assets/js/recompensa.js; ao mudar aqui, copiar de novo para os jogos.

   Uso no jogo:
     Recompensa.iniciar({ jogo: 'first', nome: 'FIRST', completo: 'first-completo' });
     Recompensa.premium()                       -> true se a pessoa tem a versão completa na biblioteca do Brasa
     Recompensa.resta('volta', 3)               -> quantas vezes ainda pode hoje (premium: Infinity)
     Recompensa.assistir({ id: 'volta', limite: 3, titulo: 'Voltar mais uma vez', premio: 'Você volta na fogueira' })
       .then((ok) => { if (ok) darPremio(); });
     Recompensa.botaoCompleto(el)               -> põe no elemento um botão "Versão completa" (some se já tem)

   Quem mostra o anúncio:
     1) Google H5 Games Ads (adBreak tipo 'reward'), quando ADSENSE abaixo estiver preenchido e aprovado;
     2) se o Google não tiver anúncio para mostrar (ou ainda não estiver ligado): anúncio da casa,
        15 segundos mostrando outro jogo do Brasa ou a versão completa. O prêmio vem igual.
   Quem tem a versão completa não vê anúncio nenhum: o prêmio sai na hora. */
(function () {
  'use strict';
  // ---- preencher quando o AdSense aprovar o H5 Games Ads para obrasa.com.br ----
  var ADSENSE = '';            // ex.: 'ca-pub-0000000000000000'
  var ADSENSE_TESTE = true;    // true enquanto testa (data-adbreak-test="on"); false ao valer
  var API = 'https://script.google.com/macros/s/AKfycbwYKNFZ3p5aLAUWiOKdCXCmlkWLGzMvPu9st4gQgpfCldQqgx425UWtisZflOouFajLXg/exec';
  var LOJA = 'https://jogos.obrasa.com.br/';
  var IMG = 'https://jogos.obrasa.com.br/assets/img/jogos/';
  var CASA_SEG = 15, DIA = 864e5;
  // outros jogos do Brasa para o anúncio da casa: [slug da imagem, nome, frase, endereço, vídeo, cor]
  // os vídeos (15 s, 720x1280) e as capas ficam em jogos.obrasa.com.br/assets/anuncios/<vídeo>.mp4 e .jpg
  var VID = 'https://jogos.obrasa.com.br/assets/anuncios/';
  var VITRINE = [
    ['cozinha-selvagem', 'Cozinha Selvagem', 'Caos na cozinha com até 10 amigos.', 'https://cozinha.obrasa.com.br/', 'cozinha', '#ff8a2a'],
    ['fortuna', 'Fortuna', 'Role os dados, abra cofres e construa sua cidade.', 'https://fortuna.obrasa.com.br/', 'fortuna', '#ffc83d'],
    ['sete-vidas', 'Sete Vidas', 'Um gato preto, sete vidas e os telhados da cidade.', 'https://setevidas.obrasa.com.br/', 'setevidas', '#f2c14e'],
    ['mutabeat', 'Mutabeat', 'Monte o som e veja as criaturas mutarem.', 'https://mutabeat.obrasa.com.br/', 'mutabeat', '#9dff5c'],
    ['sina', 'FIRST', 'O primeiro homem, feito de brasa, numa floresta que morde.', 'https://first.obrasa.com.br/', 'first', '#ff6a1f'],
    ['gods', 'Gods', 'Você é Deus de um povo inteiro, da fogueira às cidades.', 'https://gods.obrasa.com.br/', 'gods', '#ffd36b'],
    ['carteado', 'Carteado', 'Mãos de pôquer, curingas e pontos que explodem.', 'https://carteado.obrasa.com.br/', 'carteado', '#ffcf4a'],
    ['ultima-conexao', 'Última Conexão', 'O celular de uma morta e seis suspeitos.', 'https://ultimaconexao.obrasa.com.br/', '', '#7fd1ff'],
    ['aura', 'Aura', 'Tabuleiro de luz e território.', 'https://aura.obrasa.com.br/', '', '#b98cff'],
    ['ouroboros', 'Protocolo Ouroboros', 'A cobrinha que atira a própria cauda.', 'https://ouroboros.obrasa.com.br/', '', '#5cffb0'],
    ['subsolo', 'Subsolo', 'Cave fundo, junte gemas e suba no ranking.', 'https://subsolo.obrasa.com.br/', '', '#e2a72e'],
    ['entre-nos', 'Entre Nós', 'Cartas de perguntas para jogar online com quem você gosta.', 'https://entrenos.obrasa.com.br/', '', '#ff7aa8']
  ];

  var cfg = { jogo: 'jogo', nome: 'Este jogo', completo: '', preco: '' };
  var tem = false, abrindo = null;
  function ler(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function gravar(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* sem espaço */ } }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------- versão completa: confere na biblioteca do Brasa sem travar o jogo ----------
  function conferir() {
    if (!cfg.completo) return;
    var CH = 'brasa_passe_' + cfg.completo, OK = CH + '_ok';
    var m = /[#&]brasa=([^&]+)/.exec(location.hash);
    if (m) {
      var novo = decodeURIComponent(m[1]);
      if (novo !== ler(CH)) gravar(OK, '');
      gravar(CH, novo);
      var resto = location.hash.replace(/[#&]brasa=[^&]+/, '').replace(/^&/, '#');
      try { history.replaceState(null, '', location.pathname + location.search + (resto && resto !== '#' ? resto : '')); } catch (e) { /* nada */ }
    }
    var passe = ler(CH), visto = Number(ler(OK)) || 0;
    if (!passe) { tem = false; return; }
    tem = Date.now() - visto < 7 * DIA; // sem internet, vale por 7 dias desde a última conferida
    if (Date.now() - visto < DIA) return;
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'gameAccess', product: cfg.completo, pass: passe }), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var d = res && res.ok ? res.data : null;
        if (d && d.access) { gravar(OK, String(Date.now())); tem = true; }
        else if (d) { gravar(CH, ''); gravar(OK, ''); tem = false; }
        avisar();
      }, function () { /* sem internet: fica como estava */ });
  }
  var ouvintes = [];
  function avisar() { ouvintes.forEach(function (f) { try { f(tem); } catch (e) { /* nada */ } }); }

  // ---------- Google H5 Games Ads ----------
  var google = false;
  function ligarGoogle() {
    if (!ADSENSE || google) return;
    var s = document.createElement('script');
    s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADSENSE;
    s.setAttribute('data-ad-client', ADSENSE);
    s.setAttribute('data-ad-frequency-hint', '30s');
    if (ADSENSE_TESTE) s.setAttribute('data-adbreak-test', 'on');
    document.head.appendChild(s);
    window.adsbygoogle = window.adsbygoogle || [];
    window.adsbygoogle.requestNonPersonalizedAds = 1; // jogos: anúncio não personalizado para todos (ECA Digital)
    window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
    window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
    google = true;
  }
  function viaGoogle(id) {
    return new Promise(function (fim) {
      if (!google || typeof window.adBreak !== 'function') return fim('sem');
      var viu = false, mostrou = false, pronto = false;
      var corte = setTimeout(function () { if (!pronto) { pronto = true; fim('sem'); } }, 4000);
      window.adBreak({
        type: 'reward', name: id,
        beforeAd: function () { pausar(true); },
        afterAd: function () { pausar(false); },
        beforeReward: function (mostra) { clearTimeout(corte); mostrou = true; mostra(); },
        adViewed: function () { viu = true; },
        adDismissed: function () { viu = false; },
        adBreakDone: function () { clearTimeout(corte); if (pronto) return; pronto = true; fim(mostrou ? (viu ? 'ok' : 'cancelou') : 'sem'); }
      });
    });
  }
  // o jogo pode pedir para ser avisado quando o anúncio cobre a tela (para calar o som)
  var aoPausar = null;
  function pausar(sim) { if (aoPausar) try { aoPausar(sim); } catch (e) { /* nada */ } }

  // ---------- anúncio da casa ----------
  function estilo() {
    if (document.getElementById('rc-estilo')) return;
    var st = document.createElement('style'); st.id = 'rc-estilo';
    st.textContent =
      '.rc-veu{position:fixed;inset:0;z-index:2147483600;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:12px;background:radial-gradient(ellipse at 50% 40%,rgba(30,20,12,.94),rgba(4,3,2,.98));color:#f0e6d2;font:15px/1.45 system-ui,sans-serif;text-align:center;animation:rc-entra .35s ease-out}' +
      '@keyframes rc-entra{from{opacity:0}to{opacity:1}}' +
      '.rc-palco{position:relative;flex:none;height:min(calc(100vh - 200px),calc(94vw * 16 / 9));aspect-ratio:9/16;max-width:100%;border-radius:22px;overflow:hidden;background:#000;box-shadow:0 0 0 3px var(--rc-cor),0 24px 70px rgba(0,0,0,.7),0 0 90px color-mix(in srgb,var(--rc-cor) 40%,transparent);animation:rc-sobe .45s cubic-bezier(.2,1.4,.4,1)}' +
      '@keyframes rc-sobe{from{transform:scale(.86);opacity:0}to{transform:none;opacity:1}}' +
      '.rc-palco video,.rc-palco .rc-capa{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
      '.rc-capa{animation:rc-kb 15s linear both}@keyframes rc-kb{from{transform:scale(1.15)}to{transform:scale(1)}}' +
      '.rc-topo{position:absolute;left:10px;right:10px;top:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;z-index:2}' +
      '.rc-chip{padding:5px 10px;border-radius:99px;background:rgba(0,0,0,.55);backdrop-filter:blur(6px);font:700 11px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#fff}' +
      '.rc-som{border:0;cursor:pointer}' +
      '.rc-anel{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font:800 13px system-ui,sans-serif;color:#fff;background:conic-gradient(var(--rc-cor) calc(var(--p,0)*1%),rgba(255,255,255,.18) 0);position:relative}' +
      '.rc-anel::before{content:"";position:absolute;inset:4px;border-radius:50%;background:rgba(0,0,0,.75)}.rc-anel span{position:relative}' +
      '.rc-base{width:min(420px,94vw);display:flex;flex-direction:column;gap:8px}' +
      '.rc-texto{display:none;text-align:left}.rc-veu.sem-video .rc-texto{display:block}.rc-veu.sem-video .rc-palco{height:auto;aspect-ratio:16/9;width:min(420px,94vw)}' +
      '.rc-painel{display:none;flex-direction:column;gap:12px;width:min(360px,40vw);text-align:left}' +
      '.rc-painel h2{margin:0;font:900 clamp(26px,3.4vw,42px)/1 system-ui,sans-serif;color:#fff}.rc-painel p{margin:0;color:#d8cbb4;font-size:16px}' +
      '.rc-b{display:block;padding:13px 16px;border-radius:14px;font:800 16px system-ui,sans-serif;text-decoration:none;cursor:pointer;border:0;text-align:center}' +
      '.rc-jogar{background:var(--rc-cor);color:#140c04;box-shadow:0 6px 0 rgba(0,0,0,.35),0 0 30px color-mix(in srgb,var(--rc-cor) 55%,transparent);animation:rc-pulsa 1.2s ease-in-out infinite}' +
      '@keyframes rc-pulsa{50%{transform:scale(1.04)}}' +
      '.rc-premio{background:#fff;color:#140c04}.rc-premio[disabled]{background:rgba(255,255,255,.16);color:rgba(255,255,255,.7);cursor:default}' +
      '.rc-sair{background:none;color:rgba(255,255,255,.6);font-weight:600;font-size:13px;padding:4px}' +
      '.rc-texto h2{margin:0;font:900 26px/1.05 system-ui,sans-serif;color:#fff}.rc-texto p{margin:0;color:#e6dccb;font-size:14px}' +
      '@media (min-aspect-ratio:1/1) and (min-width:700px){.rc-veu{flex-direction:row;gap:28px}.rc-palco{height:min(92vh,calc(60vw * 16 / 9))}.rc-painel{display:flex}.rc-base{display:none}.rc-veu.sem-video .rc-palco{width:min(560px,50vw)}}';
    document.head.appendChild(st);
  }
  function viaCasa(o) {
    return new Promise(function (fim) {
      estilo(); pausar(true);
      var aqui = location.hostname;
      var outros = VITRINE.filter(function (v) { return v[1] !== cfg.nome && v[3].indexOf(aqui) < 0; });
      var comVideo = outros.filter(function (v) { return v[4]; });
      var mostraCompleto = cfg.completo && Math.random() < 0.3;
      // jogos com vídeo aparecem três vezes mais
      var sorteio = outros.concat(comVideo, comVideo);
      var v = sorteio[Math.floor(Math.random() * sorteio.length)];
      var cor = mostraCompleto ? '#e2a72e' : v[5];
      var titulo = mostraCompleto ? cfg.nome + ' completo' : v[1];
      var frase = mostraCompleto ? 'Sem anúncios, com os prêmios na hora e bônus que só a versão completa tem' + (cfg.preco ? ', por ' + cfg.preco : '') + '.' : v[2] + ' Grátis, no navegador.';
      var link = mostraCompleto ? lojaCompleto() : v[3];
      var chama = mostraCompleto ? 'Ver a versão completa' : 'Jogar ' + v[1];
      var proprio = VITRINE.filter(function (x) { return x[1] === cfg.nome || x[3].indexOf(aqui) >= 0; })[0];
      if (mostraCompleto) { v = proprio || ['', '', '', '', '', '#e2a72e']; cor = v[5]; }
      var midia = v[4]
        ? '<img class="rc-capa" alt="" src="' + esc(VID + v[4] + '.jpg') + '"><video playsinline autoplay preload="auto" poster="' + esc(VID + v[4] + '.jpg') + '" src="' + esc(VID + v[4] + '.mp4') + '"></video>'
        : '<img class="rc-capa" alt="" src="' + esc(IMG + v[0] + '/banner.webp') + '">';
      var botoes = '<a class="rc-b rc-jogar" target="_blank" rel="noopener" href="' + esc(link) + '">' + esc(chama) + '</a>' +
        '<button class="rc-b rc-premio" data-ok disabled>Aguarde ' + CASA_SEG + ' s</button><button class="rc-b rc-sair" data-x>Desistir do prêmio</button>';
      var veu = document.createElement('div'); veu.className = 'rc-veu'; veu.setAttribute('role', 'dialog'); veu.setAttribute('aria-modal', 'true'); veu.setAttribute('aria-label', 'Anúncio do Brasa: ' + titulo);
      veu.style.setProperty('--rc-cor', cor); if (!v[4]) veu.className += ' sem-video';
      veu.innerHTML = '<div class="rc-palco">' + midia +
        '<div class="rc-topo"><span class="rc-chip">Anúncio do Brasa</span><span style="display:flex;gap:6px;align-items:center"><button class="rc-chip rc-som" hidden>Ligar som</button><span class="rc-anel"><span>' + CASA_SEG + '</span></span></span></div>' +
        '</div><div class="rc-base"><div class="rc-texto"><h2>' + esc(titulo) + '</h2><p>' + esc(frase) + '</p></div>' + botoes + '</div>' +
        '<div class="rc-painel"><span class="rc-chip" style="align-self:flex-start">Anúncio do Brasa</span><h2>' + esc(titulo) + '</h2><p>' + esc(frase) + '</p>' + botoes + '</div>';
      var capa = veu.querySelector('.rc-capa'); if (capa) capa.onerror = function () { capa.style.opacity = 0; }; // sem onerror no HTML: a CSP bloqueia
      document.body.appendChild(veu);
      // o vídeo tenta tocar com som (veio de um toque); se o navegador não deixar, toca mudo e oferece o som
      var vid = veu.querySelector('video'), somBt = veu.querySelector('.rc-som');
      if (vid) {
        vid.volume = 0.8;
        vid.onerror = function () { vid.remove(); };
        var p = vid.play();
        if (p && p.catch) p.catch(function () { vid.muted = true; somBt.hidden = false; vid.play().catch(function () { vid.remove(); }); });
        somBt.onclick = function () { vid.muted = false; somBt.hidden = true; vid.play().catch(function () {}); };
      }
      var t0 = Date.now(), oks = veu.querySelectorAll('[data-ok]'), anel = veu.querySelector('.rc-anel'), num = anel.querySelector('span');
      var tic = setInterval(function () {
        var pr = Math.min(1, (Date.now() - t0) / (CASA_SEG * 1000)), falta = Math.ceil(CASA_SEG * (1 - pr));
        anel.style.setProperty('--p', (pr * 100).toFixed(1)); num.textContent = falta;
        oks.forEach(function (b) { b.textContent = pr >= 1 ? (o.botao || 'Pegar o prêmio') : 'Aguarde ' + falta + ' s'; b.disabled = pr < 1; });
        if (pr >= 1) { clearInterval(tic); num.textContent = '✓'; }
      }, 200);
      function fecha(r) { clearInterval(tic); if (vid) { try { vid.pause(); } catch (e) { /* nada */ } } veu.remove(); pausar(false); fim(r); }
      oks.forEach(function (b) { b.onclick = function () { if (!b.disabled) fecha('ok'); }; });
      veu.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { fecha('cancelou'); }; });
    });
  }
  function lojaCompleto() { return LOJA + '#/jogo/' + encodeURIComponent(cfg.completo); }

  // ---------- contagem por dia ----------
  function conta() { var c = {}; try { c = JSON.parse(ler('brasa_rc_' + cfg.jogo)) || {}; } catch (e) { c = {}; } if (c.dia !== hoje()) c = { dia: hoje() }; return c; }

  window.Recompensa = {
    iniciar: function (o) { for (var k in o) cfg[k] = o[k]; if (o.pausar) aoPausar = o.pausar; conferir(); ligarGoogle(); return this; },
    premium: function () { return tem; },
    aoMudar: function (f) { ouvintes.push(f); },
    resta: function (id, limite) { if (tem || !limite) return Infinity; return Math.max(0, limite - (conta()[id] || 0)); },
    // devolve uma promessa: true = deu o prêmio, false = desistiu ou acabou o limite do dia
    assistir: function (o) {
      o = o || {}; var id = o.id || 'premio';
      if (tem) return Promise.resolve(true);
      if (this.resta(id, o.limite) <= 0) return Promise.resolve(false);
      if (abrindo) return abrindo;
      abrindo = viaGoogle(id).then(function (r) { return r === 'sem' ? viaCasa(o) : r; }).then(function (r) {
        abrindo = null;
        if (r !== 'ok') return false;
        var c = conta(); c[id] = (c[id] || 0) + 1; gravar('brasa_rc_' + cfg.jogo, JSON.stringify(c));
        return true;
      }, function () { abrindo = null; return false; });
      return abrindo;
    },
    lojaCompleto: lojaCompleto,
    botaoCompleto: function (onde, texto) {
      if (!cfg.completo || !onde) return null;
      var a = document.createElement('a'); a.className = 'rc-completo'; a.target = '_blank'; a.rel = 'noopener'; a.href = lojaCompleto();
      a.textContent = texto || ('Versão completa: sem anúncios e com bônus');
      a.hidden = tem; ouvintes.push(function (t) { a.hidden = t; });
      onde.appendChild(a); return a;
    }
  };
})();
