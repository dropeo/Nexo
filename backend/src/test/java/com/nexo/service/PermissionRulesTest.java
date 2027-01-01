package com.nexo.service;

import com.nexo.dto.TaskRequest;
import com.nexo.dto.UserRequest;
import com.nexo.exception.ApiException;
import com.nexo.model.Client;
import com.nexo.model.Task;
import com.nexo.model.Task.TaskPriority;
import com.nexo.model.Task.TaskStatus;
import com.nexo.model.User;
import com.nexo.repository.TaskRepository;
import com.nexo.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

class PermissionRulesTest {

    private final TaskRepository tasks = mock(TaskRepository.class);
    private final UserRepository users = mock(UserRepository.class);
    private final ClientService clients = mock(ClientService.class);
    private final TaskService taskService = new TaskService(tasks, users, clients);
    private final UserService userService = new UserService(users, tasks, new BCryptPasswordEncoder(4));

    private final User admin = user(1L, "admin@example.com", "ADMIN");
    private final User joana = user(2L, "joana@example.com", "USER");
    private final User rui = user(3L, "rui@example.com", "USER");

    @Test
    void regularUserCannotDeleteSomeoneElsesTask() {
        stubTaskOwnedBy(rui);
        when(users.findByEmail(joana.getEmail())).thenReturn(Optional.of(joana));

        assertThatThrownBy(() -> taskService.delete(10L, joana.getEmail()))
                .extracting(e -> ((ApiException) e).getStatus())
                .isEqualTo(HttpStatus.FORBIDDEN);
        verify(tasks, never()).delete(any());
    }

    @Test
    void regularUserCanDeleteOwnTask() {
        Task task = stubTaskOwnedBy(joana);
        when(users.findByEmail(joana.getEmail())).thenReturn(Optional.of(joana));

        assertThatCode(() -> taskService.delete(10L, joana.getEmail())).doesNotThrowAnyException();
        verify(tasks).delete(task);
    }

    @Test
    void adminCanDeleteAnyTask() {
        Task task = stubTaskOwnedBy(rui);
        when(users.findByEmail(admin.getEmail())).thenReturn(Optional.of(admin));

        taskService.delete(10L, admin.getEmail());

        verify(tasks).delete(task);
    }

    @Test
    void editingATaskWithoutOwnerStatusOrPriorityKeepsThem() {
        Task task = stubTaskOwnedBy(rui);
        task.setStatus(TaskStatus.COMPLETED);
        task.setPriority(TaskPriority.HIGH);
        when(users.findByEmail(joana.getEmail())).thenReturn(Optional.of(joana));
        when(clients.find(5L)).thenReturn(task.getClient());
        when(tasks.save(task)).thenReturn(task);

        taskService.update(10L, new TaskRequest("Novo título", null, null, null, null, 5L, null), joana.getEmail());

        assertThat(task.getTitle()).isEqualTo("Novo título");
        assertThat(task.getOwner()).isSameAs(rui);
        assertThat(task.getStatus()).isEqualTo(TaskStatus.COMPLETED);
        assertThat(task.getPriority()).isEqualTo(TaskPriority.HIGH);
    }

    @Test
    void adminCannotDeleteOwnAccount() {
        when(users.findById(1L)).thenReturn(Optional.of(admin));

        assertThatThrownBy(() -> userService.delete(1L, admin.getEmail()))
                .hasMessage("Não pode eliminar a sua própria conta");
    }

    @Test
    void adminCannotRemoveOwnAdminRole() {
        when(users.findById(1L)).thenReturn(Optional.of(admin));

        assertThatThrownBy(() -> userService.update(1L,
                new UserRequest("Admin", admin.getEmail(), "USER", true, null), admin.getEmail()))
                .extracting(e -> ((ApiException) e).getStatus())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void userWithTasksCannotBeDeleted() {
        when(users.findById(2L)).thenReturn(Optional.of(joana));
        when(tasks.existsByOwnerId(2L)).thenReturn(true);

        assertThatThrownBy(() -> userService.delete(2L, admin.getEmail()))
                .extracting(e -> ((ApiException) e).getStatus())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    private Task stubTaskOwnedBy(User owner) {
        Task task = new Task();
        task.setId(10L);
        task.setOwner(owner);
        task.setClient(new Client());
        when(tasks.findById(10L)).thenReturn(Optional.of(task));
        return task;
    }

    private static User user(Long id, String email, String role) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setFullName(email);
        u.setRole(role);
        u.setActive(true);
        return u;
    }
}
