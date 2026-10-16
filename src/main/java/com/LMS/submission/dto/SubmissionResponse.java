
package com.LMS.submission.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record SubmissionResponse(
        Long id,
        Long assignmentId,
        String assignmentTitle,
        Long studentId,
        String studentName,
        String answerText,
        LocalDateTime submittedAt,
        BigDecimal grade,
        String teacherFeedback,
        String fileName,
        String fileContentType,
        Long fileSize,
        String fileDownloadUrl
) {
}



