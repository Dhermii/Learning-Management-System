package com.LMS.assignment;

import com.LMS.assignment.dto.AssignmentResponse;
import com.LMS.assignment.dto.CreateAssignmentRequest;

import java.util.List;

public interface AssignmentService {

    AssignmentResponse createAssignment(
            Long moduleId,
            String teacherEmail,
            CreateAssignmentRequest request
    );

    List<AssignmentResponse> getModuleAssignments(
            Long moduleId,
            String userEmail
    );
}
