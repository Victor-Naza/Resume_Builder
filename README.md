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

- Web: `http://localhost:3001`
- API: `http://localhost:3333` (`/health` responde `{"status":"ok"}`)
- Usuario demo (criado automaticamente em desenvolvimento): `demo@curriculo.com` / `123456`

### Acesso externo (ngrok)

Com `VITE_API_URL="/api"` (padrao do `frontend/.env.example`), o Vite repassa `/api` para a API em
`API_PROXY_TARGET`, entao um tunel so serve front e API, sem CORS:

```bash
npm run dev        # terminal 1
ngrok http 3001    # terminal 2
```

Abra o endereco `https://...ngrok-free.app` que o ngrok mostrar. Os dominios do ngrok ja estao liberados em
`server.allowedHosts` (`frontend/vite.config.ts`). O PDF continua sendo gerado pela API local.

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
(`[forgot-password] email -> http://localhost:3001/reset-password?token=...`).

## Exportacao PDF

O PDF e o preview usam o mesmo renderizador: a API abre a rota `/print` do frontend com o Puppeteer,
injeta o curriculo e imprime a pagina. Por isso o PDF sai com as mesmas quebras de pagina do preview
(papel A4/Carta, margens e escala ficam em Aparencia > Pagina).

- O frontend precisa estar rodando e acessivel pela API. A API usa `PRINT_URL` e, se ausente, `WEB_URL`
  (padrao `http://localhost:3001`). Em producao, aponte `PRINT_URL` para o frontend publicado.
- Se a pagina nao abrir, a exportacao responde 503 com a URL tentada.
- No maximo 2 PDFs sao gerados ao mesmo tempo (o link publico tambem gera PDF); acima disso, 429.

Se o PDF falhar por falta do navegador:

```bash
npx puppeteer browsers install chrome
```

ou aponte para um Chrome instalado no `backend/.env`:

```bash
PUPPETEER_EXECUTABLE_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
```

## Templates e sugestoes prontas

Sao 11 templates. Os 7 de uma coluna sao marcados como amigaveis a ATS e a galeria tem um filtro para eles:
Minimalista, Classico, Moderno, Elegante, Compacto, Linha do tempo e Contemporaneo. Lateral, Profissional,
Executivo e Criativo usam duas colunas.

O cabecalho tem endereco separado (cidade, UF, bairro, rua) e dados pessoais opcionais (nascimento,
nacionalidade, CNH, estado civil). Os campos vazios nao aparecem no curriculo. Para incluir um template, adicione o id em `templateIds` (`shared/src/index.ts`),
o componente em `frontend/src/views/templates/`, o `case` em `ResumeTemplate.tsx` e a entrada em
`templateOptions` (`resume-editor.ts`). O campo `ats` da entrada tambem define o aviso de colunas da checagem ATS.

O editor oferece textos prontos, com busca sem acento e categorias por area:

- Habilidades: qualidades ("Facilidade para trabalhar em equipe") e competencias; um clique adiciona.
- Resumo e descricao de experiencia: frases e topicos para inserir e depois ajustar.

Os textos ficam em `frontend/src/models/suggestions.ts` e foram escritos para o projeto. Trechos entre
colchetes, como `[curso]`, sao para completar; a checagem ATS avisa enquanto sobrar algum.

## IA (importar e melhorar textos)

A IA e opcional. Com uma chave configurada, ficam disponiveis: importar curriculo de arquivo/print/texto
(inclusive perfil do LinkedIn colado), com revisao parte a parte antes de aplicar, e "Melhorar com IA"
nos textos longos, com diff e Aceitar/Rejeitar. A IA nao pode inventar dados: o prompt proibe e a API
avisa quando a sugestao traz numeros que nao estavam no texto original.

Sem chave, o resto funciona normalmente (checagem ATS e comparacao com a vaga nao usam IA).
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
- `DELETE /resumes/:id` (move para a lixeira; o link publico fica fora do ar ate restaurar)
- `GET /resumes/trash` | `DELETE /resumes/trash` (lista ou esvazia a lixeira)
- `POST /resumes/:id/restore` | `DELETE /resumes/:id/permanent` (restaura ou apaga de vez um item da lixeira)
- `POST /resumes/:id/duplicate`
- `GET /resumes/:id/versions`
- `POST /resumes/:id/versions`
- `POST /resumes/:id/versions/:versionId/restore`
- `GET /resumes/:id/export/pdf`
- `GET /resumes/:id/export/docx` (uma coluna, amigavel a ATS)
- `GET /resumes/:id/share` | `POST /resumes/:id/share` | `DELETE /resumes/:id/share` (link publico)
- `PUT /resumes/:id/share/password` (`password`, 6 a 72 caracteres) | `DELETE /resumes/:id/share/password` (senha opcional do link)

IA (requer `Authorization: Bearer <accessToken>`; nada e salvo, o frontend aplica o que o usuario aceitar):
- `GET /ai/providers` (quais provedores tem chave configurada)
- `POST /ai/import` (multipart: `file` ou `text`; opcionais `resumeId`, `llmProvider`, `llmModel`) -> proposta de curriculo
- `POST /ai/rewrite` (`text`, `kind`, `goal`, opcionais `context`, `jobDescription`) -> sugestao + avisos

Publico (sem login, pelo token do link):
- `GET /public/resumes/:token` (conta uma visualizacao; `?view=0` nao conta)
- `GET /public/resumes/:token/pdf`
- `POST /public/resumes/:token/unlock` (`password`) -> `{ access, expiresInSeconds }`

Se o link tem senha, as duas rotas `GET` respondem 401 com `code: "PASSWORD_REQUIRED"` ate receberem o header
`X-Share-Access: <access>`. O acesso vale 2 h e cai na hora se a senha for trocada ou removida. Sao 10 tentativas
de senha a cada 15 min por link e IP (depois, 429). O limite fica em memoria: com varias instancias da API, use um
armazenamento compartilhado.

Itens com mais de 30 dias na lixeira sao apagados de vez na proxima listagem (sem job agendado).

O backup JSON (Exportar > JSON) e gerado no navegador e reimportado em "Novo curriculo > Importar arquivo", sem IA.
