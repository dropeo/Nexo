package com.nexo.dto;

import com.nexo.model.User;

import java.time.LocalDateTime;

public record UserResponse(
    Long id,
    String email,
    String fullName,
    String role,
    Boolean active,
    LocalDateTime createdAt
) {
    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getEmail(), user.getFullName(),
                user.getRole(), user.getActive(), user.getCreatedAt());
    }
}
