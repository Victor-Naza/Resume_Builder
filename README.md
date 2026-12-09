# Gerador de Curriculo

Sistema web para criar, editar e exportar curriculos (PDF).

## Stack

- Frontend: React + TypeScript + Vite + Tailwind
- Backend: Node.js + TypeScript + Express + JWT
- Banco: SQLite embutido (`node:sqlite`, nativo do Node — sem servidor externo)
- Monorepo: npm Workspaces (`frontend`, `backend`, `shared`)

## Arquitetura MVC

- Backend (`backend/src`)
  - `db`: conexao SQLite, migracoes, seed e importacao do JSON legado
  - `models`: acesso a dados (SQL)
  - `services`: regras de negocio
  - `controllers`: camada HTTP
  - `views`: serializacao e templates de exportacao
  - `routes`: mapeamento de endpoints
- Frontend (`frontend/src`)
  - `models`: estado, chamadas a API e utilitarios
  - `controllers`: paginas
  - `views`: componentes visuais

## Pre-requisitos

- Node.js **22.18+** (o backend usa o `node:sqlite` e executa o `shared/` em TypeScript direto, recurso ativo por padrao a partir do Node 22.18)
- npm 10+

## Setup rapido

1. Instale dependencias:

```bash
npm install
```

2. Crie os arquivos `.env`:

Windows:

```bash
copy backend\\.env.example backend\\.env
copy frontend\\.env.example frontend\\.env
```

Linux/macOS:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

3. Inicie o projeto:

```bash
npm run dev
```

- Web: `http://localhost:5173`
- API: `http://localhost:3333` (`/health` responde `{"status":"ok"}`)
- Usuario demo (criado automaticamente em desenvolvimento): `demo@curriculo.com` / `123456`

## Banco de dados (SQLite)

- Arquivo: `backend/data/app.db` (configuravel com `DATABASE_PATH` no `backend/.env`; ignorado pelo git).
- As migracoes rodam sozinhas ao subir a API. Para rodar manualmente: `npm run db:migrate`.
- `npm run db:seed` cria o usuario demo.
- Para zerar o banco, pare a API e apague `backend/data/app.db*`.
- Para inspecionar: qualquer cliente SQLite (ex.: DB Browser for SQLite, extensao SQLite do VS Code).
- Migrando de versoes antigas: se existir `backend/data/local-db.json`, ele e importado uma unica
  vez e renomeado para `local-db.json.migrated`. Curriculos que foram criados sem login ficam na
  conta `local@curriculo.dev`; use "Esqueci minha senha" para acessa-la.
- Novas mudancas de schema: adicione uma nova entrada no fim de `backend/src/db/migrations.ts`
  (nunca edite uma migracao ja aplicada).

## Modo da aplicacao (`frontend/.env`)

```bash
VITE_API_URL="http://localhost:3333"
VITE_USE_API="true"   # padrao: login e curriculos salvos na API (SQLite)
```

Com `VITE_USE_API="false"` o frontend roda sem API: usuarios e curriculos ficam no localStorage do
navegador (modo demonstracao, senhas sem criptografia; exportar PDF e importar com IA ficam
indisponiveis).

## Esqueci minha senha

Ainda nao ha envio de e-mail: o link de redefinicao e impresso no terminal da API
(`[forgot-password] email -> http://localhost:5173/reset-password?token=...`).

## Exportacao PDF

O PDF e o preview usam o mesmo renderizador: a API abre a rota `/print` do frontend com o Puppeteer,
injeta o curriculo e imprime a pagina. Por isso o PDF sai com as mesmas quebras de pagina do preview
(papel A4/Carta, margens e escala ficam em Aparencia > Pagina).

- O frontend precisa estar rodando e acessivel pela API. A API usa `PRINT_URL` e, se ausente, `WEB_URL`
  (padrao `http://localhost:5173`). Em producao, aponte `PRINT_URL` para o frontend publicado.
- Se a pagina nao abrir, a exportacao responde 503 com a URL tentada.

Se o PDF falhar por falta do navegador:

```bash
npx puppeteer browsers install chrome
```

ou aponte para um Chrome instalado no `backend/.env`:

```bash
PUPPETEER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
```

## Importar modelo com IA

Configure no `backend/.env`:

```bash
GEMINI_API_KEY="sua_chave_gemini"
GEMINI_MODEL="gemini-2.5-flash"
OPENAI_API_KEY="sua_chave_openai"
OPENAI_MODEL="gpt-4.1-mini"
```

## Scripts uteis

- `npm run dev` -> sobe API + Web
- `npm run build` -> build completo
- `npm run test` -> testes (placeholders)
- `npm run db:migrate` -> aplica migracoes do SQLite
- `npm run db:seed` -> cria o usuario demo

## Rotas API

Auth:
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`

Usuario (requer `Authorization: Bearer <accessToken>`):
- `GET /me`

Curriculos (requer `Authorization: Bearer <accessToken>`):
- `GET /resumes`
- `POST /resumes`
- `GET /resumes/:id`
- `PUT /resumes/:id`
- `DELETE /resumes/:id`
- `POST /resumes/:id/duplicate`
- `GET /resumes/:id/versions`
- `POST /resumes/:id/versions`
- `POST /resumes/:id/versions/:versionId/restore`
- `GET /resumes/:id/export/pdf`
- `POST /resumes/:id/import-template` (multipart: `file` + opcionais `llmProvider`, `llmModel`)
