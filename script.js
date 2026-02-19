// ═══════════════════════════════════════════════════
//  CONFIGURAÇÕES
// ═══════════════════════════════════════════════════
const ADMIN_USER = "head";
const ADMIN_PASS = "head123";
const DIAS_ESCALA = 30;
const SITE_URL   = window.location.href;

// Funções disponíveis para voluntários
const FUNCOES_DISPONIVEIS = [
  "Captação","Edição","Câmera","Louvor","Recepção",
  "Sonoplastia","Iluminação","Transmissão","Coordenação",
  "Apoio","Oração","Outro"
];

// ═══════════════════════════════════════════════════
//  ESTADO
// ═══════════════════════════════════════════════════
let usuarioLogado = null;
let adminAutenticado = false;
let escalas = [];
let eventoCount = 0;

// ═══════════════════════════════════════════════════
//  STORAGE
// ═══════════════════════════════════════════════════
function salvarEscalas() { localStorage.setItem("oi_escalas", JSON.stringify(escalas)); }
function carregarEscalas() {
  const raw = localStorage.getItem("oi_escalas");
  escalas = raw ? JSON.parse(raw) : [];
  // Verificar expiração automaticamente
  const agora = Date.now();
  escalas.forEach(e => {
    if (e.status === "ativa") {
      const dias = (agora - e.criadoEm) / (1000 * 60 * 60 * 24);
      if (dias >= DIAS_ESCALA) e.status = "arquivada";
    }
  });
  salvarEscalas();
}
function salvarUsuarios(u) { localStorage.setItem("oi_users", JSON.stringify(u)); }
function carregarUsuarios() { return JSON.parse(localStorage.getItem("oi_users") || "{}"); }

// ═══════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
  carregarEscalas();
  const sess = sessionStorage.getItem("oi_usuario");
  if (sess) {
    usuarioLogado = sess;
    document.getElementById("nome-usuario").textContent = sess.toUpperCase();
    mostrarPagina("painel");
  } else {
    mostrarPagina("login");
  }
});

// ═══════════════════════════════════════════════════
//  NAVEGAÇÃO
// ═══════════════════════════════════════════════════
function mostrarPagina(nome) {
  ["login","painel","escala","admin"].forEach(p =>
    document.getElementById("page-"+p).classList.add("hidden")
  );
  document.getElementById("page-"+nome).classList.remove("hidden");
  window.scrollTo(0,0);
}
function irPainel() { mostrarPagina("painel"); }
function irEscala() { renderizarEscala(); mostrarPagina("escala"); }
function irAdmin()  {
  adminAutenticado = false;
  document.getElementById("admin-auth").classList.remove("hidden");
  document.getElementById("admin-dashboard").classList.add("hidden");
  document.getElementById("auth-err").classList.add("hidden");
  document.getElementById("a-user").value = "";
  document.getElementById("a-pass").value = "";
  mostrarPagina("admin");
}

// ═══════════════════════════════════════════════════
//  AUTH USUÁRIO
// ═══════════════════════════════════════════════════
function fazerLogin() {
  const user = document.getElementById("l-user").value.trim();
  const pass = document.getElementById("l-pass").value;
  const errEl = document.getElementById("login-err");

  if (!user || !pass) { mostrarToast("Preencha usuário e senha."); return; }

  const usuarios = carregarUsuarios();
  // Permite qualquer usuário cadastrado, OU login rápido demo se não houver conta
  if (usuarios[user] && usuarios[user] === pass) {
    errEl.classList.add("hidden");
    iniciarSessao(user);
  } else if (!usuarios[user] && Object.keys(usuarios).length === 0 && pass === "1234") {
    errEl.classList.add("hidden");
    iniciarSessao(user);
  } else {
    errEl.classList.remove("hidden");
  }
}

function iniciarSessao(user) {
  usuarioLogado = user;
  sessionStorage.setItem("oi_usuario", user);
  document.getElementById("nome-usuario").textContent = user.toUpperCase();
  document.getElementById("l-pass").value = "";
  document.getElementById("l-user").value = "";
  mostrarPagina("painel");
  mostrarToast("Bem-vindo(a), " + user + "! 👋");
}

function fazerLogout() {
  sessionStorage.removeItem("oi_usuario");
  usuarioLogado = null;
  mostrarPagina("login");
  mostrarToast("Até logo! 👋");
}

// ═══════════════════════════════════════════════════
//  CADASTRO
// ═══════════════════════════════════════════════════
function abrirCadastro() { abrirModal("modal-cadastro"); }

function cadastrar() {
  const nome = document.getElementById("c-nome").value.trim();
  const user = document.getElementById("c-user").value.trim().toLowerCase();
  const pass = document.getElementById("c-pass").value;
  if (!nome || !user || !pass) { mostrarToast("Preencha todos os campos."); return; }
  if (pass.length < 4) { mostrarToast("Senha muito curta (mín. 4 caracteres)."); return; }
  if (user === ADMIN_USER) { mostrarToast("Esse usuário é reservado."); return; }

  const usuarios = carregarUsuarios();
  if (usuarios[user]) { mostrarToast("Usuário já cadastrado."); return; }

  usuarios[user] = pass;
  salvarUsuarios(usuarios);
  fecharModal("modal-cadastro");
  mostrarToast("Conta criada! ✅ Faça login.");
  document.getElementById("l-user").value = user;
  document.getElementById("c-nome").value = "";
  document.getElementById("c-user").value = "";
  document.getElementById("c-pass").value = "";
}

// ═══════════════════════════════════════════════════
//  AUTH ADMIN
// ═══════════════════════════════════════════════════
function autenticarAdmin() {
  const u = document.getElementById("a-user").value.trim();
  const p = document.getElementById("a-pass").value;
  const errEl = document.getElementById("auth-err");

  if (u === ADMIN_USER && p === ADMIN_PASS) {
    errEl.classList.add("hidden");
    adminAutenticado = true;
    document.getElementById("admin-auth").classList.add("hidden");
    document.getElementById("admin-dashboard").classList.remove("hidden");
    document.getElementById("a-pass").value = "";
    mudarAba("nova");
    inicializarForm();
  } else {
    errEl.classList.remove("hidden");
    document.getElementById("a-pass").value = "";
  }
}

function sairAdmin() {
  adminAutenticado = false;
  irPainel();
}

// ═══════════════════════════════════════════════════
//  ABAS ADMIN
// ═══════════════════════════════════════════════════
function mudarAba(aba) {
  ["nova","lista"].forEach(a => {
    document.getElementById("tab-"+a).classList.remove("active");
    document.getElementById("painel-"+a).classList.add("hidden");
  });
  document.getElementById("tab-"+aba).classList.add("active");
  document.getElementById("painel-"+aba).classList.remove("hidden");
  if (aba === "lista") renderizarListaAdmin();
}

// ═══════════════════════════════════════════════════
//  FORMULÁRIO DE ESCALA (eventos dinâmicos)
// ═══════════════════════════════════════════════════
function inicializarForm() {
  eventoCount = 0;
  document.getElementById("eventos-container").innerHTML = "";
  document.getElementById("f-titulo").value = "";
  document.getElementById("f-time").value = "";
  adicionarEvento();
}

function adicionarEvento(dados) {
  eventoCount++;
  const id = "ev-" + eventoCount;
  const container = document.getElementById("eventos-container");

  const div = document.createElement("div");
  div.className = "evento-bloco";
  div.id = id;
  div.innerHTML = `
    <div class="evento-bloco-header">
      <span class="ev-bloco-num">EVENTO ${eventoCount}</span>
      <button class="btn-rm" onclick="removerEvento('${id}')" title="Remover evento">✕</button>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Data do Evento</label>
        <input type="date" class="ev-data" value="${dados?.data||''}">
      </div>
      <div class="form-group">
        <label>Nome do Evento</label>
        <input type="text" class="ev-nome" placeholder="Ex: Culto Domingo" value="${dados?.nome||''}">
      </div>
    </div>
    <div class="form-group" style="margin-bottom:12px">
      <label>Horário</label>
      <input type="text" class="ev-horario" placeholder="Ex: 9h00 – 12h00" value="${dados?.horario||''}">
    </div>
    <div class="section-label" style="margin-top:16px">VOLUNTÁRIOS</div>
    <div class="voluntarios-lista" id="vols-${id}"></div>
    <button class="btn-add-vol" onclick="adicionarVoluntario('${id}')">
      <svg width="13" height="13" fill="currentColor" viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
      Adicionar voluntário
    </button>
  `;
  container.appendChild(div);

  // Preencher voluntários se houver dados
  if (dados?.voluntarios?.length) {
    dados.voluntarios.forEach(v => adicionarVoluntario(id, v));
  } else {
    adicionarVoluntario(id);
  }
}

function adicionarVoluntario(eventoId, dados) {
  const lista = document.getElementById("vols-"+eventoId);
  const linha = document.createElement("div");
  linha.className = "vol-linha";

  const opcoesFunc = FUNCOES_DISPONIVEIS.map(f =>
    `<option value="${f}" ${dados?.funcao===f?'selected':''}>${f}</option>`
  ).join('');

  linha.innerHTML = `
    <select>${opcoesFunc}</select>
    <input type="text" placeholder="Nome do voluntário" value="${dados?.nome||''}">
    <button class="btn-rm" onclick="this.parentElement.remove()" title="Remover">✕</button>
  `;
  lista.appendChild(linha);
}

function removerEvento(id) {
  const el = document.getElementById(id);
  if (document.querySelectorAll(".evento-bloco").length <= 1) {
    mostrarToast("A escala precisa de pelo menos 1 evento."); return;
  }
  el.remove();
}

function limparForm() { inicializarForm(); mostrarToast("Formulário limpo."); }

// ═══════════════════════════════════════════════════
//  PUBLICAR ESCALA
// ═══════════════════════════════════════════════════
function publicarEscala() {
  const titulo = document.getElementById("f-titulo").value.trim();
  const time   = document.getElementById("f-time").value.trim();

  if (!titulo) { mostrarToast("Informe o título da escala."); return; }

  const eventosBlocos = document.querySelectorAll(".evento-bloco");
  const eventos = [];

  let valido = true;
  eventosBlocos.forEach(bloco => {
    const data    = bloco.querySelector(".ev-data").value;
    const nome    = bloco.querySelector(".ev-nome").value.trim();
    const horario = bloco.querySelector(".ev-horario").value.trim();
    if (!nome) { valido = false; return; }

    const voluntarios = [];
    bloco.querySelectorAll(".vol-linha").forEach(linha => {
      const func  = linha.querySelector("select").value;
      const nomeV = linha.querySelector("input").value.trim();
      if (nomeV) voluntarios.push({ funcao: func, nome: nomeV });
    });

    eventos.push({ data, nome, horario, voluntarios });
  });

  if (!valido) { mostrarToast("Preencha o nome de todos os eventos."); return; }
  if (eventos.length === 0) { mostrarToast("Adicione pelo menos um evento."); return; }

  const novaEscala = {
    id: "escala_" + Date.now(),
    titulo: titulo.toUpperCase(),
    time: time.toUpperCase(),
    eventos,
    status: "ativa",
    criadoEm: Date.now(),
    publicadoEm: new Date().toLocaleString("pt-BR"),
    expiraEm: Date.now() + (DIAS_ESCALA * 24 * 60 * 60 * 1000)
  };

  carregarEscalas();
  escalas.unshift(novaEscala);
  salvarEscalas();

  mostrarToast("✅ Escala publicada com sucesso!");
  inicializarForm();
}

// ═══════════════════════════════════════════════════
//  RENDERIZAR ESCALA (visualização voluntário)
// ═══════════════════════════════════════════════════
function renderizarEscala() {
  carregarEscalas();
  const escalaAtiva = escalas.find(e => e.status === "ativa");

  const vazia   = document.getElementById("esc-vazia");
  const listEl  = document.getElementById("esc-list");
  const metaEl  = document.getElementById("esc-meta");
  const actEl   = document.getElementById("esc-actions");
  const subLbl  = document.getElementById("esc-sub-label");
  const metaTxt = document.getElementById("esc-meta-txt");
  const expiraTxt = document.getElementById("esc-expira-txt").querySelector("span");
  const statusBadge = document.getElementById("esc-status-badge");

  if (!escalaAtiva) {
    vazia.classList.remove("hidden");
    listEl.classList.add("hidden");
    metaEl.classList.add("hidden");
    actEl.classList.add("hidden");
    subLbl.textContent = "—";
    return;
  }

  vazia.classList.add("hidden");
  listEl.classList.remove("hidden");
  metaEl.classList.remove("hidden");
  actEl.classList.remove("hidden");

  subLbl.textContent = escalaAtiva.time || escalaAtiva.titulo;
  metaTxt.textContent = "Publicado em: " + escalaAtiva.publicadoEm;

  const diasRestantes = Math.ceil((escalaAtiva.expiraEm - Date.now()) / (1000*60*60*24));
  expiraTxt.textContent = diasRestantes > 0
    ? `Expira em ${diasRestantes} dia(s)`
    : "Expirada";

  statusBadge.innerHTML = `<span class="status-badge ativa">ATIVA</span>`;

  // Renderizar eventos
  listEl.innerHTML = "";
  escalaAtiva.eventos.forEach(ev => {
    const card = document.createElement("div");
    card.className = "evento-card";

    // Formatar data
    let dataHtml = `<div class="ev-dia-num">—</div>`;
    if (ev.data) {
      const d = new Date(ev.data + "T12:00:00");
      const diasSem = ["DOM","SEG","TER","QUA","QUI","SEX","SÁB"];
      const meses = ["JAN","FEV","MAR","ABR","MAI","JUN","JUL","AGO","SET","OUT","NOV","DEZ"];
      dataHtml = `
        <div class="ev-dia-semana">${diasSem[d.getDay()]}</div>
        <div class="ev-dia-num">${String(d.getDate()).padStart(2,'0')}</div>
        <div class="ev-mes">${meses[d.getMonth()]}</div>
      `;
    }

    const funcoesHtml = ev.voluntarios?.length
      ? ev.voluntarios.map(v => `
          <div class="funcao-linha">
            <span class="funcao-tag">${v.funcao}</span>
            <div class="funcao-sep"></div>
            <span class="funcao-nome">${v.nome}</span>
          </div>
        `).join('')
      : `<div style="color:var(--muted);font-size:13px">Nenhum voluntário cadastrado.</div>`;

    card.innerHTML = `
      <div class="evento-header">
        <div class="evento-data-col">${dataHtml}</div>
        <div class="evento-info">
          <div class="evento-nome">${ev.nome}</div>
          ${ev.horario ? `<div class="evento-horario">🕐 ${ev.horario}</div>` : ''}
        </div>
      </div>
      <div class="evento-body">
        <div class="funcoes-grupo">${funcoesHtml}</div>
      </div>
    `;
    listEl.appendChild(card);
  });
}

// ═══════════════════════════════════════════════════
//  RENDERIZAR LISTA ADMIN
// ═══════════════════════════════════════════════════
function renderizarListaAdmin() {
  carregarEscalas();
  const el = document.getElementById("admin-escalas-list");

  if (!escalas.length) {
    el.innerHTML = `<div style="color:var(--muted);font-size:14px;padding:20px 0">Nenhuma escala salva ainda.</div>`;
    return;
  }

  el.innerHTML = escalas.map(e => {
    const diasRestantes = Math.ceil((e.expiraEm - Date.now()) / (1000*60*60*24));
    const statusClass = e.status === "ativa" ? "ativa" : "arquivada";
    const statusTxt = e.status === "ativa" ? "ATIVA" : "ARQUIVADA";
    return `
      <div class="escala-admin-card">
        <div class="escala-admin-info">
          <div class="eac-title">${e.titulo}${e.time ? ' — ' + e.time : ''}</div>
          <div class="eac-meta">
            Publicada em: ${e.publicadoEm} &nbsp;·&nbsp;
            ${e.status==='ativa' ? `Expira em ${diasRestantes} dia(s)` : 'Expirada'} &nbsp;·&nbsp;
            ${e.eventos?.length || 0} evento(s)
          </div>
        </div>
        <span class="status-badge ${statusClass}">${statusTxt}</span>
        <div class="escala-admin-actions">
          ${e.status==='ativa'
            ? `<button class="btn-sm" onclick="editarEscala('${e.id}')">Editar</button>
               <button class="btn-sm" onclick="arquivarEscala('${e.id}')">Arquivar</button>`
            : `<button class="btn-sm" onclick="reativarEscala('${e.id}')">Reativar</button>`}
          <button class="btn-sm danger" onclick="excluirEscala('${e.id}')">Excluir</button>
        </div>
      </div>
    `;
  }).join('');
}

function arquivarEscala(id) {
  const e = escalas.find(x => x.id === id);
  if (!e) return;
  e.status = "arquivada";
  salvarEscalas();
  renderizarListaAdmin();
  mostrarToast("Escala arquivada.");
}

function reativarEscala(id) {
  const e = escalas.find(x => x.id === id);
  if (!e) return;
  // Arquivar as outras ativas primeiro
  escalas.forEach(x => { if (x.id !== id) x.status = "arquivada"; });
  e.status = "ativa";
  e.expiraEm = Date.now() + (DIAS_ESCALA * 24 * 60 * 60 * 1000);
  salvarEscalas();
  renderizarListaAdmin();
  mostrarToast("Escala reativada! ✅");
}

function excluirEscala(id) {
  if (!confirm("Excluir esta escala permanentemente?")) return;
  escalas = escalas.filter(x => x.id !== id);
  salvarEscalas();
  renderizarListaAdmin();
  mostrarToast("Escala excluída.");
}

function editarEscala(id) {
  const e = escalas.find(x => x.id === id);
  if (!e) return;

  mudarAba("nova");
  eventoCount = 0;
  document.getElementById("eventos-container").innerHTML = "";
  document.getElementById("f-titulo").value = e.titulo;
  document.getElementById("f-time").value   = e.time;

  e.eventos.forEach(ev => adicionarEvento(ev));

  // Marcar para edição
  document.querySelector(".btn-publicar").setAttribute("data-edit-id", id);
  document.querySelector(".btn-publicar").innerHTML = `
    <svg width="18" height="18" fill="white" viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
    SALVAR EDIÇÃO
  `;
  mostrarToast("Edite os campos e clique em SALVAR EDIÇÃO.");
}

// Sobrescreve o publicarEscala para suportar edição
const _publicarOriginal = publicarEscala;
window.publicarEscala = function() {
  const btnPublicar = document.querySelector(".btn-publicar");
  const editId = btnPublicar?.getAttribute("data-edit-id");

  const titulo = document.getElementById("f-titulo").value.trim();
  const time   = document.getElementById("f-time").value.trim();
  if (!titulo) { mostrarToast("Informe o título da escala."); return; }

  const eventosBlocos = document.querySelectorAll(".evento-bloco");
  const eventos = [];
  let valido = true;
  eventosBlocos.forEach(bloco => {
    const data    = bloco.querySelector(".ev-data").value;
    const nome    = bloco.querySelector(".ev-nome").value.trim();
    const horario = bloco.querySelector(".ev-horario").value.trim();
    if (!nome) { valido = false; return; }
    const voluntarios = [];
    bloco.querySelectorAll(".vol-linha").forEach(linha => {
      const func  = linha.querySelector("select").value;
      const nomeV = linha.querySelector("input").value.trim();
      if (nomeV) voluntarios.push({ funcao: func, nome: nomeV });
    });
    eventos.push({ data, nome, horario, voluntarios });
  });
  if (!valido) { mostrarToast("Preencha o nome de todos os eventos."); return; }

  carregarEscalas();

  if (editId) {
    const idx = escalas.findIndex(x => x.id === editId);
    if (idx !== -1) {
      escalas[idx] = { ...escalas[idx], titulo: titulo.toUpperCase(), time: time.toUpperCase(), eventos, publicadoEm: new Date().toLocaleString("pt-BR") };
    }
    btnPublicar.removeAttribute("data-edit-id");
    btnPublicar.innerHTML = `<svg width="18" height="18" fill="white" viewBox="0 0 24 24"><path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z"/></svg> PUBLICAR ESCALA`;
    mostrarToast("✅ Escala atualizada!");
  } else {
    const novaEscala = {
      id: "escala_" + Date.now(),
      titulo: titulo.toUpperCase(),
      time: time.toUpperCase(),
      eventos,
      status: "ativa",
      criadoEm: Date.now(),
      publicadoEm: new Date().toLocaleString("pt-BR"),
      expiraEm: Date.now() + (DIAS_ESCALA * 24 * 60 * 60 * 1000)
    };
    escalas.unshift(novaEscala);
    mostrarToast("✅ Escala publicada com sucesso!");
  }

  salvarEscalas();
  inicializarForm();
};

// ═══════════════════════════════════════════════════
//  NOTIFICAÇÃO / WHATSAPP
// ═══════════════════════════════════════════════════
function abrirNotify() {
  carregarEscalas();
  const ea = escalas.find(e => e.status === "ativa");
  if (!ea) { mostrarToast("Nenhuma escala ativa."); return; }

  const msg = `📋 *${ea.titulo}${ea.time ? ' – ' + ea.time : ''}*\n\nOlá, equipe! ✨\nA escala foi atualizada. Acesse o link abaixo para conferir:\n\n🔗 ${SITE_URL}\n\n_Publicado em: ${ea.publicadoEm}_`;
  document.getElementById("notify-msg-text").textContent = msg;
  abrirModal("modal-notify");
}

function copiarMsg() {
  const txt = document.getElementById("notify-msg-text").textContent;
  navigator.clipboard.writeText(txt).then(() => {
    mostrarToast("Mensagem copiada! 📋");
    fecharModal("modal-notify");
  }).catch(() => {
    mostrarToast("Erro ao copiar. Selecione o texto manualmente.");
  });
}

function enviarWpp() {
  const txt = document.getElementById("notify-msg-text").textContent;
  const encoded = encodeURIComponent(txt);
  window.open("https://api.whatsapp.com/send?text=" + encoded, "_blank");
}

// ═══════════════════════════════════════════════════
//  UTILITÁRIOS UI
// ═══════════════════════════════════════════════════
function abrirModal(id)  { document.getElementById(id).classList.remove("hidden"); }
function fecharModal(id) { document.getElementById(id).classList.add("hidden"); }

// Fechar modal clicando no overlay
document.querySelectorAll(".modal-overlay").forEach(overlay => {
  overlay.addEventListener("click", e => {
    if (e.target === overlay) overlay.classList.add("hidden");
  });
});

let toastTimer;
function mostrarToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}