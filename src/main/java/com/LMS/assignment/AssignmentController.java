package com.LMS.assignment;

import com.LMS.assignment.dto.AssignmentResponse;
import com.LMS.assignment.dto.CreateAssignmentRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

        import java.util.List;

@RestController
@RequestMapping("/api/modules/{moduleId}/assignments")
public class AssignmentController {

    private final AssignmentService assignmentService;

    public AssignmentController(AssignmentService assignmentService) {
        this.assignmentService = assignmentService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AssignmentResponse createAssignment(
            @PathVariable Long moduleId,
            @Valid @RequestBody CreateAssignmentRequest request,
            Authentication authentication) {

        return assignmentService.createAssignment(
                moduleId,
                authentication.getName(),
                request
        );
    }

    @GetMapping
    public List<AssignmentResponse> getModuleAssignments(
            @PathVariable Long moduleId,
            Authentication authentication) {

        return assignmentService.getModuleAssignments(
                moduleId,
                authentication.getName()
        );
    }
}
