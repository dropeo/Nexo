package com.nexo.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UserRequest(
    @NotBlank(message = "Nome é obrigatório")
    @Size(max = 100, message = "Nome demasiado longo")
    String fullName,

    @NotBlank(message = "Email é obrigatório")
    @Email(message = "Email inválido")
    @Size(max = 254, message = "Email demasiado longo")
    String email,

    @NotBlank(message = "Perfil é obrigatório")
    @Pattern(regexp = "ADMIN|MANAGER|USER", message = "Perfil inválido")
    String role,

    Boolean active,

    @Size(min = 8, max = 72, message = "A senha deve ter entre 8 e 72 caracteres")
    String password
) {}
