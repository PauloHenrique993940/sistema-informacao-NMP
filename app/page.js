"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Bell,
  AlertTriangle,
  ClipboardList,
  History,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Package,
  RefreshCw,
  ShieldCheck,
  Truck,
  User,
} from "lucide-react";

const empty = { processes: [], materials: [], infos: [], history: [] };
const labels = {
  processes: "Processos",
  materials: "Materiais",
  deliveries: "Materiais entregues",
  infos: "Informações",
  history: "Histórico",
};
const fields = {
  processes: [
    ["id", "Número"],
    ["name", "Nome"],
    ["title", "Descrição"],
    ["responsible", "Responsável"],
    ["startDate", "Abertura"],
    ["deadline", "Prazo"],
    ["status", "Status"],
    ["priority", "Prioridade"],
  ],
  materials: [
    ["code", "Código"],
    ["name", "Nome"],
    ["process", "Processo"],
    ["qty", "Quantidade"],
    ["supplier", "Fornecedor"],
    ["date", "Data prevista"],
    ["notes", "Observações"],
  ],
  infos: [
    ["title", "Título"],
    ["category", "Categoria"],
    ["priority", "Prioridade"],
    ["text", "Conteúdo"],
    ["date", "Data"],
  ],
  history: [
    ["date", "Data"],
    ["user", "Usuário"],
    ["action", "Ação"],
    ["detail", "Detalhes"],
  ],
};

const chartColors = ["#123a8f", "#ff7a1a", "#14b8a6", "#38a169", "#ef4444"];
const visitorViews = [
  "dashboard",
  "processes",
  "materials",
  "deliveries",
  "infos",
  "history",
];
const navigationItems = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["processes", "Processos", ClipboardList],
  ["materials", "Materiais", Package],
  ["deliveries", "Materiais entregues", Truck],
  ["infos", "Informações", Bell],
  ["history", "Histórico", History],
];
const processOptions = {
  status: ["Pendente", "Em andamento", "Em análise", "Atrasado", "Concluído"],
  priority: ["Baixa", "Média", "Alta"],
};
const infoOptions = {
  category: ["Administrativo", "Compras", "Entrega", "Operacional", "Processos"],
  priority: ["Baixa", "Média", "Alta"],
};

function getSessionToken() {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem("sessionToken") ||
    window.sessionStorage.getItem("sessionToken")
  );
}

export default function Home() {
  const [data, setData] = useState(empty);
  const [view, setView] = useState("dashboard");
  const [user, setUser] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [flash, setFlash] = useState(false);
  const contentRef = useRef(null);

  function triggerFlash() {
    setFlash(true);
    setTimeout(() => setFlash(false), 400);
  }

  async function refresh() {
    setIsRefreshing(true);
    const startedAt = Date.now();
    try {
      const response = await fetch("/api/all", { credentials: "include" });
      if (response.ok) {
        setData(await response.json());
        setLastUpdated(new Date());
      }
    } finally {
      const elapsed = Date.now() - startedAt;
      const minDuration = 600;
      if (elapsed < minDuration) {
        await new Promise((resolve) => setTimeout(resolve, minDuration - elapsed));
      }
      setIsRefreshing(false);
    }
  }
  async function refreshDashboard() {
    triggerFlash();
    await refresh();
    setNotice("Página atualizada.");
  }
  useEffect(() => {
    refresh();
    const sessionToken = getSessionToken();
    fetch("/api/auth/me", {
      credentials: "include",
      headers: sessionToken ? { "x-session-token": sessionToken } : {},
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => setUser(result?.user || null));
  }, []);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(""), 2600);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  useEffect(() => {
    if (user) return undefined;

    const rotation = window.setInterval(() => {
      setView((currentView) => {
        const currentIndex = visitorViews.indexOf(currentView);
        return visitorViews[(currentIndex + 1) % visitorViews.length];
      });
    }, 30000);

    return () => window.clearInterval(rotation);
  }, [user]);
  useEffect(() => {
    if (user || view !== "dashboard") return undefined;

    const scrollInterval = window.setInterval(() => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const currentScroll = window.scrollY;

      if (currentScroll >= maxScroll - 10) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        window.scrollBy({ top: 150, behavior: 'smooth' });
      }
    }, 3000);

    return () => window.clearInterval(scrollInterval);
  }, [user, view]);

  const metrics = useMemo(
    () => ({
      processes: data.processes.length,
      active: data.processes.filter((item) => item.status === "Em andamento")
        .length,
      late:
        data.processes.filter((item) => item.status === "Atrasado").length +
        data.materials.filter(
          (item) => !item.received && item.date && item.date < "2026-08-23",
        ).length,
      received: data.materials.filter((item) => item.received).length,
    }),
    [data],
  );

  async function request(url, options = {}) {
    const sessionToken = getSessionToken();
    const response = await fetch(url, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(sessionToken ? { "x-session-token": sessionToken } : {}),
        ...(options.headers || {}),
      },
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 401 && typeof window !== "undefined") {
      window.localStorage.removeItem("sessionToken");
      window.sessionStorage.removeItem("sessionToken");
      setUser(null);
      setForm(null);
      setLoginOpen(true);
    }
    if (!response.ok)
      throw new Error(result.error || "Não foi possível concluir a operação.");
    return result;
  }
  async function login(event) {
    event.preventDefault();
    try {
      const result = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          username: event.target.username.value,
          password: event.target.password.value,
        }),
      });
      if (typeof window !== "undefined") {
        window.localStorage.setItem("sessionToken", result.sessionToken || "");
        window.sessionStorage.removeItem("sessionToken");
      }
      setUser(result.user || { name: "Administrador", role: "admin" });
      setLoginOpen(false);
      await refresh();
      setNotice("Login realizado com sucesso.");
    } catch (error) {
      setNotice(error.message);
    }
  }
  async function logout() {
    await request("/api/auth/logout", { method: "POST" }).catch(() => {});
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("sessionToken");
      window.sessionStorage.removeItem("sessionToken");
    }
    setUser(null);
    setNotice("Sessão encerrada.");
  }
  function edit(resource, item = {}) {
    setForm({ resource, id: item.id || null, values: { ...item } });
  }
  async function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.target).entries());
    if (form.resource === "materials") values.qty = Number(values.qty || 0);
    if (
      form.resource === "processes" &&
      !form.id &&
      data.processes.some((item) => item.id === values.id)
    ) {
      setNotice("Já existe um processo cadastrado com este número.");
      return;
    }
    try {
      await request(`/api/${form.resource}${form.id ? `/${form.id}` : ""}`, {
        method: form.id ? "PUT" : "POST",
        body: JSON.stringify(values),
      });
      setForm(null);
      await refresh();
      setNotice("Registro salvo com sucesso.");
    } catch (error) {
      setNotice(error.message);
    }
  }
  async function remove(resource, id) {
    if (!window.confirm("Deseja excluir este registro?")) return;
    try {
      await request(`/api/${resource}/${id}`, { method: "DELETE" });
      await refresh();
      setNotice("Registro excluído.");
    } catch (error) {
      setNotice(error.message);
    }
  }
  async function confirmReceipt(item) {
    try {
      await request(`/api/materials/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({
          received: true,
          receivedDate: new Date().toISOString().slice(0, 10),
        }),
      });
      await refresh();
      setNotice("Recebimento confirmado.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  return (
    <div className="shell">
      {flash && <div className="screen-flash" aria-hidden="true" />}
      {isRefreshing && (
        <div className="loading-overlay" role="status" aria-live="polite">
          <RefreshCw size={38} className="spin" aria-hidden="true" />
          <span>Atualizando...</span>
        </div>
      )}
      <aside className="sidebar">
        <div className="brand">
          <div>
            <b>NMP</b>
            <small>STELECOM</small>
          </div>
        </div>
        <nav aria-label="Navegação principal">
          <span className="nav-label">NAVEGAÇÃO</span>
          {navigationItems.map(([key, label, Icon]) => (
            <button
              key={key}
              className={view === key ? "active" : ""}
              onClick={() => setView(key)}
            >
              <Icon size={17} strokeWidth={2} aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
        <div className="account">
          {user && (
            <>
              <div className="avatar">{user.name[0]}</div>
              <div>
                <b>{user.name}</b>
                <small>Modo administrativo</small>
              </div>
            </>
          )}
          {user ? (
            <button className="logout" onClick={() => logout()}>
              <LogOut size={14} aria-hidden="true" />
              Sair
            </button>
          ) : (
            <button className="logout" onClick={() => setLoginOpen(true)}>
              <LogIn size={14} aria-hidden="true" />
              Entrar
            </button>
          )}
        </div>
      </aside>
      <main>
        <header>
          <div>
            <small>SISTEMA DE INFORMAÇÃO</small>
            <h1>
              {view === "dashboard"
                ? "Dashboard"
                : view === "history"
                  ? "Histórico"
                  : labels[view]}
            </h1>
          </div>
          <div className="header-actions">
            <span className="secure-badge" title="Conexão protegida e dados validados">
              <ShieldCheck size={14} aria-hidden="true" />
              Sistema seguro
            </span>
            <div className="sync-status">
              <span className={`sync-dot${isRefreshing ? " spinning" : ""}`} />
              <span>{isRefreshing ? "Atualizando dados" : lastUpdated ? "Dados atualizados" : "Carregando dados"}</span>
              {lastUpdated && <small>{lastUpdated.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</small>}
            </div>
            <button
              className="icon-button"
              onClick={refreshDashboard}
              disabled={isRefreshing}
              title="Atualizar painel"
              aria-label="Atualizar painel"
            >
              <RefreshCw size={17} className={isRefreshing ? "spin" : ""} aria-hidden="true" />
            </button>
            <button
              className="login-button"
              onClick={() => (user ? logout() : setLoginOpen(true))}
            >
              {user ? <LogOut size={16} aria-hidden="true" /> : <LogIn size={16} aria-hidden="true" />}
              {user ? "Sair" : "Entrar"}
            </button>
          </div>
        </header>
        <section className="content" ref={contentRef}>
          {view === "dashboard" ? (
            <Dashboard
              metrics={metrics}
              data={data}
              canManage={Boolean(user)}
              isVisitor={!user}
              isRefreshing={isRefreshing}
              onNavigate={setView}
              onRefresh={refreshDashboard}
              onEdit={edit}
              onDelete={remove}
              onConfirmReceipt={confirmReceipt}
            />
          ) : view === "deliveries" ? (
            <DeliveredMaterials
              rows={data.materials.filter((item) => item.received)}
              canManage={Boolean(user)}
              onDelete={remove}
            />
          ) : (
            <Resource
              resource={view}
              rows={data[view]}
              canManage={Boolean(user)}
              onEdit={edit}
              onDelete={remove}
            />
          )}
        </section>
      </main>
      {notice && <div className="toast">{notice}</div>}
      {loginOpen && (
        <div
          className="overlay"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setLoginOpen(false)
          }
        >
          <form className="modal login-modal" onSubmit={login}>
            <button
              type="button"
              className="close"
              onClick={() => setLoginOpen(false)}
            >
              ×
            </button>
            <div className="login-icon">
              <Lock size={20} aria-hidden="true" />
            </div>
            <span className="kicker">ACESSO RESTRITO</span>
            <h2>Entrar no painel</h2>
            <p>Use suas credenciais para gerenciar os registros.</p>
            <label>
              Usuário
              <div className="input-wrap">
                <User size={16} aria-hidden="true" />
                <input name="username" defaultValue="admin" required />
              </div>
            </label>
            <label>
              Senha
              <div className="input-wrap">
                <Lock size={16} aria-hidden="true" />
                <input
                  name="password"
                  type="password"
                  defaultValue="admin123"
                  required
                />
              </div>
            </label>
            <button className="primary" type="submit">
              <LogIn size={16} aria-hidden="true" />
              Entrar
            </button>
          </form>
        </div>
      )}
      {form && (
        <div className="overlay">
          <form className="modal wide" onSubmit={save}>
            <button
              type="button"
              className="close"
              onClick={() => setForm(null)}
            >
              ×
            </button>
            <span className="kicker">
              {form.id ? "EDITAR" : "NOVO REGISTRO"}
            </span>
            <h2>{labels[form.resource]}</h2>
            <div className="form-grid">
              {fields[form.resource].map(([name, label]) => (
                <label key={name}>
                  {label}
                  {form.resource === "processes" && processOptions[name] ? (
                    <select
                      name={name}
                      defaultValue={form.values[name] || processOptions[name][0]}
                      required
                    >
                      {processOptions[name].map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : form.resource === "infos" && infoOptions[name] ? (
                    <select
                      name={name}
                      defaultValue={form.values[name] || infoOptions[name][0]}
                      required
                    >
                      {infoOptions[name].map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : name === "notes" ? (
                    <textarea
                      name={name}
                      defaultValue={form.values[name] || ""}
                      placeholder="Detalhes complementares do material"
                    />
                  ) : (
                    <input
                      name={name}
                      type={
                        name.includes("Date") ||
                        (["date", "startDate", "deadline"].includes(name) &&
                          form.resource !== "history")
                          ? "date"
                          : name === "qty"
                            ? "number"
                            : "text"
                      }
                      defaultValue={form.values[name] || ""}
                      required={
                        ["name", "title", "text", "date", "id"].includes(name) &&
                        !(form.resource === "materials" && name === "date")
                      }
                      disabled={name === "id" && Boolean(form.id)}
                    />
                  )}
                </label>
              ))}
            </div>
            <button className="primary" type="submit">
              Salvar alterações
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function Dashboard({
  metrics,
  data,
  canManage,
  isVisitor,
  isRefreshing,
  onNavigate,
  onRefresh,
  onEdit,
  onDelete,
  onConfirmReceipt,
}) {
  const upcomingMaterials = data.materials
    .filter((item) => !item.received)
    .sort((first, second) =>
      String(first.date || "9999-12-31").localeCompare(
        String(second.date || "9999-12-31"),
      ),
    )
    .slice(0, 5);

  return (
    <>
      <div className="hero">
        <div>
          <span className="kicker">VISÃO OPERACIONAL</span>
          <h2>Sistema de Informações APS/AFM
          </h2>
          <p>Acompanhe AFM e APS.</p>
        </div>
        <button className="primary" onClick={() => onNavigate("processes")}>
          Ver processos
        </button>
      </div>
      <div className="metrics">
        <Metric label="Processos" value={metrics.processes} tone="blue" icon={ClipboardList} />
        <Metric label="Em andamento" value={metrics.active} tone="gold" icon={Truck} />
        <Metric label="Atrasados" value={metrics.late} alert icon={AlertTriangle} />
        <Metric label="Materiais recebidos" value={metrics.received} tone="green" icon={Package} />
      </div>
      <DashboardCharts data={data} />
      <div className="columns">
        <div className="panel">
          <div className="panel-head">
            <h3>Processos recentes</h3>
            <button onClick={() => onNavigate("processes")}>Ver todos</button>
          </div>
          {data.processes.slice(0, 5).map((item) => (
            <div className="list-row" key={item.id}>
              <span className="dot blue" />
              <div>
                <b>
                  #{item.id} {item.name}
                </b>
                <small>
                  Responsável: {item.responsible || "Não informado"}
                </small>
              </div>
              <span className="status">{item.status}</span>
            </div>
          ))}
        </div>
        <div className="panel accent">
          <span className="kicker">STATUS DO SISTEMA</span>
          <h3>Dados persistidos</h3>
          <p>Os registros são armazenados em PostgreSQL com conexão segura.</p>
          <strong>
            {data.processes.length + data.materials.length + data.infos.length}{" "}
            registros ativos
          </strong>
        </div>
      </div>
      <div className="panel dashboard-infos">
        <div className="panel-head">
          <div>
            <span className="kicker">COMUNICADOS</span>
            <h3>Informações recentes</h3>
          </div>
          <div className="dashboard-info-actions">
            <button onClick={onRefresh} disabled={isRefreshing}>
              <RefreshCw size={14} className={isRefreshing ? "spin" : ""} aria-hidden="true" />
              {isRefreshing ? "Atualizando..." : "Atualizar"}
            </button>
            <button onClick={() => onNavigate("infos")}>Ver informações</button>
          </div>
        </div>
        {data.infos.length ? (
          data.infos.slice(0, 4).map((item) => (
            <div className="info-row" key={item.id}>
              <div>
                <b>{item.title}</b>
                <small>{item.text || "Sem conteúdo informado"}</small>
              </div>
              <div className="info-meta">
                <span>{item.category || "Geral"}</span>
                <strong>{item.priority || "Sem prioridade"}</strong>
                <small>{item.date || "Sem data"}</small>
              </div>
            </div>
          ))
        ) : (
          <div className="empty">Nenhuma informação cadastrada.</div>
        )}
      </div>
      <div className="panel material-panel">
        <div className="panel-head">
          <div>
            <span className="kicker">RECEBIMENTO</span>
            <h3>Materiais a caminho</h3>
          </div>
          <button onClick={() => onNavigate("materials")}>Ver materiais</button>
        </div>
        {upcomingMaterials.length ? (
          upcomingMaterials.map((item, index) => {
            const isUrgent = index === 0;
            return (
              <div
                className={`list-row ${isUrgent ? "material-highlight" : "material-upcoming"}`}
                key={item.id}
              >
                {isUrgent && <span className="urgency-badge">CHEGANDO</span>}
                <span className={`dot ${isUrgent ? "urgent" : "blue"}`} />
                <div>
                  <b>{item.name}</b>
                  <small>{item.process || item.supplier || "Sem processo informado"}</small>
                </div>
                <span className={`status ${isUrgent ? "urgent-text" : ""}`}>
                  {item.date || "Data não informada"}
                </span>
                {!canManage && isVisitor && (
                  <div className="material-arrival-indicator">
                    <Truck size={16} aria-hidden="true" />
                  </div>
                )}
                {canManage && (
                  <div className="material-actions">
                    <button
                      className="action"
                      disabled={!canManage}
                      onClick={() => onConfirmReceipt(item)}
                    >
                      Confirmar recebimento
                    </button>
                    <button
                      className="action"
                      disabled={!canManage}
                      onClick={() => onEdit("materials", item)}
                    >
                      Editar
                    </button>
                    <button
                      className="action danger"
                      disabled={!canManage}
                      onClick={() => onDelete("materials", item.id)}
                    >
                      Excluir
                    </button>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="empty">Nenhum material pendente de recebimento.</div>
        )}
      </div>
    </>
  );
}
function DashboardCharts({ data }) {
  const [statusChartType, setStatusChartType] = useState("pie");
  const [priorityChartType, setPriorityChartType] = useState("bar");
  const [materialsChartType, setMaterialsChartType] = useState("bar");
  const [deliveriesChartType, setDeliveriesChartType] = useState("bar");
  const countBy = (items, field) =>
    Object.entries(
      items.reduce((counts, item) => {
        const label = item[field] || "Não informado";
        counts[label] = (counts[label] || 0) + 1;
        return counts;
      }, {}),
    ).map(([name, value]) => ({ name, value }));

  const statusData = countBy(data.processes, "status");
  const priorityLevels = { Baixa: 1, "Média": 2, Alta: 3 };
  const priorityData = data.processes.map((item) => ({
    name: item.name || `Processo #${item.id}`,
    priority: item.priority || "Não informada",
    value: priorityLevels[item.priority] || 0,
  }));
  const materialsByProcess = countBy(data.materials, "process");
  const priorityCounts = countBy(data.processes, "priority");
  const deliveriesByMaterial = data.materials
    .filter((item) => !item.received)
    .sort((first, second) =>
      String(first.date || "9999-12-31").localeCompare(
        String(second.date || "9999-12-31"),
      ),
    )
    .slice(0, 6)
    .map((item) => ({
      name: item.name || "Material não informado",
      date: item.date || "Data não informada",
      value: Number(item.qty) || 1,
    }));

  return (
    <section className="charts-section" aria-label="Indicadores do dashboard">
      <div className="section-heading">
        <div>
          <span className="kicker">ANÁLISE OPERACIONAL</span>
          <h2>Visão dos registros</h2>
        </div>
      </div>
      <div className="charts-grid">
        <ChartPanel
          title="Processos por status"
          actions={
            <div className="chart-toggle" role="group" aria-label="Tipo de gráfico">
              <button
                type="button"
                className={statusChartType === "pie" ? "active" : ""}
                onClick={() => setStatusChartType("pie")}
              >
                Pizza
              </button>
              <button
                type="button"
                className={statusChartType === "bar" ? "active" : ""}
                onClick={() => setStatusChartType("bar")}
              >
                Barras
              </button>
            </div>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            {statusChartType === "pie" ? (
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={68}
                  paddingAngle={3}
                >
                  {statusData.map((item, index) => (
                    <Cell key={item.name} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend iconType="circle" />
              </PieChart>
            ) : (
              <BarChart data={statusData} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" width={105} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: "#eef5ff" }} />
                <Bar dataKey="value" name="Processos" radius={[0, 5, 5, 0]}>
                  {statusData.map((item, index) => (
                    <Cell key={item.name} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </ChartPanel>
        <ChartPanel
          title="Prioridade dos processos"
          actions={
            <div className="chart-toggle" role="group" aria-label="Tipo de gráfico">
              <button
                type="button"
                className={priorityChartType === "bar" ? "active" : ""}
                onClick={() => setPriorityChartType("bar")}
              >
                Barras
              </button>
              <button
                type="button"
                className={priorityChartType === "pie" ? "active" : ""}
                onClick={() => setPriorityChartType("pie")}
              >
                Pizza
              </button>
            </div>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            {priorityChartType === "bar" ? (
              <BarChart data={priorityData} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                <XAxis type="number" domain={[0, 3]} ticks={[1, 2, 3]} allowDecimals={false} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" width={105} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: "#eef5ff" }}
                  formatter={(value, name, item) => [item.payload.priority, "Prioridade"]}
                />
                <Bar dataKey="value" name="Prioridade" fill="#ff7a1a" radius={[0, 5, 5, 0]} />
              </BarChart>
            ) : (
              <PieChart>
                <Pie
                  data={priorityCounts}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={68}
                  paddingAngle={3}
                >
                  {priorityCounts.map((item, index) => (
                    <Cell key={item.name} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend iconType="circle" />
              </PieChart>
            )}
          </ResponsiveContainer>
        </ChartPanel>
        <ChartPanel
          title="Materiais por processo"
          actions={
            <div className="chart-toggle" role="group" aria-label="Tipo de gráfico">
              <button
                type="button"
                className={materialsChartType === "bar" ? "active" : ""}
                onClick={() => setMaterialsChartType("bar")}
              >
                Barras
              </button>
              <button
                type="button"
                className={materialsChartType === "pie" ? "active" : ""}
                onClick={() => setMaterialsChartType("pie")}
              >
                Pizza
              </button>
            </div>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            {materialsChartType === "bar" ? (
              <BarChart data={materialsByProcess} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" width={78} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: "#eef5ff" }} />
                <Bar dataKey="value" name="Materiais" fill="#38a169" radius={[0, 5, 5, 0]} />
              </BarChart>
            ) : (
              <PieChart>
                <Pie
                  data={materialsByProcess}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={68}
                  paddingAngle={3}
                >
                  {materialsByProcess.map((item, index) => (
                    <Cell key={item.name} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend iconType="circle" />
              </PieChart>
            )}
          </ResponsiveContainer>
        </ChartPanel>
        <ChartPanel
          title="Próximos recebimentos"
          actions={
            <div className="chart-toggle" role="group" aria-label="Tipo de gráfico">
              <button
                type="button"
                className={deliveriesChartType === "bar" ? "active" : ""}
                onClick={() => setDeliveriesChartType("bar")}
              >
                Barras
              </button>
              <button
                type="button"
                className={deliveriesChartType === "line" ? "active" : ""}
                onClick={() => setDeliveriesChartType("line")}
              >
                Linha
              </button>
            </div>
          }
        >
          {deliveriesByMaterial.length ? (
            <ResponsiveContainer width="100%" height="100%">
              {deliveriesChartType === "bar" ? (
                <BarChart data={deliveriesByMaterial} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                  <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" width={105} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: "#eef5ff" }}
                    formatter={(value, name, item) => [
                      `${value} unidade(s) - ${item.payload.date}`,
                      "Quantidade e previsão",
                    ]}
                  />
                  <Bar dataKey="value" name="Materiais" fill="#14b8a6" radius={[0, 5, 5, 0]} />
                </BarChart>
              ) : (
                <LineChart data={deliveriesByMaterial} margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                  <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} angle={-15} textAnchor="end" height={50} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(value, name, item) => [
                      `${value} unidade(s) - ${item.payload.date}`,
                      "Quantidade e previsão",
                    ]}
                  />
                  <Line type="monotone" dataKey="value" name="Materiais" stroke="#14b8a6" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              )}
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty">Nenhum material com recebimento pendente.</div>
          )}
        </ChartPanel>
      </div>
    </section>
  );
}
function ChartPanel({ title, actions, children }) {
  return (
    <div className="panel chart-panel">
      <div className="chart-panel-head">
        <h3>{title}</h3>
        {actions}
      </div>
      <div className="chart-canvas">{children}</div>
    </div>
  );
}
function Metric({ label, value, alert, tone, icon: Icon }) {
  return (
    <div className={`metric ${alert ? "alert" : ""} ${tone || ""}`}>
      {Icon && (
        <span className="metric-icon">
          <Icon size={18} aria-hidden="true" />
        </span>
      )}
      <small>{label}</small>
      <strong>{value}</strong>
      <span>Atualizado agora</span>
    </div>
  );
}
function DeliveredMaterials({ rows, canManage, onDelete }) {
  return (
    <div className="panel table-panel deliveries-panel">
      <div className="panel-head">
        <div>
          <span className="kicker">RECEBIMENTOS CONFIRMADOS</span>
          <h2>Materiais entregues</h2>
        </div>
        <span className="delivery-summary">
          {rows.length} {rows.length === 1 ? "entrega confirmada" : "entregas confirmadas"}
        </span>
      </div>
      <div className="table-wrap">
        <table className="deliveries-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Material</th>
              <th>Processo</th>
              <th>Quantidade</th>
              <th>Fornecedor</th>
              <th>Previsão</th>
              <th>Recebido em</th>
              <th>Observações</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.id}>
                <td>{item.code || "-"}</td>
                <td><b>{item.name || "-"}</b></td>
                <td>{item.process || "-"}</td>
                <td>{item.qty ?? "-"}</td>
                <td>{item.supplier || "-"}</td>
                <td>{item.date || "-"}</td>
                <td>{item.receivedDate || "-"}</td>
                <td>{item.notes || "-"}</td>
                <td>
                  <button
                    className="action danger"
                    disabled={!canManage}
                    onClick={() => onDelete("materials", item.id)}
                  >
                    Apagar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <div className="empty">Nenhum material entregue foi confirmado.</div>
        )}
      </div>
    </div>
  );
}
function Resource({ resource, rows, canManage, onEdit, onDelete }) {
  return (
    <div className="panel table-panel">
      <div className="panel-head">
        <div>
          <span className="kicker">CADASTRO</span>
          <h2>{labels[resource]}</h2>
        </div>
        <button className="primary" onClick={() => onEdit(resource)} disabled={!canManage}>
          + Adicionar
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {fields[resource].slice(0, 5).map(([, label]) => (
                <th key={label}>{label}</th>
              ))}
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.id}>
                <td>
                  {resource === "processes"
                    ? `#${item.id}`
                    : item[fields[resource][0][0]]}
                </td>
                {fields[resource].slice(1, 5).map(([name]) => (
                  <td key={name}>{String(item[name] ?? "-").slice(0, 48)}</td>
                ))}
                <td>
                  <button
                    className="action"
                    onClick={() => onEdit(resource, item)}
                    disabled={!canManage}
                  >
                    Editar
                  </button>
                  <button
                    className="action danger"
                    onClick={() => onDelete(resource, item.id)}
                    disabled={!canManage}
                  >
                    Excluir
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <div className="empty">Nenhum registro cadastrado.</div>
        )}
      </div>
    </div>
  );
}
