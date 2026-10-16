package com.LMS.enrollment.dto;

import java.time.LocalDateTime;

public record EnrollmentResponse(
        Long id,
        Long courseId,
        String courseTitle,
        String courseCode,
        LocalDateTime enrolledAt
) {}
