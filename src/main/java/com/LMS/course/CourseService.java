package com.LMS.course;

import com.LMS.course.dto.CourseResponse;
import com.LMS.course.dto.CreateCourseRequest;

import java.util.List;

public interface CourseService {

    CourseResponse createCourse(
            CreateCourseRequest request,
            String teacherEmail
    );

    List<CourseResponse> getAllCourses();
}
