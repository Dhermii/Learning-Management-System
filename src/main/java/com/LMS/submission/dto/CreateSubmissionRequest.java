
package com.LMS.submission.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateSubmissionRequest(

        @NotBlank(message = "Answer cannot be empty")
        @Size(max = 10000, message = "Answer cannot exceed 10000 characters")
        String answerText

) {
}

