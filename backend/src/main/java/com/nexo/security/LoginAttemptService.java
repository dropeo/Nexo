package com.nexo.security;

import com.nexo.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Bloqueia temporariamente uma combinação IP + email após várias falhas de login seguidas.
 * Em memória: suficiente para uma instância; com várias réplicas passaria para Redis.
 */
@Component
public class LoginAttemptService {

    static final int MAX_FAILURES = 5;
    static final Duration LOCK_DURATION = Duration.ofMinutes(15);
    private static final int CLEANUP_THRESHOLD = 10_000;

    private record Attempts(int failures, Instant lockedUntil, Instant lastFailure) {}

    private final Map<String, Attempts> attempts = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginAttemptService() {
        this(Clock.systemUTC());
    }

    LoginAttemptService(Clock clock) {
        this.clock = clock;
    }

    public void checkAllowed(String key) {
        Attempts a = attempts.get(key);
        Instant now = clock.instant();
        if (a != null && a.lockedUntil() != null && now.isBefore(a.lockedUntil())) {
            throw locked(now, a.lockedUntil());
        }
    }

    private static ApiException locked(Instant now, Instant until) {
        long minutes = Math.max(1, (Duration.between(now, until).toSeconds() + 59) / 60);
        return new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                "Demasiadas tentativas falhadas. Tente novamente dentro de " + minutes + " min.");
    }

    /** Conta uma tentativa. Se a chave já estiver bloqueada recusa-a, para o bloqueio não ser recomeçado. */
    public void recordFailure(String key) {
        Instant now = clock.instant();
        attempts.compute(key, (k, a) -> {
            if (a != null && a.lockedUntil() != null && now.isBefore(a.lockedUntil())) {
                throw locked(now, a.lockedUntil());
            }
            int failures = (a == null || isExpired(a, now)) ? 1 : a.failures() + 1;
            return failures >= MAX_FAILURES
                    ? new Attempts(0, now.plus(LOCK_DURATION), now)
                    : new Attempts(failures, null, now);
        });
        if (attempts.size() > CLEANUP_THRESHOLD) {
            attempts.values().removeIf(a -> isExpired(a, now));
        }
    }

    public void recordSuccess(String key) {
        attempts.remove(key);
    }

    private static boolean isExpired(Attempts a, Instant now) {
        Instant reference = a.lockedUntil() != null ? a.lockedUntil() : a.lastFailure().plus(LOCK_DURATION);
        return now.isAfter(reference);
    }
}
