
package com.LMS.enrollment;

import com.LMS.enrollment.dto.EnrollmentResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/enrollments")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @PostMapping("/{courseId}")
    @ResponseStatus(HttpStatus.CREATED)
    public EnrollmentResponse enroll(
            @PathVariable Long courseId,
            Authentication authentication) {

        return enrollmentService.enrollInCourse(
                authentication.getName(), courseId);
    }

    @GetMapping("/my")
    public List<EnrollmentResponse> getMyEnrollments(
            Authentication authentication) {

        return enrollmentService.getMyEnrollments(
                authentication.getName());
    }
}
