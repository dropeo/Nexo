package com.nexo.security;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtProviderTest {

    private static final String SECRET = "a-test-secret-that-is-at-least-32-bytes-long";

    @Test
    void generatedTokenResolvesToSameUserId() {
        JwtProvider provider = new JwtProvider(SECRET, 60_000);

        String token = provider.generateToken(42L);

        assertThat(provider.parseUserId(token)).contains(42L);
    }

    @Test
    void tokenSignedWithAnotherKeyIsRejected() {
        String token = new JwtProvider("another-secret-that-is-at-least-32-bytes", 60_000).generateToken(1L);

        assertThat(new JwtProvider(SECRET, 60_000).parseUserId(token)).isEmpty();
    }

    @Test
    void tamperedTokenIsRejected() {
        JwtProvider provider = new JwtProvider(SECRET, 60_000);
        String token = provider.generateToken(1L);
        String[] parts = token.split("\\.");
        char first = parts[2].charAt(0);
        String tampered = parts[0] + "." + parts[1] + "." + (first == 'A' ? 'B' : 'A') + parts[2].substring(1);

        assertThat(provider.parseUserId(tampered)).isEmpty();
    }

    @Test
    void expiredTokenIsRejected() {
        JwtProvider provider = new JwtProvider(SECRET, -1_000);

        assertThat(provider.parseUserId(provider.generateToken(1L))).isEmpty();
    }

    @Test
    void garbageIsRejected() {
        assertThat(new JwtProvider(SECRET, 60_000).parseUserId("not-a-jwt")).isEmpty();
    }

    @Test
    void shortSecretFailsFast() {
        assertThatThrownBy(() -> new JwtProvider("too-short", 60_000))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void missingSecretFallsBackToRandomKey() {
        JwtProvider a = new JwtProvider("", 60_000);
        JwtProvider b = new JwtProvider("", 60_000);

        String token = a.generateToken(7L);

        assertThat(a.parseUserId(token)).contains(7L);
        assertThat(b.parseUserId(token)).isEmpty();
    }
}
