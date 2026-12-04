package com.nexo.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AuthRequest(
    @NotBlank(message = "Email é obrigatório")
    @Email(message = "Email inválido")
    @Size(max = 254, message = "Email demasiado longo")
    String email,

    @NotBlank(message = "Senha é obrigatória")
    @Size(max = 72, message = "Senha demasiado longa")
    String password
) {}
