"use client";

import { useEffect, useMemo, useState } from "react";

const empty = { processes: [], materials: [], infos: [], history: [] };
const labels = {
  processes: "Processos",
  materials: "Materiais",
  infos: "Informações",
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
  ],
  infos: [
    ["title", "Título"],
    ["category", "Categoria"],
    ["priority", "Prioridade"],
    ["text", "Conteúdo"],
  ],
};

export default function Home() {
  const [data, setData] = useState(empty);
  const [view, setView] = useState("dashboard");
  const [user, setUser] = useState({ name: "Administrador", role: "admin" });
  const [loginOpen, setLoginOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState("");

  async function refresh() {
    const response = await fetch("/api/all", { credentials: "include" });
    if (response.ok) setData(await response.json());
  }
  useEffect(() => {
    refresh();
    fetch("/api/auth/me", { credentials: "include" })
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => setUser(result?.user || { name: "Administrador", role: "admin" }));
  }, []);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(""), 2600);
      return () => clearTimeout(timer);
    }
  }, [notice]);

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
    const sessionToken = typeof window !== "undefined" ? window.sessionStorage.getItem("sessionToken") : null;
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
        window.sessionStorage.setItem("sessionToken", result.sessionToken || "");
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
      window.sessionStorage.removeItem("sessionToken");
    }
    setUser({ name: "Administrador", role: "admin" });
    setNotice("Sessão encerrada.");
  }
  function edit(resource, item = {}) {
    setForm({ resource, id: item.id || null, values: { ...item } });
  }
  async function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.target).entries());
    if (form.resource === "materials") values.qty = Number(values.qty || 0);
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

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">N</span>
          <div>
            <b>NMP</b>
            <small>STELECOM</small>
          </div>
        </div>
        <nav>
          {[
            ["dashboard", "Dashboard"],
            ["processes", "Processos"],
            ["materials", "Materiais"],
            ["infos", "Informações"],
            ["history", "Histórico"],
          ].map(([key, label]) => (
            <button
              key={key}
              className={view === key ? "active" : ""}
              onClick={() => setView(key)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="account">
          <div className="avatar">{user ? user.name[0] : "V"}</div>
          <div>
            <b>{user?.name || "Administrador"}</b>
            <small>Modo administrativo</small>
          </div>
          <button
            className="logout"
            onClick={() => logout()}
          >
            Sair
          </button>
        </div>
      </aside>
      <main>
        <header>
          <div>
            <small>SISTEMA DE MONITORAMENTO</small>
            <h1>
              {view === "dashboard"
                ? "Dashboard"
                : view === "history"
                  ? "Histórico"
                  : labels[view]}
            </h1>
          </div>
          <button
            className="login-button"
            onClick={() => logout()}
          >
            Sair
          </button>
        </header>
        <section className="content">
          {view === "dashboard" ? (
            <Dashboard metrics={metrics} data={data} onNavigate={setView} />
          ) : view === "history" ? (
            <History rows={data.history} />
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
          <form className="modal" onSubmit={login}>
            <button
              type="button"
              className="close"
              onClick={() => setLoginOpen(false)}
            >
              ×
            </button>
            <span className="kicker">ACESSO RESTRITO</span>
            <h2>Entrar no painel</h2>
            <p>Use suas credenciais para gerenciar os registros.</p>
            <label>
              Usuário
              <input name="username" defaultValue="admin" required />
            </label>
            <label>
              Senha
              <input
                name="password"
                type="password"
                defaultValue="admin123"
                required
              />
            </label>
            <button className="primary" type="submit">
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
                  <input
                    name={name}
                    type={
                      name.includes("Date") ||
                      ["date", "startDate", "deadline"].includes(name)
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

function Dashboard({ metrics, data, onNavigate }) {
  return (
    <>
      <div className="hero">
        <div>
          <span className="kicker">VISÃO OPERACIONAL</span>
          <h2>Sistema de Informação Núcleo de Material e Patrimônio</h2>
          <p>Acompanhe AFM e APS.</p>
        </div>
        <button className="primary" onClick={() => onNavigate("processes")}>
          Ver processos
        </button>
      </div>
      <div className="metrics">
        <Metric label="Processos" value={metrics.processes} />
        <Metric label="Em andamento" value={metrics.active} />
        <Metric label="Atrasados" value={metrics.late} alert />
        <Metric label="Materiais recebidos" value={metrics.received} />
      </div>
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
                <small>{item.responsible || "Sem responsável"}</small>
              </div>
              <span className="status">{item.status}</span>
            </div>
          ))}
        </div>
        <div className="panel accent">
          <span className="kicker">STATUS DO SISTEMA</span>
          <h3>Dados persistidos</h3>
          <p>Os registros são armazenados no SQLite pelo servidor Next.js.</p>
          <strong>
            {data.processes.length + data.materials.length + data.infos.length}{" "}
            registros ativos
          </strong>
        </div>
      </div>
    </>
  );
}
function Metric({ label, value, alert }) {
  return (
    <div className={"metric " + (alert ? "alert" : "")}>
      <small>{label}</small>
      <strong>{value}</strong>
      <span>Atualizado agora</span>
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
function History({ rows }) {
  return (
    <div className="panel table-panel">
      <div className="panel-head">
        <div>
          <span className="kicker">AUDITORIA</span>
          <h2>Histórico de operações</h2>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Usuário</th>
              <th>Ação</th>
              <th>Detalhes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.date}</td>
                <td>{row.user}</td>
                <td>{row.action}</td>
                <td>{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
