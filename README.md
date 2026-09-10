# Painel Operacional — Processos, Materiais e Entregas

Dashboard Next.js para acompanhamento de processos, materiais, entregas e comunicados.

## Sumário

- [Recursos](#recursos)
- [Capturas de tela](#capturas-de-tela)
- [Login de demonstração](#login-de-demonstração)
- [Como executar](#como-executar)
- [Publicação no Vercel](#publicação-no-vercel)
- [Estrutura](#estrutura)
- [Arquitetura](#arquitetura)
- [Endpoints da API](#endpoints-da-api)
- [Documentação (Swagger)](#documentação-swagger)
- [Docker](#docker)
- [Integração contínua](#integração-contínua)

## Recursos

- Sidebar fixa com navegação entre módulos
- Dashboard com indicadores
- Gráficos usando Chart.js
- Processos
- Materiais
- Entregas
- Análises
- Informações
- Histórico
- Login administrativo
- CRUD de processos, materiais e informações
- Regras automáticas para "Chega hoje", "Atrasado", "Previsto" e "Recebido"
- Filtros e pesquisa
- Persistência em PostgreSQL serverless (Neon ou Vercel Postgres)
- Autenticação real no backend com sessão expirada automaticamente
- Layout responsivo
- Modal de edição
- Toasts e confirmações

## Capturas de tela

| Dashboard | Processos |
| --- | --- |
| ![Dashboard do painel operacional](docs/images/dashboard.png) | ![Tela de cadastro de processos](docs/images/processos.png) |

| Login administrativo |
| --- |
| ![Modal de login com acesso restrito](docs/images/login.png) |

## Login de demonstração

Usuário: `admin`
Senha: `admin123`

> O usuário inicial é criado automaticamente no PostgreSQL na primeira conexão. Defina `ADMIN_USERNAME` e `ADMIN_PASSWORD` antes de publicar em produção.

## Como executar

1. Crie um banco no Neon ou Vercel Postgres.
2. Copie `.env.example` para `.env.local` e informe a URL de conexão.
3. Instale as dependências com `npm install`.
4. Inicie a aplicação com `npm run dev`.
3. Acesse `http://localhost:3000`.

O usuário inicial é `admin` e a senha é `admin123`. O login é validado pelo backend; sem sessão, o sistema permanece em modo de consulta e bloqueia adicionar, alterar e excluir.

## Publicação no Vercel

Em **Settings > Environment Variables** do projeto Vercel, cadastre `DATABASE_URL` com a connection string do Neon. Se usar Vercel Postgres, a variável `POSTGRES_URL` criada pela integração também é aceita. Defina ainda `ADMIN_USERNAME` e `ADMIN_PASSWORD` para criar o acesso administrativo inicial. Faça um novo deploy após salvar as variáveis.

## Estrutura

- `app/` — interface e APIs do Next.js
- `lib/db.js` — conexão e esquema PostgreSQL
- `lib/auth.js` — sessões e autenticação

## Arquitetura

```mermaid
flowchart LR
    subgraph Client["Navegador"]
        UI["Next.js App Router (React)"]
    end

    subgraph Server["Servidor Next.js"]
        API["Route Handlers /app/api/*"]
        AUTH["lib/auth.js"]
        VALIDATE["lib/validate.js"]
        RATE["lib/rateLimit.js"]
        DB["lib/db.js"]
    end

    PG[("PostgreSQL serverless\n(Neon / Vercel Postgres)")]

    UI -->|"fetch /api/*"| API
    API --> AUTH
    API --> VALIDATE
    API --> RATE
    API --> DB
    DB -->|"@neondatabase/serverless"| PG
```

- **Frontend e backend no mesmo projeto**: Next.js App Router serve tanto as páginas quanto as rotas de API (`app/api/**/route.js`), simplificando deploy e evitando CORS.
- **Consulta pública / escrita autenticada**: `GET` não exige sessão (painel de consulta aberto); `POST`/`PUT`/`DELETE` exigem cookie de sessão válido (`lib/auth.js`).
- **PostgreSQL serverless (Neon/Vercel Postgres)**: escolhido por compatibilidade com deploy serverless na Vercel, sem gerenciar servidor de banco.
- **Consultas parametrizadas com whitelist de tabelas/campos**: nomes de tabela/coluna nunca vêm de input do usuário, mitigando SQL Injection mesmo usando template literals.
- **Sessão via token opaco em tabela `sessions`** (não JWT): permite revogação imediata (logout apaga a linha) sem depender de expiração client-side.
- **Rate limiting em memória** (`lib/rateLimit.js`) para tentativas de login: simples e suficiente para o volume esperado; não substitui um limitador distribuído em múltiplas instâncias.
- **Documentação de API com OpenAPI/Swagger** (`docs/openapi.json`, servido em `/api/docs` e visualizado em `/docs`) em vez de gerar a spec dinamicamente, mantendo a documentação como fonte única e versionada.

## Endpoints da API

| Método | Rota | Autenticação | Descrição |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | — | Autentica e abre sessão |
| POST | `/api/auth/logout` | Sessão | Encerra a sessão atual |
| GET | `/api/auth/me` | Sessão | Retorna o usuário autenticado (ou `null`) |
| GET | `/api/all` | — | Consolidado de processos, materiais, informações e histórico |
| GET | `/api/processes` | — | Lista processos |
| POST | `/api/processes` | Sessão | Cria processo |
| PUT | `/api/processes/{id}` | Sessão | Atualiza processo |
| DELETE | `/api/processes/{id}` | Sessão | Exclui processo |
| GET | `/api/materials` | — | Lista materiais |
| POST | `/api/materials` | Sessão | Cria material |
| PUT | `/api/materials/{id}` | Sessão | Atualiza material |
| DELETE | `/api/materials/{id}` | Sessão | Exclui material |
| GET | `/api/infos` | — | Lista informações/comunicados |
| POST | `/api/infos` | Sessão | Cria informação |
| PUT | `/api/infos/{id}` | Sessão | Atualiza informação |
| DELETE | `/api/infos/{id}` | Sessão | Exclui informação |

## Documentação (Swagger)

A API é documentada em OpenAPI 3.0 e navegável pelo navegador:

- **Spec bruta**: [`docs/openapi.json`](docs/openapi.json)
- **UI interativa (Swagger UI)**: acesse `/docs` com a aplicação em execução (ex.: `http://localhost:3000/docs`)
- **JSON servido em runtime**: `/api/docs`

Use a UI para testar cada rota diretamente pelo navegador, com exemplos de request/response e códigos de status.

## Docker

```bash
docker build -t sistema-informacao .
docker run -p 3000:3000 --env-file .env.local sistema-informacao
```

O `Dockerfile` usa build multi-stage com a saída `standalone` do Next.js, gerando uma imagem final mínima. Defina `DATABASE_URL` (e opcionalmente `ADMIN_USERNAME`/`ADMIN_PASSWORD`) como variáveis de ambiente do container.

## Integração contínua

O workflow `.github/workflows/ci.yml` executa, a cada push/PR para `main`: instalação de dependências, testes (`npm test`), build da aplicação (`npm run build`) e build da imagem Docker.

