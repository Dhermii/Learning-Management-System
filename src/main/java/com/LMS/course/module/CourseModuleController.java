package com.LMS.course.module;

import com.LMS.course.module.dto.CourseModuleRequest;
import com.LMS.course.module.dto.CourseModuleResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

        import java.util.List;

@RestController
@RequestMapping("/api/courses/{courseId}/modules")
public class CourseModuleController {

    private final CourseModuleService moduleService;

    public CourseModuleController(CourseModuleService moduleService) {
        this.moduleService = moduleService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CourseModuleResponse createModule(
            @PathVariable Long courseId,
            @Valid @RequestBody CourseModuleRequest request,
            Authentication authentication) {

        return moduleService.createModule(
                courseId,
                authentication.getName(),
                request
        );
    }

    @GetMapping
    public List<CourseModuleResponse> getModules(
            @PathVariable Long courseId,
            Authentication authentication) {

        return moduleService.getCourseModules(
                courseId,
                authentication.getName()
        );
    }
}
