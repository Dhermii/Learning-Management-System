package com.LMS.assignment.dto;

import java.time.LocalDateTime;

public record AssignmentResponse(
        Long id,
        Long moduleId,
        String moduleTitle,
        String title,
        String description,
        LocalDateTime dueDate,
        LocalDateTime createdAt
) {
}
