
package com.LMS.submission.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record GradeSubmissionRequest(

        @NotNull(message = "Grade is required")
        @DecimalMin(value = "0.0", message = "Grade cannot be below 0")
        @DecimalMax(value = "100.0", message = "Grade cannot exceed 100")
        BigDecimal grade,

        @Size(max = 2000, message = "Feedback cannot exceed 2000 characters")
        String teacherFeedback

) {
}

