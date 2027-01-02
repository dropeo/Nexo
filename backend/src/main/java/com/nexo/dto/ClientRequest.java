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
    @Size(max = 254, message = "Email demasiado longo")
    String email,

    @Size(max = 30, message = "Telefone demasiado longo")
    String phone,

    @Size(max = 255, message = "Morada demasiado longa")
    String address,

    @Size(max = 100, message = "Cidade demasiado longa")
    String city,

    @Size(max = 100, message = "País demasiado longo")
    String country
) {}
