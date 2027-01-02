package com.nexo.security;

import com.nexo.model.User;
import com.nexo.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class JwtFilterTest {

    private final JwtProvider jwt = new JwtProvider("a-test-secret-that-is-at-least-32-bytes-long", 60_000);
    private final UserRepository users = mock(UserRepository.class);

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void acceptsATokenWhenThePasswordWasNeverChanged() throws Exception {
        assertThat(signedIn(null)).isTrue();
    }

    @Test
    void acceptsATokenIssuedAfterThePasswordChange() throws Exception {
        assertThat(signedIn(Instant.now().minusSeconds(60))).isTrue();
    }

    @Test
    void refusesATokenIssuedBeforeThePasswordChange() throws Exception {
        assertThat(signedIn(Instant.now().plusSeconds(5))).isFalse();
    }

    private boolean signedIn(Instant passwordChangedAt) throws Exception {
        User user = new User();
        user.setId(1L);
        user.setEmail("ana@example.com");
        user.setRole("USER");
        user.setPasswordChangedAt(passwordChangedAt);
        when(users.findById(1L)).thenReturn(Optional.of(user));
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + jwt.generateToken(1L));
        new JwtFilter(jwt, users).doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
        return SecurityContextHolder.getContext().getAuthentication() != null;
    }
}
