<p align="center">
  <img src="frontend/public/favicon.svg" width="64" alt="Nexo" />
</p>

<h1 align="center">Nexo</h1>

<p align="center">
  Gestão de clientes, tarefas e equipa para pequenas empresas.<br />
  Spring Boot 3 · PostgreSQL · React 18 · Docker
</p>

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="Dashboard do Nexo" width="900" />
</p>

---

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
| Token roubado ou conta comprometida | O utilizador é recarregado da base de dados em cada pedido: desativar uma conta ou mudar o perfil tem efeito imediato, sem esperar que o token expire |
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

## Licença

[MIT](LICENSE)
