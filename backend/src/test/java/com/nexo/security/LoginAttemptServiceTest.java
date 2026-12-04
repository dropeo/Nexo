package com.nexo.security;

import com.nexo.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LoginAttemptServiceTest {

    private static final String KEY = "10.0.0.1|ana@example.com";

    private final MutableClock clock = new MutableClock();
    private final LoginAttemptService service = new LoginAttemptService(clock);

    @Test
    void allowsAttemptsBelowTheLimit() {
        for (int i = 0; i < LoginAttemptService.MAX_FAILURES - 1; i++) {
            service.recordFailure(KEY);
        }
        assertThatCode(() -> service.checkAllowed(KEY)).doesNotThrowAnyException();
    }

    @Test
    void locksAfterTooManyFailures() {
        failMaxTimes();

        assertThatThrownBy(() -> service.checkAllowed(KEY))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getStatus())
                .isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
    }

    @Test
    void lockIsScopedToTheKey() {
        failMaxTimes();

        assertThatCode(() -> service.checkAllowed("10.0.0.2|ana@example.com")).doesNotThrowAnyException();
    }

    @Test
    void lockExpires() {
        failMaxTimes();
        clock.advance(LoginAttemptService.LOCK_DURATION.plusSeconds(1));

        assertThatCode(() -> service.checkAllowed(KEY)).doesNotThrowAnyException();
    }

    @Test
    void successResetsTheCounter() {
        for (int i = 0; i < LoginAttemptService.MAX_FAILURES - 1; i++) {
            service.recordFailure(KEY);
        }
        service.recordSuccess(KEY);
        service.recordFailure(KEY);

        assertThatCode(() -> service.checkAllowed(KEY)).doesNotThrowAnyException();
    }

    private void failMaxTimes() {
        for (int i = 0; i < LoginAttemptService.MAX_FAILURES; i++) {
            service.recordFailure(KEY);
        }
    }

    private static class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-01-01T10:00:00Z");

        void advance(Duration d) {
            now = now.plus(d);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
