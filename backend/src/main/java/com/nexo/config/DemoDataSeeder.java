package com.nexo.config;

import com.nexo.model.Client;
import com.nexo.model.Task;
import com.nexo.model.Task.TaskPriority;
import com.nexo.model.Task.TaskStatus;
import com.nexo.model.User;
import com.nexo.repository.ClientRepository;
import com.nexo.repository.TaskRepository;
import com.nexo.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/**
 * Popula uma base de dados vazia com dados de demonstração.
 * Os prazos são relativos à data atual, para o dashboard ter sempre tarefas próximas e em atraso.
 * Desativar em produção com APP_DEMO_DATA=false.
 */
@Component
@ConditionalOnProperty(name = "app.demo-data", havingValue = "true")
public class DemoDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    static final String DEMO_PASSWORD = "password123";

    private final UserRepository users;
    private final ClientRepository clients;
    private final TaskRepository tasks;
    private final PasswordEncoder encoder;

    public DemoDataSeeder(UserRepository users, ClientRepository clients, TaskRepository tasks, PasswordEncoder encoder) {
        this.users = users;
        this.clients = clients;
        this.tasks = tasks;
        this.encoder = encoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (users.count() > 0) {
            return;
        }

        String password = encoder.encode(DEMO_PASSWORD);
        User admin = users.save(user("admin@example.com", "Ana Ribeiro", "ADMIN", password));
        User manager = users.save(user("manager@example.com", "Miguel Santos", "MANAGER", password));
        User dev = users.save(user("user@example.com", "Joana Costa", "USER", password));
        User analyst = users.save(user("rui@example.com", "Rui Almeida", "USER", password));

        Client tech = clients.save(client("Tech Solutions Lda", "501234567", "contacto@techsolutions.pt",
                "+351 21 123 4567", "Rua da Inovação 10", "Lisboa"));
        Client digital = clients.save(client("Digital Services SA", "502345678", "geral@digitalservices.pt",
                "+351 22 987 6543", "Avenida da Boavista 1200", "Porto"));
        Client partners = clients.save(client("Enterprise Partners", "503456789", "hello@enterprisepartners.pt",
                "+351 275 555 666", "Rua Marquês d'Ávila e Bolama 20", "Covilhã"));
        Client logistics = clients.save(client("Atlântico Logística", "504567890", "ops@atlanticolog.pt",
                "+351 21 444 7788", "Parque Industrial do Seixal, Lote 7", "Seixal"));
        Client health = clients.save(client("Clínica Vida Nova", "505678901", "admin@vidanova.pt",
                "+351 239 800 900", "Praça da República 5", "Coimbra"));

        LocalDate today = LocalDate.now();
        tasks.save(task("Implementar autenticação JWT", "Login seguro com tokens JWT e perfis de acesso.",
                TaskStatus.COMPLETED, TaskPriority.HIGH, today.minusDays(20), admin, tech));
        tasks.save(task("Desenhar protótipo da interface", "Wireframes e protótipo navegável para validação com o cliente.",
                TaskStatus.IN_PROGRESS, TaskPriority.HIGH, today.plusDays(3), dev, tech));
        tasks.save(task("Testes automatizados do backend", "Cobertura dos serviços principais com JUnit e Mockito.",
                TaskStatus.PENDING, TaskPriority.MEDIUM, today.plusDays(12), analyst, digital));
        tasks.save(task("Pipeline de CI/CD", "Build, testes e deploy automático via GitHub Actions.",
                TaskStatus.PENDING, TaskPriority.CRITICAL, today.minusDays(2), manager, digital));
        tasks.save(task("Documentar API REST", "Documentação dos endpoints com exemplos de pedidos e respostas.",
                TaskStatus.IN_PROGRESS, TaskPriority.MEDIUM, today.plusDays(6), dev, partners));
        tasks.save(task("Otimizar consultas à base de dados", "Analisar planos de execução e criar índices em falta.",
                TaskStatus.PENDING, TaskPriority.LOW, today.plusDays(25), admin, partners));
        tasks.save(task("Migração de inventário", "Migrar dados do sistema legado para a nova plataforma.",
                TaskStatus.IN_PROGRESS, TaskPriority.CRITICAL, today.plusDays(1), manager, logistics));
        tasks.save(task("Relatório mensal de entregas", "Dashboard com indicadores de entregas e atrasos.",
                TaskStatus.COMPLETED, TaskPriority.MEDIUM, today.minusDays(5), analyst, logistics));
        tasks.save(task("Agendamento online de consultas", "Módulo de marcações com confirmação por email.",
                TaskStatus.PENDING, TaskPriority.HIGH, today.minusDays(1), dev, health));
        tasks.save(task("Conformidade RGPD", "Rever tratamento de dados pessoais e consentimentos.",
                TaskStatus.IN_PROGRESS, TaskPriority.HIGH, today.plusDays(9), admin, health));
        tasks.save(task("Integração com faturação", "Ligação ao software de faturação certificado.",
                TaskStatus.CANCELLED, TaskPriority.LOW, today.minusDays(10), manager, tech));

        log.info("Dados de demonstração criados (4 utilizadores, 5 clientes, 11 tarefas)");
    }

    private static User user(String email, String name, String role, String encodedPassword) {
        User u = new User();
        u.setEmail(email);
        u.setFullName(name);
        u.setRole(role);
        u.setPassword(encodedPassword);
        u.setActive(true);
        return u;
    }

    private static Client client(String name, String taxId, String email, String phone, String address, String city) {
        Client c = new Client();
        c.setName(name);
        c.setTaxId(taxId);
        c.setEmail(email);
        c.setPhone(phone);
        c.setAddress(address);
        c.setCity(city);
        c.setCountry("Portugal");
        return c;
    }

    private static Task task(String title, String description, TaskStatus status, TaskPriority priority,
                             LocalDate dueDate, User owner, Client client) {
        Task t = new Task();
        t.setTitle(title);
        t.setDescription(description);
        t.setStatus(status);
        t.setPriority(priority);
        t.setDueDate(dueDate);
        t.setOwner(owner);
        t.setClient(client);
        return t;
    }
}
