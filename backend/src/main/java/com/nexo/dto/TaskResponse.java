package com.nexo.dto;

import com.nexo.model.Task;
import com.nexo.model.Task.TaskPriority;
import com.nexo.model.Task.TaskStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record TaskResponse(
    Long id,
    String title,
    String description,
    TaskStatus status,
    TaskPriority priority,
    LocalDate dueDate,
    Long clientId,
    String clientName,
    Long ownerId,
    String ownerName,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public static TaskResponse from(Task t) {
        return new TaskResponse(t.getId(), t.getTitle(), t.getDescription(), t.getStatus(), t.getPriority(),
                t.getDueDate(), t.getClient().getId(), t.getClient().getName(),
                t.getOwner().getId(), t.getOwner().getFullName(), t.getCreatedAt(), t.getUpdatedAt());
    }
}
