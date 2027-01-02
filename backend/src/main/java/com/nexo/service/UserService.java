package com.nexo.service;

import com.nexo.dto.UserRequest;
import com.nexo.dto.UserResponse;
import com.nexo.exception.ApiException;
import com.nexo.model.User;
import com.nexo.repository.TaskRepository;
import com.nexo.repository.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@Transactional
public class UserService {

    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, TaskRepository taskRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAll() {
        return userRepository.findAll(Sort.by("fullName")).stream().map(UserResponse::from).toList();
    }

    public UserResponse create(UserRequest request) {
        String email = AuthService.normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("Este email já está registado");
        }
        if (request.password() == null || request.password().isBlank()) {
            throw ApiException.badRequest("Senha é obrigatória");
        }
        AuthService.checkPasswordLength(request.password());
        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setFullName(request.fullName().trim());
        user.setRole(request.role());
        user.setActive(request.active() == null || request.active());
        return UserResponse.from(userRepository.save(user));
    }

    public UserResponse update(Long id, UserRequest request, String currentUserEmail) {
        User user = find(id);
        String email = AuthService.normalizeEmail(request.email());
        if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
            throw ApiException.conflict("Este email já está registado");
        }
        boolean self = user.getEmail().equals(currentUserEmail);
        if (self && (!"ADMIN".equals(request.role()) || Boolean.FALSE.equals(request.active()))) {
            throw ApiException.badRequest("Não pode remover o seu próprio acesso de administrador");
        }
        if (self && !email.equals(user.getEmail())) {
            throw ApiException.badRequest("Não pode alterar o seu próprio email");
        }
        user.setEmail(email);
        user.setFullName(request.fullName().trim());
        user.setRole(request.role());
        if (request.active() != null) {
            user.setActive(request.active());
        }
        if (request.password() != null && !request.password().isBlank()) {
            AuthService.checkPasswordLength(request.password());
            user.setPassword(passwordEncoder.encode(request.password()));
            user.setPasswordChangedAt(Instant.now());
        }
        return UserResponse.from(userRepository.save(user));
    }

    public void delete(Long id, String currentUserEmail) {
        User user = find(id);
        if (user.getEmail().equals(currentUserEmail)) {
            throw ApiException.badRequest("Não pode eliminar a sua própria conta");
        }
        if (taskRepository.existsByOwnerId(id)) {
            throw ApiException.conflict("Este utilizador tem tarefas atribuídas. Reatribua-as ou desative a conta.");
        }
        userRepository.delete(user);
    }

    private User find(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Utilizador não encontrado"));
    }
}
