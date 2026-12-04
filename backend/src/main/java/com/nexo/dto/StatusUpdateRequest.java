package com.nexo.dto;

import com.nexo.model.Task.TaskStatus;
import jakarta.validation.constraints.NotNull;

public record StatusUpdateRequest(
    @NotNull(message = "Estado é obrigatório")
    TaskStatus status
) {}
