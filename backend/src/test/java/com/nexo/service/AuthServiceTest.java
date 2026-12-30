package com.nexo.service;

import com.nexo.dto.AuthRequest;
import com.nexo.dto.AuthResponse;
import com.nexo.dto.RegisterRequest;
import com.nexo.exception.ApiException;
import com.nexo.model.User;
import com.nexo.repository.UserRepository;
import com.nexo.security.JwtProvider;
import com.nexo.security.LoginAttemptService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class AuthServiceTest {

    private static final String IP = "203.0.113.7";

    private final UserRepository users = mock(UserRepository.class);
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private final JwtProvider jwt = new JwtProvider("a-test-secret-that-is-at-least-32-bytes-long", 60_000);
    private final LoginAttemptService attempts = spy(new LoginAttemptService());
    private AuthService service;
    private User ana;

    @BeforeEach
    void setUp() {
        service = new AuthService(users, jwt, encoder, attempts);
        ana = new User();
        ana.setId(1L);
        ana.setEmail("ana@example.com");
        ana.setFullName("Ana Ribeiro");
        ana.setRole("ADMIN");
        ana.setPassword(encoder.encode("correct-password"));
        ana.setActive(true);
    }

    @Test
    void loginWithValidCredentialsReturnsTokenForUser() {
        when(users.findByEmail("ana@example.com")).thenReturn(Optional.of(ana));

        AuthResponse response = service.login(new AuthRequest("  Ana@Example.com ", "correct-password"), IP);

        assertThat(jwt.parseUserId(response.token())).contains(1L);
        assertThat(response.user().email()).isEqualTo("ana@example.com");
        verify(attempts).recordSuccess(IP + "|ana@example.com");
    }

    @Test
    void wrongPasswordAndUnknownEmailGiveTheSameError() {
        when(users.findByEmail("ana@example.com")).thenReturn(Optional.of(ana));
        when(users.findByEmail("ghost@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.login(new AuthRequest("ana@example.com", "wrong"), IP))
                .hasMessage("Email ou senha incorretos");
        assertThatThrownBy(() -> service.login(new AuthRequest("ghost@example.com", "wrong"), IP))
                .hasMessage("Email ou senha incorretos");
        verify(attempts, times(2)).recordFailure(anyString());
    }

    @Test
    void repeatedFailuresLockTheAccountForThatIp() {
        when(users.findByEmail("ana@example.com")).thenReturn(Optional.of(ana));
        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> service.login(new AuthRequest("ana@example.com", "wrong"), IP));
        }

        assertThatThrownBy(() -> service.login(new AuthRequest("ana@example.com", "correct-password"), IP))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getStatus())
                .isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
    }

    @Test
    void attemptsThatArriveWhileOthersAreBeingCheckedAlsoCount() {
        int[] checked = {0};
        AuthService[] slow = new AuthService[1];
        PasswordEncoder slowEncoder = mock(PasswordEncoder.class);
        // Cada verificação faz entrar outra tentativa antes de terminar, como num ataque em paralelo
        when(slowEncoder.matches(any(), any())).thenAnswer(inv -> {
            if (++checked[0] < 20) {
                assertThatThrownBy(() -> slow[0].login(new AuthRequest("ana@example.com", "wrong"), IP));
            }
            return false;
        });
        slow[0] = new AuthService(users, jwt, slowEncoder, new LoginAttemptService());
        when(users.findByEmail("ana@example.com")).thenReturn(Optional.of(ana));

        assertThatThrownBy(() -> slow[0].login(new AuthRequest("ana@example.com", "wrong"), IP))
                .hasMessage("Email ou senha incorretos");
        assertThat(checked[0]).isEqualTo(5);
    }

    @Test
    void inactiveUserCannotLogIn() {
        ana.setActive(false);
        when(users.findByEmail("ana@example.com")).thenReturn(Optional.of(ana));

        assertThatThrownBy(() -> service.login(new AuthRequest("ana@example.com", "correct-password"), IP))
                .hasMessage("Esta conta está desativada");
    }

    @Test
    void registerAlwaysCreatesRegularUserWithHashedPassword() {
        when(users.existsByEmail("new@example.com")).thenReturn(false);
        when(users.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(9L);
            return u;
        });

        AuthResponse response = service.register(new RegisterRequest("Novo", "New@Example.com", "secret-pass"), "10.0.0.1");

        assertThat(response.user().role()).isEqualTo("USER");
        verify(users).save(argThat(u -> !u.getPassword().equals("secret-pass")
                && encoder.matches("secret-pass", u.getPassword())));
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(users.existsByEmail("ana@example.com")).thenReturn(true);

        assertThatThrownBy(() -> service.register(new RegisterRequest("Ana", "ana@example.com", "secret-pass"), "10.0.0.1"))
                .extracting(e -> ((ApiException) e).getStatus())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void registerRefusesAPasswordLongerThanBcryptAccepts() {
        // 40 caracteres, mas 80 bytes
        assertThatThrownBy(() -> service.register(new RegisterRequest("Ana", "nova@example.com", "ã".repeat(40)), "10.0.0.1"))
                .extracting(e -> ((ApiException) e).getStatus())
                .isEqualTo(HttpStatus.BAD_REQUEST);
        verify(users, never()).save(any(User.class));
    }

    @Test
    void registerBlocksAnIpAfterFiveSignUps() {
        when(users.existsByEmail(anyString())).thenReturn(false);
        when(users.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        for (int i = 0; i < 5; i++) {
            service.register(new RegisterRequest("Bot", "bot" + i + "@example.com", "secret-pass"), "10.0.0.9");
        }

        assertThatThrownBy(() -> service.register(new RegisterRequest("Bot", "bot5@example.com", "secret-pass"), "10.0.0.9"))
                .extracting(e -> ((ApiException) e).getStatus())
                .isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
        // Outro IP continua a poder registar-se
        service.register(new RegisterRequest("Ana", "ana2@example.com", "secret-pass"), "10.0.0.10");
    }
}
