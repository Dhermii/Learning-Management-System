package com.LMS.course.module;

import com.LMS.course.module.dto.CourseModuleRequest;
import com.LMS.course.module.dto.CourseModuleResponse;

import java.util.List;

public interface CourseModuleService {

    CourseModuleResponse createModule(
            Long courseId,
            String teacherEmail,
            CourseModuleRequest request
    );

    List<CourseModuleResponse> getCourseModules(
            Long courseId,
            String userEmail
    );
}
