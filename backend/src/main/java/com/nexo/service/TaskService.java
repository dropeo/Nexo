package com.nexo.service;

import com.nexo.dto.TaskRequest;
import com.nexo.dto.TaskResponse;
import com.nexo.exception.ApiException;
import com.nexo.model.Task;
import com.nexo.model.Task.TaskStatus;
import com.nexo.model.User;
import com.nexo.repository.TaskRepository;
import com.nexo.repository.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final ClientService clientService;

    public TaskService(TaskRepository taskRepository, UserRepository userRepository, ClientService clientService) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.clientService = clientService;
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getAll() {
        return taskRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream()
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse getById(Long id) {
        return TaskResponse.from(find(id));
    }

    public TaskResponse create(TaskRequest request, String currentUserEmail) {
        Task task = new Task();
        apply(task, request, currentUserEmail);
        return TaskResponse.from(taskRepository.save(task));
    }

    public TaskResponse update(Long id, TaskRequest request, String currentUserEmail) {
        Task task = find(id);
        apply(task, request, currentUserEmail);
        return TaskResponse.from(taskRepository.save(task));
    }

    public TaskResponse updateStatus(Long id, TaskStatus status) {
        Task task = find(id);
        task.setStatus(status);
        return TaskResponse.from(taskRepository.save(task));
    }

    public void delete(Long id, String currentUserEmail) {
        Task task = find(id);
        User current = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> ApiException.unauthorized("Sessão inválida"));
        boolean isOwner = task.getOwner().getId().equals(current.getId());
        if (!isOwner && "USER".equals(current.getRole())) {
            throw ApiException.forbidden("Só pode eliminar tarefas atribuídas a si");
        }
        taskRepository.delete(task);
    }

    private Task find(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Tarefa não encontrada"));
    }

    private void apply(Task task, TaskRequest r, String currentUserEmail) {
        task.setTitle(r.title().trim());
        task.setDescription(ClientService.blankToNull(r.description()));
        // O que não vier no pedido fica como estava; uma tarefa nova já nasce PENDING e MEDIUM
        if (r.status() != null) {
            task.setStatus(r.status());
        }
        if (r.priority() != null) {
            task.setPriority(r.priority());
        }
        task.setDueDate(r.dueDate());
        task.setClient(clientService.find(r.clientId()));
        if (r.ownerId() != null || task.getOwner() == null) {
            task.setOwner(resolveOwner(r.ownerId(), currentUserEmail));
        }
    }

    private User resolveOwner(Long ownerId, String currentUserEmail) {
        if (ownerId != null) {
            return userRepository.findById(ownerId)
                    .orElseThrow(() -> ApiException.badRequest("Responsável não encontrado"));
        }
        return userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> ApiException.unauthorized("Sessão inválida"));
    }
}
