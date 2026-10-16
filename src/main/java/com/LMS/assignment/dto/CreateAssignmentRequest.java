package com.LMS.assignment.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record CreateAssignmentRequest(

        @NotBlank
        @Size(max = 150)
        String title,

        @Size(max = 5000)
        String description,

        @NotNull
        @Future
        LocalDateTime dueDate
) {
}
