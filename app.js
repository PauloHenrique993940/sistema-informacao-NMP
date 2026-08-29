/**
 * PAINEL OPERACIONAL — APP.JS
 * Lógica de gerenciamento de estado, renderização e automação de datas.
 */

const state = {
  logged: false,
  user: "Administrador",
  view: "dashboard",
  processes: [
    {
      id: "1001",
      name: "Expansão de TI",
      title: "Aquisição de equipamentos de rede",
      responsible: "Equipe A",
      startDate: "2026-08-01",
      deadline: "2026-08-12",
      status: "Em andamento",
      priority: "Alta",
      notes: "Aguardando cotação final.",
    },
    {
      id: "1002",
      name: "Infraestrutura",
      title: "Manutenção de servidores",
      responsible: "Equipe B",
      startDate: "2026-08-03",
      deadline: "2026-08-05",
      status: "Atrasado",
      priority: "Urgente",
      notes: "Peça de reposição retida na alfândega.",
    },
    {
      id: "1003",
      name: "Suprimentos",
      title: "Material de escritório",
      responsible: "Equipe C",
      startDate: "2026-08-05",
      deadline: "2026-08-18",
      status: "Pendente",
      priority: "Média",
      notes: "",
    },
    {
      id: "1004",
      name: "Manutenção",
      title: "Ar condicionado central",
      responsible: "Equipe A",
      startDate: "2026-07-28",
      deadline: "2026-08-09",
      status: "Concluído",
      priority: "Baixa",
      notes: "Serviço realizado com sucesso.",
    },
    {
      id: "1005",
      name: "Segurança",
      title: "Novas câmeras de monitoramento",
      responsible: "Equipe D",
      startDate: "2026-08-07",
      deadline: "2026-08-15",
      status: "Em análise",
      priority: "Alta",
      notes: "Verificando pontos de instalação.",
    },
  ],
  materials: [
    {
      id: 1,
      code: "EQ-001",
      name: "Roteador Cisco",
      process: "1001",
      qty: 10,
      supplier: "Tech Solutions",
      date: "2026-08-08",
      received: false,
      receivedDate: "",
      notes: "",
    },
    {
      id: 2,
      code: "SRV-05",
      name: "HD SSD 2TB",
      process: "1002",
      qty: 5,
      supplier: "Data Center Parts",
      date: "2026-08-05",
      received: false,
      receivedDate: "",
      notes: "",
    },
    {
      id: 3,
      code: "SUP-22",
      name: "Papel A4 Resma",
      process: "1003",
      qty: 50,
      supplier: "Papelaria Central",
      date: "2026-08-12",
      received: false,
      receivedDate: "",
      notes: "",
    },
    {
      id: 4,
      code: "MNT-09",
      name: "Filtro de Ar",
      process: "1004",
      qty: 4,
      supplier: "Air Cool",
      date: "2026-08-07",
      received: true,
      receivedDate: "2026-08-07",
      notes: "Entregue na portaria B.",
    },
    {
      id: 5,
      code: "CAM-10",
      name: "Câmera IP 4K",
      process: "1005",
      qty: 15,
      supplier: "Safe Vision",
      date: "2026-08-15",
      received: false,
      receivedDate: "",
      notes: "",
    },
    {
      id: 6,
    code: "EQ-002",
    name: "Switch 24 portas",
    processes:"50000",
    qty: 10,
    supplier: "Tech Solutions",
    date: "2026-08-10",
    received: false,
    receivedDate: "",
    notes: "Entrega prevista para o dia 10/08, mas pode haver atraso devido a problemas logísticos.",
    }
  ],
  infos: [
    {
      id: 1,
      title: "Alteração de previsão",
      category: "Entrega",
      priority: "Alta",
      text: "O fornecedor Tech Solutions informou um atraso na remessa do processo 1001 devido a problemas logísticos.",
      date: "08/08/2026",
    },
    {
      id: 2,
      title: "Nova Política de Compras",
      category: "Administrativo",
      priority: "Média",
      text: "A partir de amanhã, todas as ordens de serviço acima de R$ 5.000 exigem aprovação tripla.",
      date: "08/08/2026",
    },
  ],
  history: [
    {
      date: "08/08/2026 15:42",
      user: "Administrador",
      action: "Consulta",
      detail: "Dashboard operacional visualizado",
    },
    {
      date: "08/08/2026 14:18",
      user: "Administrador",
      action: "Recebimento",
      detail: "Material 'Filtro de Ar' marcado como recebido",
    },
  ],
  charts: {},
};

const content = document.getElementById("content");
const title = document.getElementById("pageTitle");
const toast = document.getElementById("toast");

function today() {
  return new Date("2026-08-08T12:00:00");
}
function fmtDate(v) {
  if (!v) return "-";
  return new Date(v + "T12:00:00").toLocaleDateString("pt-BR");
}
function daysDiff(date) {
  return Math.ceil((new Date(date + "T12:00:00") - today()) / 86400000);
}

function save() {
  localStorage.setItem(
    "painel_data",
    JSON.stringify({
      processes: state.processes,
      materials: state.materials,
      infos: state.infos,
      history: state.history,
    }),
  );
}
function load() {
  const d = localStorage.getItem("painel_data");
  if (d) {
    Object.assign(state, JSON.parse(d));
  }
}
load();

function materialStatus(m) {
  if (m.received)
    return {
      label: "Recebido",
      cls: "green",
      msg: `Recebido em ${fmtDate(m.receivedDate)}`,
    };
  const d = daysDiff(m.date);
  if (d === 0)
    return {
      label: "Chega hoje",
      cls: "yellow",
      msg: "Entrega prevista para hoje",
    };
  if (d < 0)
    return {
      label: "Atrasado",
      cls: "red",
      msg: `Atrasado há ${Math.abs(d)} dia${Math.abs(d) > 1 ? "s" : ""}`,
    };
  return {
    label: "Previsto",
    cls: "blue",
    msg: `Chegada em ${d} dia${d > 1 ? "s" : ""}`,
  };
}

function processStatus(p) {
  const statusCls = {
    Concluído: "green",
    Atrasado: "red",
    "Em andamento": "blue",
    "Em análise": "purple",
    Pendente: "gray",
  };
  return { label: p.status, cls: statusCls[p.status] || "gray" };
}

function counts() {
  const ps = state.processes,
    ms = state.materials;
  const pc = (s) => ps.filter((p) => p.status === s).length;
  return {
    totalP: ps.length,
    andamento: pc("Em andamento"),
    concluido: pc("Concluído"),
    atrasadosP: pc("Atrasado"),
    pendentes: pc("Pendente"),
    analise: pc("Em análise"),
    totalM: ms.length,
    hoje: ms.filter((m) => !m.received && daysDiff(m.date) === 0).length,
    atrasadosM: ms.filter((m) => !m.received && daysDiff(m.date) < 0).length,
    recebidos: ms.filter((m) => m.received).length,
    previstos: ms.filter((m) => !m.received && daysDiff(m.date) > 0).length,
  };
}

function badge(s) {
  return `<span class="badge ${s.cls}">${s.label}</span>`;
}
function metric(label, value, meta, icon = "•", colorClass = "") {
  return `<div class="card metric ${colorClass}"><div class="metric-icon">${icon}</div><div class="label">${label}</div><div class="value">${value}</div><div class="meta">${meta}</div></div>`;
}
function toastMsg(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}
function adminOnly() {
  if (!state.logged) {
    toastMsg("Faça login para realizar esta ação.");
    openLogin();
    return false;
  }
  return true;
}

function dashboard() {
  const c = counts();
  return `
  <div class="grid cards">
    ${metric("Processos", c.totalP, `${c.andamento} em andamento`, "P", "blue-bg")}
    ${metric("Concluídos", c.concluido, `${Math.round((c.concluido / Math.max(c.totalP, 1)) * 100)}% do total`, "✓", "green-bg")}
    ${metric("Atrasados", c.atrasadosP + c.atrasadosM, "Exigem atenção", "!", "red-bg")}
    ${metric("Chegam hoje", c.hoje, "Materiais previstos", "◷", "gold-bg")}
  </div>
  <div class="grid cards" style="margin-top:16px">
    ${metric("Pendentes", c.pendentes, "Aguardando início", "○", "gray-bg")}
    ${metric("Em análise", c.analise, "Verificando requisitos", "◈", "purple-bg")}
    ${metric("Previstos", c.previstos, "Próximas entregas", "→", "blue-light-bg")}
    ${metric("Recebidos", c.recebidos, "Total concluído", "✓", "green-light-bg")}
  </div>
  <div class="section-head"><div><h2>Alertas Críticos</h2><p>Identificados automaticamente pelo sistema.</p></div></div>
  <div class="card">${alerts()}</div>
  <div class="grid two">
    <div class="card chart-card"><div class="section-head" style="margin-top:0"><div><h2>Status dos Processos</h2><p>Distribuição operacional</p></div></div><div class="chart-wrap"><canvas id="statusChart"></canvas></div></div>
    <div class="card chart-card"><div class="section-head" style="margin-top:0"><div><h2>Materiais por Situação</h2><p>Controle de estoque e fluxo</p></div></div><div class="chart-wrap"><canvas id="materialChart"></canvas></div></div>
  </div>
  <div class="section-head"><div><h2>Próximas Entregas</h2><p>Materiais com chegada prevista para breve.</p></div><button class="small-btn" onclick="navigate('materiais')">Ver todos</button></div>
  <div class="card table-card">${materialsTable(false, 5)}</div>`;
}

function alerts() {
  const a = [];
  state.materials.forEach((m) => {
    const s = materialStatus(m);
    if (s.cls === "red")
      a.push(
        `<div class="alert red"><div class="alert-icon">!</div><div><strong>Entrega atrasada</strong><span>${m.name} • Processo #${m.process} • ${s.msg}</span></div></div>`,
      );
    if (s.cls === "yellow")
      a.push(
        `<div class="alert yellow"><div class="alert-icon">◷</div><div><strong>Chega hoje</strong><span>${m.name} • Processo #${m.process} • ${s.msg}</span></div></div>`,
      );
  });
  if (!a.length)
    a.push(
      `<div class="alert green"><div class="alert-icon">✓</div><div><strong>Tudo sob controle</strong><span>Não há alertas críticos no momento.</span></div></div>`,
    );
  return `<div class="alerts">${a.join("")}</div>`;
}

function processes() {
  return `<div class="toolbar-line"><div><div class="muted">${state.processes.length} processos cadastrados</div></div>${state.logged ? `<button class="primary" onclick="openProcess()">+ Novo processo</button>` : ""}</div>
 <div class="card table-card"><div class="table-toolbar"><input class="search" id="processSearch" placeholder="Pesquisar..." oninput="filterProcesses()"><select class="select" id="processFilter" onchange="filterProcesses()"><option value="">Todos os status</option><option>Em andamento</option><option>Em análise</option><option>Pendente</option><option>Concluído</option><option>Atrasado</option></select></div><div class="table-scroll"><table><thead><tr><th>Processo</th><th>Nome / Descrição</th><th>Responsável</th><th>Prazo</th><th>Status</th><th>Prioridade</th><th>Ações</th></tr></thead><tbody id="processRows">${processRows(state.processes)}</tbody></table></div></div>`;
}

function processRows(arr) {
  return arr
    .map(
      (p) => `<tr>
    <td><b>#${p.id}</b></td>
    <td><div style="font-weight:700">${p.name}</div><div class="muted" style="font-size:10px">${p.title}</div></td>
    <td>${p.responsible}</td>
    <td>${fmtDate(p.deadline)}</td>
    <td>${badge(processStatus(p))}</td>
    <td>${badge({ label: p.priority, cls: p.priority === "Urgente" ? "red" : p.priority === "Alta" ? "yellow" : "gray" })}</td>
    <td>${state.logged ? `<div class="actions"><button class="small-btn" onclick="openProcess('${p.id}')">Editar</button><button class="small-btn danger" onclick="deleteProcess('${p.id}')">Excluir</button></div>` : `<button class="small-btn" onclick="viewProcess('${p.id}')">Detalhes</button>`}</td>
  </tr>`,
    )
    .join("");
}

function filterProcesses() {
  const q = (
    document.getElementById("processSearch")?.value || ""
  ).toLowerCase();
  const f = document.getElementById("processFilter")?.value || "";
  const arr = state.processes.filter(
    (p) =>
      (p.id + p.name + p.title + p.responsible).toLowerCase().includes(q) &&
      (!f || p.status === f),
  );
  document.getElementById("processRows").innerHTML = processRows(arr);
}

function materialsTable(withActions = true, limit = null) {
  let arr = [...state.materials].sort((a, b) => a.date.localeCompare(b.date));
  if (limit) arr = arr.slice(0, limit);
  return `<div class="table-scroll"><table><thead><tr><th>Código</th><th>Material</th><th>Processo</th><th>Qtd.</th><th>Fornecedor</th><th>Previsão</th><th>Situação</th><th>Ações</th></tr></thead><tbody>${arr
    .map(
      (m) => `<tr>
   <td><b>${m.code}</b></td>
   <td>${m.name}</td>
   <td>#${m.process}</td>
   <td>${m.qty}</td>
   <td>${m.supplier}</td>
   <td>${fmtDate(m.date)}</td>
   <td>${badge(materialStatus(m))}</td>
   <td>${state.logged ? `<div class="actions"><button class="small-btn" onclick="openMaterial(${m.id})">Editar</button><button class="small-btn danger" onclick="deleteMaterial(${m.id})">Excluir</button></div>` : `<button class="small-btn" onclick="viewMaterial(${m.id})">Ver</button>`}</td>
 </tr>`,
    )
    .join("")}</tbody></table></div>`;
}

function materiais() {
  return `<div class="toolbar-line"><div class="muted">${state.materials.length} materiais cadastrados</div>${state.logged ? `<button class="primary" onclick="openMaterial()">+ Novo material</button>` : ""}</div>
 <div class="card table-card"><div class="table-toolbar"><input class="search" id="materialSearch" placeholder="Pesquisar..." oninput="filterMaterials()"><select class="select" id="materialFilter" onchange="filterMaterials()"><option value="">Todas situações</option><option>Previsto</option><option>Chega hoje</option><option>Atrasado</option><option>Recebido</option></select></div><div id="materialList">${materialsTable()}</div></div>`;
}

function filterMaterials() {
  const q = (
    document.getElementById("materialSearch")?.value || ""
  ).toLowerCase();
  const f = document.getElementById("materialFilter")?.value || "";
  const arr = state.materials
    .filter((m) =>
      (m.name + m.code + m.supplier + m.process).toLowerCase().includes(q),
    )
    .filter((m) => !f || materialStatus(m).label.startsWith(f));
  document.getElementById("materialList").innerHTML = materialsTableFrom(arr);
}
function materialsTableFrom(arr) {
  return `<div class="table-scroll"><table><thead><tr><th>Código</th><th>Material</th><th>Processo</th><th>Qtd.</th><th>Fornecedor</th><th>Previsão</th><th>Situação</th><th>Ações</th></tr></thead><tbody>${arr.map((m) => `<tr><td><b>${m.code}</b></td><td>${m.name}</td><td>#${m.process}</td><td>${m.qty}</td><td>${m.supplier}</td><td>${fmtDate(m.date)}</td><td>${badge(materialStatus(m))}</td><td>${state.logged ? "Ações" : "Consulta"}</td></tr>`).join("")}</tbody></table></div>`;
}

function entregas() {
  return `<div class="grid cards">${metric("Hoje", state.materials.filter((m) => !m.received && daysDiff(m.date) === 0).length, "Chegadas previstas", "◷")}${metric("Próximas", state.materials.filter((m) => !m.received && daysDiff(m.date) > 0).length, "No futuro", "→")}${metric("Atrasadas", state.materials.filter((m) => !m.received && daysDiff(m.date) < 0).length, "Não recebidas", "!")}${metric("Recebidas", state.materials.filter((m) => m.received).length, "Concluídas", "✓")}</div>
 <div class="section-head"><div><h2>Agenda de Entregas</h2><p>Cronograma automático baseado nas datas previstas.</p></div></div>
 <div class="card table-card">${materialsTable()}</div>`;
}

function analises() {
  return `
 <div class="grid two">
  <div class="card chart-card"><div class="section-head" style="margin-top:0"><h2>Status dos Processos</h2></div><div class="chart-wrap"><canvas id="aStatus"></canvas></div></div>
  <div class="card chart-card"><div class="section-head" style="margin-top:0"><h2>Materiais por Status</h2></div><div class="chart-wrap"><canvas id="aMaterials"></canvas></div></div>
  <div class="card chart-card"><div class="section-head" style="margin-top:0"><h2>Processos por Responsável</h2></div><div class="chart-wrap"><canvas id="aResponsible"></canvas></div></div>
  <div class="card chart-card"><div class="section-head" style="margin-top:0"><h2>Materiais por Fornecedor</h2></div><div class="chart-wrap"><canvas id="aSupplier"></canvas></div></div>
 </div>
 <div class="section-head"><div><h2>Indicadores de Eficiência</h2><p>Calculados sobre os dados reais.</p></div></div>
 <div class="grid cards">${metric("Taxa de Conclusão", `${Math.round((counts().concluido / Math.max(counts().totalP, 1)) * 100)}%`, "Processos finalizados", "%")}${metric("Taxa de Recebimento", `${Math.round((counts().recebidos / Math.max(counts().totalM, 1)) * 100)}%`, "Entregas concluídas", "%")}${metric("Índice de Atraso", `${Math.round((counts().atrasadosM / Math.max(counts().totalM, 1)) * 100)}%`, "Atenção necessária", "!")}${metric("Volume Total", counts().totalP + counts().totalM, "Itens monitorados", "#")}</div>`;
}

function informacoes() {
  return `<div class="toolbar-line"><div class="muted">${state.infos.length} informações importantes</div>${state.logged ? `<button class="primary" onclick="openInfo()">+ Nova informação</button>` : ""}</div>
 <div class="page-grid">${state.infos.map((i) => `<div class="info-card ${i.priority === "Alta" ? "red" : i.priority === "Média" ? "yellow" : "gray"}"><div style="display:flex;justify-content:space-between;gap:10px">${badge({ label: i.priority, cls: i.priority === "Alta" ? "red" : i.priority === "Média" ? "yellow" : "gray" })}<span class="muted">${i.date}</span></div><h3 style="margin-top:10px">${i.title}</h3><p>${i.text}</p><p style="margin-top:12px"><b>Categoria:</b> ${i.category}</p>${state.logged ? `<div class="actions" style="margin-top:15px"><button class="small-btn" onclick="openInfo(${i.id})">Editar</button><button class="small-btn danger" onclick="deleteInfo(${i.id})">Excluir</button></div>` : ""}</div>`).join("")}</div>`;
}

function historico() {
  return `<div class="card table-card"><div class="table-scroll"><table><thead><tr><th>Data / Hora</th><th>Usuário</th><th>Ação</th><th>Detalhes</th></tr></thead><tbody>${state.history
    .slice()
    .reverse()
    .map(
      (h) =>
        `<tr><td>${h.date}</td><td><b>${h.user}</b></td><td>${badge({ label: h.action, cls: h.action === "Exclusão" ? "red" : h.action === "Criação" ? "green" : "blue" })}</td><td>${h.detail}</td></tr>`,
    )
    .join("")}</tbody></table></div></div>`;
}

function configuracoes() {
  return `<div class="page-grid">
  <div class="info-card"><h3>Sessão Atual</h3><p>Usuário: <b>${state.logged ? state.user : "Visitante"}</b></p><p>Permissões: <b>${state.logged ? "Controle Total" : "Apenas Leitura"}</b></p></div>
  <div class="info-card"><h3>Sistema</h3><p>Versão: <b>2.0.0 (Smart Dashboard)</b></p><p>Última sincronização: <b>Agora</b></p></div>
  <div class="info-card"><h3>Backup Local</h3><p>Dados salvos no localStorage.</p><button class="small-btn" style="margin-top:10px" onclick="if(confirm('Limpar dados?')){localStorage.clear();location.reload()}">Limpar Tudo</button></div>
 </div>`;
}

function makeChart(id, type, labels, data, colorsList) {
  const el = document.getElementById(id);
  if (!el) return;
  if (state.charts[id]) state.charts[id].destroy();
  state.charts[id] = new Chart(el, {
    type,
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colorsList || [
            "#2563eb",
            "#16a34a",
            "#dc2626",
            "#d97706",
            "#7c3aed",
            "#64748b",
          ],
          borderColor: "#fff",
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: { boxWidth: 10, font: { size: 10 } },
        },
      },
    },
  });
}

function renderCharts() {
  const pLabels = [
    "Pendente",
    "Em análise",
    "Em andamento",
    "Aguardando material",
    "Concluído",
    "Atrasado",
  ];
  makeChart(
    "statusChart",
    "doughnut",
    pLabels,
    pLabels.map((x) => state.processes.filter((p) => p.status === x).length),
    ["#94a3b8", "#7c3aed", "#2563eb", "#d97706", "#16a34a", "#dc2626"],
  );
  const mLabels = ["Previsto", "Chega hoje", "Atrasado", "Recebido"];
  makeChart(
    "materialChart",
    "doughnut",
    mLabels,
    [
      state.materials.filter((m) => !m.received && daysDiff(m.date) > 0).length,
      state.materials.filter((m) => !m.received && daysDiff(m.date) === 0)
        .length,
      state.materials.filter((m) => !m.received && daysDiff(m.date) < 0).length,
      state.materials.filter((m) => m.received).length,
    ],
    ["#2563eb", "#d97706", "#dc2626", "#16a34a"],
  );
}

function renderAnalysisCharts() {
  const p = state.processes,
    m = state.materials;
  makeChart(
    "aStatus",
    "doughnut",
    ["Pendente", "Em análise", "Em andamento", "Concluído", "Atrasado"],
    ["Pendente", "Em análise", "Em andamento", "Concluído", "Atrasado"].map(
      (s) => p.filter((x) => x.status === s).length,
    ),
    ["#94a3b8", "#7c3aed", "#2563eb", "#16a34a", "#dc2626"],
  );
  makeChart(
    "aMaterials",
    "bar",
    ["Previsto", "Hoje", "Atrasado", "Recebido"],
    [
      m.filter((x) => !x.received && daysDiff(x.date) > 0).length,
      m.filter((x) => !x.received && daysDiff(x.date) === 0).length,
      m.filter((x) => !x.received && daysDiff(x.date) < 0).length,
      m.filter((x) => x.received).length,
    ],
  );
  const r = [...new Set(p.map((x) => x.responsible))];
  makeChart(
    "aResponsible",
    "bar",
    r,
    r.map((x) => p.filter((y) => y.responsible === x).length),
  );
  const s = [...new Set(m.map((x) => x.supplier))];
  makeChart(
    "aSupplier",
    "bar",
    s,
    s.map((x) => m.filter((y) => y.supplier === x).length),
  );
}

function render() {
  document
    .querySelectorAll(".nav-item[data-view]")
    .forEach((b) =>
      b.classList.toggle("active", b.dataset.view === state.view),
    );
  const views = {
    dashboard,
    processos: processes,
    materiais: materiais,
    entregas,
    analises,
    informacoes,
    historico,
    configuracoes,
  };

  // Adiciona a classe de animação e remove após o término
  content.classList.remove("fade-in");
  void content.offsetWidth; // Força um reflow para reiniciar a animação
  content.classList.add("fade-in");

  content.innerHTML = views[state.view]();
  title.textContent = content.previousElementSibling
    ? state.view.charAt(0).toUpperCase() + state.view.slice(1)
    : "Painel Operacional";
  document.getElementById("sessionName").textContent = state.logged
    ? state.user
    : "Visitante";
  document.getElementById("sessionStatus").textContent = state.logged
    ? "Modo administrativo"
    : "Somente consulta";
  document.getElementById("avatarLetter").textContent = state.logged
    ? state.user.charAt(0)
    : "V";
  document.getElementById("loginBtn").classList.toggle("hidden", state.logged);
  document
    .getElementById("logoutBtn")
    .classList.toggle("hidden", !state.logged);
  document.getElementById("loginTop").textContent = state.logged
    ? "Sair"
    : "Entrar";
  setTimeout(() => {
    if (state.view === "dashboard") renderCharts();
    if (state.view === "analises") renderAnalysisCharts();
  }, 0);
}

function navigate(v) {
  state.view = v;
  document.getElementById("sidebar").classList.remove("open");
  render();
}
document
  .querySelectorAll(".nav-item[data-view]")
  .forEach((b) => b.addEventListener("click", () => navigate(b.dataset.view)));
document.getElementById("mobileMenu").onclick = () =>
  document.getElementById("sidebar").classList.toggle("open");
document.getElementById("loginBtn").onclick = openLogin;
document.getElementById("loginTop").onclick = () => {
  if (state.logged) {
    state.logged = false;
    toastMsg("Sessão encerrada.");
    render();
  } else {
    openLogin();
  }
};
document.getElementById("logoutBtn").onclick = () => {
  state.logged = false;
  toastMsg("Sessão encerrada.");
  render();
};

// --- Modais e CRUD ---

function showModal() {
  document.getElementById("modalBackdrop").classList.remove("hidden");
}
function closeModal() {
  document.getElementById("modalBackdrop").classList.add("hidden");
}
document.getElementById("modalBackdrop").addEventListener("click", (e) => {
  if (e.target.id === "modalBackdrop") closeModal();
});

function openLogin() {
  document.getElementById("modal").innerHTML =
    `<h2>Entrar no Painel</h2><p>Habilite funções de criação e edição.</p><div class="form-grid" style="margin-top:15px">
 <div class="field full"><label>Usuário</label><input id="loginUser" value="admin"></div>
 <div class="field full"><label>Senha</label><input id="loginPass" type="password" value="admin123"></div>
 </div><div class="modal-actions"><button class="secondary" onclick="closeModal()">Cancelar</button><button class="primary" onclick="doLogin()">Entrar</button></div>`;
  showModal();
}
function doLogin() {
  if (
    document.getElementById("loginUser").value === "admin" &&
    document.getElementById("loginPass").value === "admin123"
  ) {
    state.logged = true;
    closeModal();
    toastMsg("Bem-vindo!");
    render();
  } else toastMsg("Dados inválidos.");
}

function openProcess(id = null) {
  if (!adminOnly()) return;
  const p = id
    ? state.processes.find((x) => x.id === id)
    : {
        id: "",
        name: "",
        title: "",
        responsible: "",
        startDate: new Date().toISOString().split("T")[0],
        deadline: "",
        status: "Pendente",
        priority: "Média",
        notes: "",
      };
  document.getElementById("modal").innerHTML =
    `<h2>${id ? "Editar Processo" : "Novo Processo"}</h2><div class="form-grid" style="margin-top:15px">
 <div class="field"><label>Número</label><input id="fId" value="${p.id}"></div><div class="field"><label>Nome</label><input id="fName" value="${p.name}"></div>
 <div class="field full"><label>Descrição</label><input id="fTitle" value="${p.title}"></div>
 <div class="field"><label>Responsável</label><input id="fResp" value="${p.responsible}"></div><div class="field"><label>Abertura</label><input id="fStart" type="date" value="${p.startDate}"></div>
 <div class="field"><label>Prazo</label><input id="fDate" type="date" value="${p.deadline}"></div>
 <div class="field"><label>Status</label><select id="fStatus">${["Pendente", "Em análise", "Em andamento", "Aguardando material", "Concluído", "Atrasado"].map((x) => `<option ${x === p.status ? "selected" : ""}>${x}</option>`).join("")}</select></div>
 <div class="field full"><label>Prioridade</label><select id="fPriority">${["Baixa", "Média", "Alta", "Urgente"].map((x) => `<option ${x === p.priority ? "selected" : ""}>${x}</option>`).join("")}</select></div>
 </div><div class="modal-actions"><button class="secondary" onclick="closeModal()">Cancelar</button><button class="primary" onclick="saveProcess(${id ? `'${id}'` : "null"})">Salvar</button></div>`;
  showModal();
}
function saveProcess(id) {
  const p = {
    id: document.getElementById("fId").value.trim(),
    name: document.getElementById("fName").value.trim(),
    title: document.getElementById("fTitle").value.trim(),
    responsible: document.getElementById("fResp").value.trim(),
    startDate: document.getElementById("fStart").value,
    deadline: document.getElementById("fDate").value,
    status: document.getElementById("fStatus").value,
    priority: document.getElementById("fPriority").value,
    notes: "",
  };
  if (!p.id || !p.name) {
    toastMsg("Preencha os campos obrigatórios.");
    return;
  }
  if (id) {
    const i = state.processes.findIndex((x) => x.id === id);
    state.processes[i] = p;
  } else state.processes.push(p);
  state.history.push({
    date: new Date().toLocaleString("pt-BR"),
    user: state.user,
    action: id ? "Edição" : "Criação",
    detail: `Processo #${p.id}`,
  });
  save();
  closeModal();
  render();
}
function deleteProcess(id) {
  if (!adminOnly()) return;
  if (confirm("Excluir processo?")) {
    state.processes = state.processes.filter((p) => p.id !== id);
    state.history.push({
      date: new Date().toLocaleString("pt-BR"),
      user: state.user,
      action: "Exclusão",
      detail: `Processo #${id}`,
    });
    save();
    render();
  }
}

function openMaterial(id = null) {
  if (!adminOnly()) return;
  const m = id
    ? state.materials.find((x) => x.id === id)
    : {
        id: null,
        code: "",
        name: "",
        process: "",
        qty: 1,
        supplier: "",
        date: "",
        received: false,
        receivedDate: "",
        notes: "",
      };
  document.getElementById("modal").innerHTML =
    `<h2>${id ? "Editar Material" : "Novo Material"}</h2><div class="form-grid" style="margin-top:15px">
 <div class="field"><label>Código</label><input id="mCode" value="${m.code}"></div><div class="field"><label>Nome</label><input id="mName" value="${m.name}"></div>
 <div class="field"><label>Processo</label><input id="mProcess" value="${m.process}"></div><div class="field"><label>Quantidade</label><input id="mQty" type="number" value="${m.qty}"></div>
 <div class="field"><label>Fornecedor</label><input id="mSupplier" value="${m.supplier}"></div><div class="field"><label>Data Prevista</label><input id="mDate" type="date" value="${m.date}"></div>
 <div class="field full" style="display:flex;align-items:center;gap:10px;padding-top:10px"><input id="mReceived" type="checkbox" ${m.received ? "checked" : ""}> <label>Recebido</label></div>
 </div><div class="modal-actions"><button class="secondary" onclick="closeModal()">Cancelar</button><button class="primary" onclick="saveMaterial(${id || "null"})">Salvar</button></div>`;
  showModal();
}
function saveMaterial(id) {
  const m = {
    id: id || Date.now(),
    code: document.getElementById("mCode").value.trim(),
    name: document.getElementById("mName").value.trim(),
    process: document.getElementById("mProcess").value.trim(),
    qty: Number(document.getElementById("mQty").value),
    supplier: document.getElementById("mSupplier").value.trim(),
    date: document.getElementById("mDate").value,
    received: document.getElementById("mReceived").checked,
    receivedDate: document.getElementById("mReceived").checked
      ? new Date().toISOString().split("T")[0]
      : "",
    notes: "",
  };
  if (!m.name || !m.date) {
    toastMsg("Preencha os campos obrigatórios.");
    return;
  }
  if (id) {
    const i = state.materials.findIndex((x) => x.id === id);
    state.materials[i] = m;
  } else state.materials.push(m);
  state.history.push({
    date: new Date().toLocaleString("pt-BR"),
    user: state.user,
    action: id ? "Edição" : "Criação",
    detail: `Material ${m.name}`,
  });
  save();
  closeModal();
  render();
}
function deleteMaterial(id) {
  if (!adminOnly()) return;
  if (confirm("Excluir material?")) {
    state.materials = state.materials.filter((m) => m.id !== id);
    save();
    render();
  }
}

function viewProcess(id) {
  const p = state.processes.find((x) => x.id === id);
  document.getElementById("modal").innerHTML = `<h2>Detalhes #${p.id}</h2>
  <div style="margin-top:15px">
    <p><b>Nome:</b> ${p.name}</p><p><b>Status:</b> ${badge(processStatus(p))}</p>
    <div class="section-head"><h2>Linha do Tempo</h2></div>
    <div class="timeline">
      <div class="timeline-item"><div class="timeline-point done"></div><div class="timeline-content"><h4>Abertura</h4><p>${fmtDate(p.startDate)}</p></div></div>
      <div class="timeline-item"><div class="timeline-point ${p.status === "Concluído" ? "done" : "current"}"></div><div class="timeline-content"><h4>Situação Atual</h4><p>${p.status}</p></div></div>
      <div class="timeline-item"><div class="timeline-point"></div><div class="timeline-content"><h4>Prazo Final</h4><p>${fmtDate(p.deadline)}</p></div></div>
    </div>
  </div>
  <div class="modal-actions"><button class="primary" onclick="closeModal()">Fechar</button></div>`;
  showModal();
}

function viewMaterial(id) {
  const m = state.materials.find((x) => x.id === id);
  document.getElementById("modal").innerHTML = `<h2>Detalhes Material</h2>
  <div style="margin-top:15px">
    <p><b>Código:</b> ${m.code}</p><p><b>Nome:</b> ${m.name}</p>
    <p><b>Situação:</b> ${badge(materialStatus(m))}</p>
  </div>
  <div class="modal-actions"><button class="primary" onclick="closeModal()">Fechar</button></div>`;
  showModal();
}

render();
