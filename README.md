# Painel Operacional — Processos, Materiais e Entregas

Dashboard Next.js para acompanhamento de processos, materiais, entregas e comunicados.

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
