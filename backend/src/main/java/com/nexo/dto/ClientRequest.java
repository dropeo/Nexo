package com.nexo.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ClientRequest(
    @NotBlank(message = "Nome é obrigatório")
    @Size(max = 150, message = "Nome demasiado longo")
    String name,

    @NotBlank(message = "NIF é obrigatório")
    @Size(max = 20, message = "NIF demasiado longo")
    String taxId,

    @Email(message = "Email inválido")
    String email,

    @Size(max = 30, message = "Telefone demasiado longo")
    String phone,

    String address,
    String city,
    String country
) {}
