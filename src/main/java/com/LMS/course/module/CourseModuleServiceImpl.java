package com.LMS.course.module;

import com.LMS.course.Course;
import com.LMS.course.CourseRepository;
import com.LMS.course.module.dto.CourseModuleRequest;
import com.LMS.course.module.dto.CourseModuleResponse;
import com.LMS.enrollment.EnrollmentRepository;
import com.LMS.user.Role;
import com.LMS.user.User;
import com.LMS.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CourseModuleServiceImpl implements CourseModuleService {

    private final CourseModuleRepository moduleRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;

    public CourseModuleServiceImpl(
            CourseModuleRepository moduleRepository,
            CourseRepository courseRepository,
            UserRepository userRepository,
            EnrollmentRepository enrollmentRepository) {
        this.moduleRepository = moduleRepository;
        this.courseRepository = courseRepository;
        this.userRepository = userRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Override
    @Transactional
    public CourseModuleResponse createModule(
            Long courseId,
            String teacherEmail,
            CourseModuleRequest request) {

        User teacher = userRepository.findByEmailIgnoreCase(teacherEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("Teacher not found"));

        if (teacher.getRole() != Role.TEACHER) {
            throw new IllegalArgumentException(
                    "Only teachers can create modules");
        }

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Course not found"));

        if (!course.getTeacher().getId().equals(teacher.getId())) {
            throw new IllegalArgumentException(
                    "You can only manage modules for your own courses");
        }

        if (moduleRepository.existsByCourseIdAndModuleOrder(
                courseId, request.moduleOrder())) {
            throw new IllegalArgumentException(
                    "This module order is already used in the course");
        }

        CourseModule module = new CourseModule();
        module.setTitle(request.title().trim());
        module.setDescription(request.description());
        module.setModuleOrder(request.moduleOrder());
        module.setCourse(course);

        return toResponse(moduleRepository.save(module));
    }


    @Override
    @Transactional(readOnly = true)
    public List<CourseModuleResponse> getCourseModules(
            Long courseId,
            String userEmail) {

        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Course not found"));

        // Directors can view modules for administrative purposes.
        boolean isDirector = user.getRole() == Role.DIRECTOR;

        // Teachers can view modules for courses they teach.
        boolean isCourseTeacher =
                user.getRole() == Role.TEACHER
                        && course.getTeacher() != null
                        && course.getTeacher().getId().equals(user.getId());

        // Students can view modules only for courses they are enrolled in.
        boolean isEnrolledStudent =
                user.getRole() == Role.STUDENT
                        && enrollmentRepository.existsByStudentIdAndCourseId(
                        user.getId(), courseId);

        if (!isDirector && !isCourseTeacher && !isEnrolledStudent) {
            throw new IllegalArgumentException(
                    "You are not authorized to view this course's modules");
        }

        return moduleRepository
                .findByCourseIdOrderByModuleOrderAsc(courseId)
                .stream()
                .map(this::toResponse)
                .toList();
    }


    private CourseModuleResponse toResponse(CourseModule module) {
        return new CourseModuleResponse(
                module.getId(),
                module.getCourse().getId(),
                module.getTitle(),
                module.getDescription(),
                module.getModuleOrder(),
                module.getCreatedAt()
        );
    }
}
