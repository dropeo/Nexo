package com.nexo.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;

@Component
public class JwtProvider {

    private static final Logger log = LoggerFactory.getLogger(JwtProvider.class);
    private static final String ISSUER = "nexo";
    private static final int MIN_SECRET_BYTES = 32;

    private final SecretKey key;
    private final long expirationMs;
    // O parser é imutável e thread-safe: criado uma vez em vez de em cada pedido autenticado
    private final JwtParser parser;

    public JwtProvider(@Value("${jwt.secret:}") String secret,
                       @Value("${jwt.expiration:28800000}") long expirationMs) {
        this.key = buildKey(secret);
        this.expirationMs = expirationMs;
        this.parser = Jwts.parser().verifyWith(key).requireIssuer(ISSUER).build();
    }

    private static SecretKey buildKey(String secret) {
        if (secret == null || secret.isBlank()) {
            log.warn("JWT_SECRET não definido: a usar uma chave aleatória. As sessões terminam a cada reinício.");
            byte[] random = new byte[64];
            new SecureRandom().nextBytes(random);
            return Keys.hmacShaKeyFor(random);
        }
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("JWT_SECRET deve ter pelo menos " + MIN_SECRET_BYTES + " bytes");
        }
        return Keys.hmacShaKeyFor(bytes);
    }

    public String generateToken(Long userId) {
        Date now = new Date();
        return Jwts.builder()
                .issuer(ISSUER)
                .subject(String.valueOf(userId))
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expirationMs))
                .signWith(key)
                .compact();
    }

    /** Dados de um token válido. */
    public record Session(Long userId, Instant issuedAt) {}

    public Optional<Long> parseUserId(String token) {
        return parse(token).map(Session::userId);
    }

    /** Devolve a sessão se a assinatura, o emissor e a validade estiverem corretos. */
    public Optional<Session> parse(String token) {
        try {
            Claims claims = parser.parseSignedClaims(token).getPayload();
            return Optional.of(new Session(Long.parseLong(claims.getSubject()), claims.getIssuedAt().toInstant()));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
