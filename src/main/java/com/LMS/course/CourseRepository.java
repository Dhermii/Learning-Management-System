package com.LMS.course;

import org.springframework.data.jpa.repository.JpaRepository;

    public interface CourseRepository extends JpaRepository<Course, Long> {

        boolean existsByCourseCodeIgnoreCase(String courseCode);
}
