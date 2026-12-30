package com.nexo.service;

import com.nexo.dto.AuthRequest;
import com.nexo.dto.AuthResponse;
import com.nexo.dto.RegisterRequest;
import com.nexo.dto.UserResponse;
import com.nexo.exception.ApiException;
import com.nexo.model.User;
import com.nexo.repository.UserRepository;
import com.nexo.security.JwtProvider;
import com.nexo.security.LoginAttemptService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Optional;

@Service
@Transactional
public class AuthService {

    private final UserRepository userRepository;
    private final JwtProvider jwtProvider;
    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptService loginAttempts;
    private final String dummyHash;

    public AuthService(UserRepository userRepository, JwtProvider jwtProvider,
                       PasswordEncoder passwordEncoder, LoginAttemptService loginAttempts) {
        this.userRepository = userRepository;
        this.jwtProvider = jwtProvider;
        this.passwordEncoder = passwordEncoder;
        this.loginAttempts = loginAttempts;
        this.dummyHash = passwordEncoder.encode("timing-equalization");
    }

    public AuthResponse login(AuthRequest request, String clientIp) {
        String email = normalizeEmail(request.email());
        String attemptKey = clientIp + "|" + email;
        // Conta a tentativa antes de verificar a senha: contada depois, muitos pedidos em paralelo passavam todos o limite
        loginAttempts.recordFailure(attemptKey);

        Optional<User> user = userRepository.findByEmail(email);
        // Compara sempre com um hash, mesmo sem utilizador, para não revelar pelo tempo de resposta quais emails existem
        boolean valid = passwordEncoder.matches(request.password(), user.map(User::getPassword).orElse(dummyHash))
                && user.isPresent();

        if (!valid) {
            throw ApiException.unauthorized("Email ou senha incorretos");
        }
        loginAttempts.recordSuccess(attemptKey);
        if (!Boolean.TRUE.equals(user.get().getActive())) {
            throw ApiException.unauthorized("Esta conta está desativada");
        }

        return AuthResponse.of(jwtProvider.generateToken(user.get().getId()), user.get());
    }

    public AuthResponse register(RegisterRequest request, String clientIp) {
        checkPasswordLength(request.password());
        // Cada cadastro conta como tentativa: 5 por IP e o IP fica 15 min bloqueado (trava robôs)
        String attemptKey = "register|" + clientIp;
        loginAttempts.checkAllowed(attemptKey);
        loginAttempts.recordFailure(attemptKey);

        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("Este email já está registado");
        }

        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setFullName(request.fullName().trim());
        user.setRole("USER");
        user.setActive(true);
        User saved = userRepository.save(user);

        return AuthResponse.of(jwtProvider.generateToken(saved.getId()), saved);
    }

    @Transactional(readOnly = true)
    public UserResponse me(String email) {
        return userRepository.findByEmail(email)
                .map(UserResponse::from)
                .orElseThrow(() -> ApiException.unauthorized("Sessão inválida"));
    }

    /** O bcrypt só usa 72 bytes e o Spring recusa cifrar mais. Uma letra com acento ocupa dois. */
    static void checkPasswordLength(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw ApiException.badRequest("Senha demasiado longa");
        }
    }

    static String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase();
    }
}
