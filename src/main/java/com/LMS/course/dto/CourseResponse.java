package com.LMS.course.dto;

import java.time.LocalDateTime;

public record CourseResponse(
        Long id,
        String title,
        String courseCode,
        String description,
        Long teacherId,
        String teacherName,
        LocalDateTime createdAt
) {}
