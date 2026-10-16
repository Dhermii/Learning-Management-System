package com.LMS.course.module.dto;

import java.time.LocalDateTime;

public record CourseModuleResponse(
        Long id,
        Long courseId,
        String title,
        String description,
        Integer moduleOrder,
        LocalDateTime createdAt
) {}
