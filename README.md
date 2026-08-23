# Painel Operacional — Processos, Materiais e Entregas

Projeto front-end completo em HTML, CSS e JavaScript puro.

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
- Persistência em banco SQLite
- Autenticação real no backend com sessão expirada automaticamente
- Layout responsivo
- Modal de edição
- Toasts e confirmações

## Login de demonstração

Usuário: `admin`
Senha: `admin123`

> O usuário inicial é criado automaticamente no SQLite na primeira execução. Altere a senha e as credenciais antes de publicar em produção.

## Como executar

1. Instale as dependências com `npm install`.
2. Inicie a aplicação com `npm start`.
3. Acesse `http://localhost:3000`.

O usuário inicial é `admin` e a senha é `admin123`. O login é validado pelo backend; sem sessão, o sistema permanece em modo de consulta e bloqueia adicionar, alterar e excluir.

Para gráficos, o projeto utiliza Chart.js via CDN, portanto o navegador precisa de acesso à internet para carregar a biblioteca.

## Estrutura

- `index.html`
- `style.css`
- `app.js`
- `server.js`
- `database.js`
- `database.sqlite` (criado automaticamente)
