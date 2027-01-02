package com.nexo.security;

import com.nexo.model.User;
import com.nexo.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * O utilizador é recarregado da base de dados em cada pedido, para que uma conta
 * desativada, eliminada, com perfil alterado ou com senha nova perca o acesso de imediato,
 * sem esperar que o token expire.
 */
public class JwtFilter extends OncePerRequestFilter {

    private static final String BEARER = "Bearer ";

    private final JwtProvider jwtProvider;
    private final UserRepository userRepository;

    public JwtFilter(JwtProvider jwtProvider, UserRepository userRepository) {
        this.jwtProvider = jwtProvider;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");

        if (header != null && header.startsWith(BEARER)) {
            jwtProvider.parse(header.substring(BEARER.length()))
                    .flatMap(session -> userRepository.findById(session.userId())
                            .filter(user -> Boolean.TRUE.equals(user.getActive()))
                            .filter(user -> isCurrent(session, user)))
                    .ifPresent(user -> SecurityContextHolder.getContext().setAuthentication(
                            new UsernamePasswordAuthenticationToken(
                                    user.getEmail(), null,
                                    List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole())))));
        }

        chain.doFilter(request, response);
    }

    /** Mudar a senha termina as sessões antigas. A data do token só tem segundos, por isso a da senha é truncada. */
    private static boolean isCurrent(JwtProvider.Session session, User user) {
        return user.getPasswordChangedAt() == null
                || !session.issuedAt().isBefore(user.getPasswordChangedAt().truncatedTo(ChronoUnit.SECONDS));
    }
}
