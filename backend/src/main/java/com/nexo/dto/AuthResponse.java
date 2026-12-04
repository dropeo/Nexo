package com.nexo.dto;

import com.nexo.model.User;

public record AuthResponse(String token, UserResponse user) {

    public static AuthResponse of(String token, User user) {
        return new AuthResponse(token, UserResponse.from(user));
    }
}
