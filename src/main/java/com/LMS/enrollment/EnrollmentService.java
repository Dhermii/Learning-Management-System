package com.LMS.enrollment;

import com.LMS.enrollment.dto.EnrollmentResponse;

import java.util.List;

public interface EnrollmentService {

    EnrollmentResponse enrollInCourse(
            String studentEmail,
            Long courseId
    );

    List<EnrollmentResponse> getMyEnrollments(String studentEmail);
}