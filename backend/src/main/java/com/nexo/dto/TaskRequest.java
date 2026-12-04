package com.nexo.dto;

import com.nexo.model.Task.TaskPriority;
import com.nexo.model.Task.TaskStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record TaskRequest(
    @NotBlank(message = "Título é obrigatório")
    @Size(max = 200, message = "Título demasiado longo")
    String title,

    @Size(max = 5000, message = "Descrição demasiado longa")
    String description,

    TaskStatus status,
    TaskPriority priority,
    LocalDate dueDate,

    @NotNull(message = "Cliente é obrigatório")
    Long clientId,

    Long ownerId
) {}
