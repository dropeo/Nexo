<p align="center">
  <img src="frontend/public/favicon.svg" width="64" alt="Nexo" />
</p>

<h1 align="center">Nexo</h1>

<p align="center">
  Client, task and team management for small businesses.<br />
  Spring Boot 3 · PostgreSQL · React 18 · Docker
</p>

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="Nexo dashboard" width="900" />
</p>

<p align="center"><a href="#-english">English</a> · <a href="#-português">Português</a></p>

---

# 🇬🇧 English

Nexo is a full-stack web app where a team records its clients, assigns tasks to people and tracks deadlines. **The problem it solves:** small teams lose track of who is doing what for which client; Nexo puts clients, tasks and deadlines in one place, and each person only sees and changes what their role allows. I built it to practise how I structure a project end to end: a REST API with authentication and permission rules on the backend, a React interface with no UI library, and everything running with a single `docker compose up`.

## Live demo

**[Nexo Demo · nexo-system.vercel.app](https://nexo-system.vercel.app)** — live demo with sample data (login: `admin@example.com`, password: `password123`). On the board, click a card's status to move it forward (Pending → In progress → Done) or drag it between columns.

## Try it

You only need [Docker](https://docs.docker.com/get-docker/).

```bash
git clone https://github.com/dropeo/Nexo.git
cd Nexo
docker compose up --build
```

After about a minute the app is available at **http://localhost**. The database starts with sample data and the login screen has buttons to sign in directly with each role:

| Role          | Email                 | Password      | What they can do                                   |
|---------------|-----------------------|---------------|----------------------------------------------------|
| Administrator | `admin@example.com`   | `password123` | Everything, including managing users               |
| Manager       | `manager@example.com` | `password123` | Manage clients and tasks, delete clients           |
| Member        | `user@example.com`    | `password123` | Manage clients and tasks, delete only their own    |

> Sample task deadlines are calculated from the day the database is created, so there are always tasks coming up and a few overdue.

If port 80 is taken: `WEB_PORT=3000 docker compose up --build`.

## Features

**Dashboard.** Number of clients, active tasks, overdue tasks and completion rate; upcoming deadlines; breakdown by status and priority; clients with the most work.

**Tasks.** A column board where dragging a card changes its status, or a table view with the status editable in the row itself. Filters by text, client, priority and assignee. Each task has a client, assignee, priority and deadline; overdue ones are marked in red.

**Clients.** Search by name, tax ID (NIF), email or city. The tax ID is unique. Deleting a client also deletes its tasks, and the confirmation dialog says how many.

**Users.** The administrator creates accounts, changes roles, deactivates users and resets passwords. They cannot remove their own access or delete someone who still has tasks assigned.

<table>
  <tr>
    <td><img src="docs/screenshots/tasks-board.png" alt="Task board" /></td>
    <td><img src="docs/screenshots/task-edit.png" alt="Editing a task" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/clients.png" alt="Client list" /></td>
    <td><img src="docs/screenshots/login.png" alt="Login screen" /></td>
  </tr>
</table>

## Architecture

```
 Browser ──► nginx (:80) ──┬──► React static files
                           └──► /api/*  ──► Spring Boot (:8080) ──► PostgreSQL
```

Three containers. nginx serves the React build and forwards `/api` to the backend, so the browser only talks to one origin and there is no CORS in production. The backend and the database are only exposed on `127.0.0.1`.

### Backend (`backend/`)

Java 17, Spring Boot 3.5, Spring Security, Spring Data JPA, jjwt.

```
com.nexo
├── config/       Security, CORS and demo data
├── controller/   REST endpoints, no logic
├── service/      Business rules and permissions
├── repository/   Spring Data JPA
├── model/        Entities
├── dto/          API requests and responses (entities never leave the API)
├── security/     JWT filter and issuing, login attempt lockout
└── exception/    Errors in a single format
```

Some decisions:

- **DTOs instead of entities in the API.** Avoids exposing fields such as the password hash, removes serialization problems with *lazy* relations and lets each request be validated with Bean Validation.
- **One error format.** Any failure returns `{ status, message, fields }`, where `fields` holds the error for each form field. The frontend shows these messages directly.
- **No N+1 on the task list.** The repository uses `@EntityGraph` to fetch the client and assignee in the same query, and the task count per client is a single `GROUP BY`.

### Frontend (`frontend/`)

React 18 with Vite, React Router and Axios. No component library: the CSS lives in `src/styles.css`, organised with variables.

- `auth.jsx`: session context. On page load it validates the token against `/api/auth/me`.
- `api.js`: Axios instance that attaches the token to every request and ends the session when the API answers 401.
- `components/`: modal, confirmation dialog, notifications and small UI components.
- `pages/`: one page per area.

The interface adapts to small screens, with a collapsible side menu.

## Security

| Threat                              | How it is handled                                                                                                |
|-------------------------------------|------------------------------------------------------------------------------------------------------------------|
| Login brute force                   | 5 failures in a row lock the IP + email pair for 15 min; nginx also rate-limits `/login` and `/register` per IP   |
| Finding out which emails exist      | Same message for an unknown email and a wrong password, and BCrypt always runs, so response time is the same      |
| Passwords                           | BCrypt (cost 12), 8 to 72 characters                                                                             |
| Stolen token or compromised account | The user is reloaded from the database on every request: deactivating an account, changing a role or resetting a password takes effect immediately, without waiting for the token to expire |
| Forged tokens                       | HMAC-SHA256 with issuer check; secret of at least 32 bytes, or a random key generated at startup                 |
| Privilege escalation                | Public sign-up always creates a Member; user routes are admin-only; rules are checked on the server, not just hidden in the UI |
| XSS                                 | React escapes content; Content Security Policy without `unsafe-inline`                                           |
| Clickjacking and similar            | `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy`                    |
| SQL injection                       | Parameterised queries only (JPA)                                                                                 |
| Containers                          | Backend and nginx run as non-root; nginx version hidden                                                          |

The token is kept in `localStorage`. With the CSP above the XSS risk is low, but for a real product I would move it to an `HttpOnly` cookie with CSRF protection.

## API

Every endpoint except login, sign-up and health requires `Authorization: Bearer <token>`.

| Method   | Route                      | Description                                 | Access                        |
|----------|----------------------------|---------------------------------------------|-------------------------------|
| `POST`   | `/api/auth/login`          | Sign in                                     | Public                        |
| `POST`   | `/api/auth/register`       | Create account (Member role)                | Public                        |
| `GET`    | `/api/auth/me`             | Current session user                        | Signed in                     |
| `GET`    | `/api/clients`             | List clients with task count                | Signed in                     |
| `POST`   | `/api/clients`             | Create client                               | Signed in                     |
| `PUT`    | `/api/clients/{id}`        | Update client                               | Signed in                     |
| `DELETE` | `/api/clients/{id}`        | Delete client and its tasks                 | Administrator, Manager        |
| `GET`    | `/api/tasks`               | List tasks                                  | Signed in                     |
| `POST`   | `/api/tasks`               | Create task                                 | Signed in                     |
| `PUT`    | `/api/tasks/{id}`          | Update task                                 | Signed in                     |
| `PATCH`  | `/api/tasks/{id}/status`   | Change only the status                      | Signed in                     |
| `DELETE` | `/api/tasks/{id}`          | Delete task                                 | Administrator, Manager or assignee |
| `GET`    | `/api/users`               | List users                                  | Signed in                     |
| `POST`   | `/api/users`               | Create user                                 | Administrator                 |
| `PUT`    | `/api/users/{id}`          | Update user                                 | Administrator                 |
| `DELETE` | `/api/users/{id}`          | Delete user                                 | Administrator                 |

Example:

```bash
TOKEN=$(curl -s -X POST http://localhost/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"password123"}' | jq -r .token)

curl -s http://localhost/api/tasks -H "Authorization: Bearer $TOKEN" | jq '.[0]'
```

Validation error response (messages are in Portuguese, as in the app):

```json
{
  "status": 400,
  "message": "NIF é obrigatório",
  "fields": { "taxId": "NIF é obrigatório", "name": "Nome é obrigatório" }
}
```

## Local development

To work on the code with hot reload, only the database needs Docker:

```bash
docker compose up -d db

# terminal 1: API at http://localhost:8080
cd backend
mvn spring-boot:run

# terminal 2: interface at http://localhost:5173
cd frontend
npm install
npm run dev
```

Vite forwards `/api` to port 8080. Requires Java 17+, Maven and Node 20.

### Tests

```bash
cd backend && mvn test
cd frontend && npm run lint
```

The backend tests (33) cover the parts where a bug hurts most: issuing and validating tokens, login lockout, authentication and permission rules. GitHub Actions runs the tests, the lint, the frontend build and the Docker image builds on every push.

### Configuration

Every variable is optional; see [`.env.example`](.env.example).

| Variable        | Default     | What it is for                                                            |
|-----------------|-------------|---------------------------------------------------------------------------|
| `WEB_PORT`      | `80`        | App port                                                                  |
| `DB_PASSWORD`   | `nexo`      | PostgreSQL password                                                       |
| `JWT_SECRET`    | empty       | Token key (≥ 32 characters). Empty generates a new key at every startup   |
| `APP_DEMO_DATA` | `true`      | Creates sample data when the database is empty                            |

To start over with a clean database: `docker compose down -v`.

## Next steps

Things left out of this scope that I would do next:

- Flyway migrations instead of `ddl-auto: update`
- Integration tests with Testcontainers and UI tests with Playwright
- Server-side pagination and sorting for large lists
- Change history and comments per task
- Session in an `HttpOnly` cookie with a refresh token

## License

[MIT](LICENSE)

---

# 🇧🇷 Português

O Nexo é uma aplicação web full stack onde uma equipa regista os seus clientes, distribui tarefas por pessoas e acompanha prazos. Construí-o para pôr em prática a forma como estruturo um projeto de ponta a ponta: API REST com autenticação e regras de permissão no backend, uma interface React sem bibliotecas de UI, e tudo a correr com um único `docker compose up`.

## Demo Online

**[Nexo Demo · nexo-system.vercel.app](https://nexo-system.vercel.app)** — Demonstração ao vivo com dados simulados (login: `admin@example.com`, senha: `password123`). No quadro, clique no estado de um cartão para avançá-lo (Pendente → Em progresso → Concluída) ou arraste-o entre colunas.

## Experimentar

Só é preciso ter o [Docker](https://docs.docker.com/get-docker/) instalado.

```bash
git clone https://github.com/dropeo/Nexo.git
cd Nexo
docker compose up --build
```

Ao fim de um minuto a aplicação fica disponível em **http://localhost**. A base de dados começa com dados de exemplo e o ecrã de login tem botões para entrar diretamente com cada perfil:

| Perfil        | Email                 | Senha         | O que pode fazer                                   |
|---------------|-----------------------|---------------|----------------------------------------------------|
| Administrador | `admin@example.com`   | `password123` | Tudo, incluindo gerir utilizadores                 |
| Gestor        | `manager@example.com` | `password123` | Gerir clientes e tarefas, eliminar clientes        |
| Colaborador   | `user@example.com`    | `password123` | Gerir clientes e tarefas, eliminar só as suas      |

> Os prazos das tarefas de exemplo são calculados a partir do dia em que a base de dados é criada, por isso há sempre tarefas próximas e algumas em atraso.

Se a porta 80 estiver ocupada: `WEB_PORT=3000 docker compose up --build`.

## Funcionalidades

**Dashboard.** Números de clientes, tarefas ativas, tarefas em atraso e taxa de conclusão; lista dos próximos prazos; distribuição por estado e prioridade; clientes com mais trabalho.

**Tarefas.** Quadro em colunas onde se arrasta um cartão para mudar o estado, ou vista em tabela com o estado editável na própria linha. Filtros por texto, cliente, prioridade e responsável. Cada tarefa tem cliente, responsável, prioridade e prazo; as atrasadas ficam marcadas a vermelho.

**Clientes.** Pesquisa por nome, NIF, email ou cidade. O NIF é único. Ao eliminar um cliente, as tarefas associadas também são eliminadas, e o diálogo de confirmação diz quantas.

**Utilizadores.** O administrador cria contas, muda perfis, desativa e redefine senhas. Não consegue remover o próprio acesso nem eliminar uma pessoa que ainda tem tarefas atribuídas.

<table>
  <tr>
    <td><img src="docs/screenshots/tasks-board.png" alt="Quadro de tarefas" /></td>
    <td><img src="docs/screenshots/task-edit.png" alt="Edição de tarefa" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/clients.png" alt="Lista de clientes" /></td>
    <td><img src="docs/screenshots/login.png" alt="Ecrã de login" /></td>
  </tr>
</table>

## Arquitetura

```
 Browser ──► nginx (:80) ──┬──► ficheiros estáticos do React
                           └──► /api/*  ──► Spring Boot (:8080) ──► PostgreSQL
```

Três containers. O nginx serve o build do React e encaminha `/api` para o backend, por isso o browser só fala com uma origem e não há CORS em produção. O backend e a base de dados só ficam expostos em `127.0.0.1`.

### Backend (`backend/`)

Java 17, Spring Boot 3.5, Spring Security, Spring Data JPA, jjwt.

```
com.nexo
├── config/       Segurança, CORS e dados de demonstração
├── controller/   Endpoints REST, sem lógica
├── service/      Regras de negócio e permissões
├── repository/   Spring Data JPA
├── model/        Entidades
├── dto/          Pedidos e respostas da API (as entidades nunca saem da API)
├── security/     Filtro e emissão de JWT, bloqueio de tentativas de login
└── exception/    Erros com formato único
```

Algumas decisões:

- **DTOs em vez de entidades na API.** Evita expor campos como o hash da senha, elimina problemas de serialização com relações *lazy* e permite validar cada pedido com Bean Validation.
- **Erros com um só formato.** Qualquer falha devolve `{ status, message, fields }`, onde `fields` traz o erro de cada campo do formulário. O frontend mostra estas mensagens diretamente.
- **Sem N+1 na lista de tarefas.** O repositório usa `@EntityGraph` para trazer cliente e responsável na mesma query, e a contagem de tarefas por cliente é feita com um único `GROUP BY`.

### Frontend (`frontend/`)

React 18 com Vite, React Router e Axios. Sem biblioteca de componentes: o CSS está em `src/styles.css`, organizado com variáveis.

- `auth.jsx`: contexto de sessão. Ao abrir a página valida o token em `/api/auth/me`.
- `api.js`: instância do Axios que junta o token a cada pedido e termina a sessão quando a API responde 401.
- `components/`: modal, diálogo de confirmação, notificações e pequenos componentes de UI.
- `pages/`: uma página por área.

A interface adapta-se a ecrãs pequenos, com menu lateral recolhível.

## Segurança

| Ameaça                              | Como é tratada                                                                                                   |
|-------------------------------------|------------------------------------------------------------------------------------------------------------------|
| Força bruta no login                | 5 falhas seguidas bloqueiam o par IP + email durante 15 min; o nginx limita também os pedidos a `/login` e `/register` por IP |
| Descobrir que emails existem        | Mesma mensagem para email inexistente e senha errada, e o BCrypt corre sempre, para o tempo de resposta ser igual |
| Senhas                              | BCrypt (custo 12), entre 8 e 72 caracteres                                                                       |
| Token roubado ou conta comprometida | O utilizador é recarregado da base de dados em cada pedido: desativar uma conta, mudar o perfil ou redefinir a senha tem efeito imediato, sem esperar que o token expire |
| Tokens forjados                     | HMAC-SHA256 com verificação de emissor; segredo com pelo menos 32 bytes ou chave aleatória gerada no arranque     |
| Escalada de privilégios             | Registo público cria sempre perfil Colaborador; rotas de utilizadores só para administradores; regras verificadas no servidor, não só escondidas na interface |
| XSS                                 | React escapa o conteúdo; Content Security Policy sem `unsafe-inline`                                             |
| Clickjacking e afins                | `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy`                     |
| SQL injection                       | Apenas consultas parametrizadas (JPA)                                                                            |
| Containers                          | Backend e nginx correm sem root; versão do nginx escondida                                                        |

O token fica em `localStorage`. Com a CSP acima o risco de XSS é baixo, mas para um produto real eu passaria para um cookie `HttpOnly` com proteção CSRF.

## API

Todos os endpoints, exceto login, registo e health, exigem `Authorization: Bearer <token>`.

| Método   | Rota                       | Descrição                                   | Acesso                        |
|----------|----------------------------|---------------------------------------------|-------------------------------|
| `POST`   | `/api/auth/login`          | Autenticar                                  | Público                       |
| `POST`   | `/api/auth/register`       | Criar conta (perfil Colaborador)            | Público                       |
| `GET`    | `/api/auth/me`             | Utilizador da sessão                        | Autenticado                   |
| `GET`    | `/api/clients`             | Listar clientes com nº de tarefas           | Autenticado                   |
| `POST`   | `/api/clients`             | Criar cliente                               | Autenticado                   |
| `PUT`    | `/api/clients/{id}`        | Atualizar cliente                           | Autenticado                   |
| `DELETE` | `/api/clients/{id}`        | Eliminar cliente e respetivas tarefas       | Administrador, Gestor         |
| `GET`    | `/api/tasks`               | Listar tarefas                              | Autenticado                   |
| `POST`   | `/api/tasks`               | Criar tarefa                                | Autenticado                   |
| `PUT`    | `/api/tasks/{id}`          | Atualizar tarefa                            | Autenticado                   |
| `PATCH`  | `/api/tasks/{id}/status`   | Mudar só o estado                           | Autenticado                   |
| `DELETE` | `/api/tasks/{id}`          | Eliminar tarefa                             | Administrador, Gestor ou responsável |
| `GET`    | `/api/users`               | Listar utilizadores                         | Autenticado                   |
| `POST`   | `/api/users`               | Criar utilizador                            | Administrador                 |
| `PUT`    | `/api/users/{id}`          | Atualizar utilizador                        | Administrador                 |
| `DELETE` | `/api/users/{id}`          | Eliminar utilizador                         | Administrador                 |

Exemplo:

```bash
TOKEN=$(curl -s -X POST http://localhost/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"password123"}' | jq -r .token)

curl -s http://localhost/api/tasks -H "Authorization: Bearer $TOKEN" | jq '.[0]'
```

Resposta de erro de validação:

```json
{
  "status": 400,
  "message": "NIF é obrigatório",
  "fields": { "taxId": "NIF é obrigatório", "name": "Nome é obrigatório" }
}
```

## Desenvolvimento local

Para trabalhar no código com recarregamento automático, basta a base de dados em Docker:

```bash
docker compose up -d db

# terminal 1: API em http://localhost:8080
cd backend
mvn spring-boot:run

# terminal 2: interface em http://localhost:5173
cd frontend
npm install
npm run dev
```

O Vite encaminha `/api` para a porta 8080. Requer Java 17+, Maven e Node 20.

### Testes

```bash
cd backend && mvn test
cd frontend && npm run lint
```

Os testes do backend cobrem as partes onde um erro tem mais impacto: emissão e validação de tokens, bloqueio de tentativas de login, autenticação e regras de permissão. O GitHub Actions corre os testes, o lint, o build do frontend e o build das imagens Docker em cada push.

### Configuração

Todas as variáveis são opcionais; ver [`.env.example`](.env.example).

| Variável        | Por omissão | Para que serve                                                            |
|-----------------|-------------|---------------------------------------------------------------------------|
| `WEB_PORT`      | `80`        | Porta da aplicação                                                        |
| `DB_PASSWORD`   | `nexo`      | Senha do PostgreSQL                                                       |
| `JWT_SECRET`    | vazio       | Chave dos tokens (≥ 32 caracteres). Vazio gera uma chave nova a cada arranque |
| `APP_DEMO_DATA` | `true`      | Cria dados de exemplo quando a base está vazia                            |

Para recomeçar com a base de dados limpa: `docker compose down -v`.

## Próximos passos

Coisas que ficaram de fora deste âmbito e que faria a seguir:

- Migrações com Flyway em vez de `ddl-auto: update`
- Testes de integração com Testcontainers e testes de interface com Playwright
- Paginação e ordenação no servidor para listas grandes
- Histórico de alterações por tarefa e comentários
- Sessão em cookie `HttpOnly` com refresh token

---

## 👤 Author

**João Pedro de Oliveira** · Full-Stack Developer · Porto, Portugal
[Portfolio](https://dropedev.vercel.app) · [LinkedIn](https://www.linkedin.com/in/dropedev) · [GitHub](https://github.com/dropeo)
