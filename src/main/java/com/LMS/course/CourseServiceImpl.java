package com.LMS.course;

import com.LMS.course.dto.CourseResponse;
import com.LMS.course.dto.CreateCourseRequest;
import com.LMS.user.User;
import com.LMS.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CourseServiceImpl implements CourseService {

    private final CourseRepository courseRepository;
    private final UserRepository userRepository;

    public CourseServiceImpl(
            CourseRepository courseRepository,
            UserRepository userRepository) {
        this.courseRepository = courseRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public CourseResponse createCourse(
            CreateCourseRequest request,
            String teacherEmail) {

        User teacher = userRepository
                .findByEmailIgnoreCase(teacherEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Teacher account not found"));

        if (teacher.getRole() != com.LMS.user.Role.TEACHER) {
            throw new IllegalArgumentException(
                    "Only teachers can create courses");
        }

        String courseCode = request.courseCode().trim();

        if (courseRepository.existsByCourseCodeIgnoreCase(courseCode)) {
            throw new IllegalArgumentException(
                    "Course code is already in use");
        }

        Course course = new Course();
        course.setTitle(request.title().trim());
        course.setCourseCode(courseCode);
        course.setDescription(request.description());
        course.setTeacher(teacher);

        Course savedCourse = courseRepository.save(course);

        return toResponse(savedCourse);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CourseResponse> getAllCourses() {
        return courseRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private CourseResponse toResponse(Course course) {
        User teacher = course.getTeacher();

        return new CourseResponse(
                course.getId(),
                course.getTitle(),
                course.getCourseCode(),
                course.getDescription(),
                teacher.getId(),
                teacher.getFirstName() + " " + teacher.getLastName(),
                course.getCreatedAt()
        );
    }
}
