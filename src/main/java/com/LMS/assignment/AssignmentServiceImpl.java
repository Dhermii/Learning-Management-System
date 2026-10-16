package com.LMS.assignment;

import com.LMS.assignment.dto.AssignmentResponse;
import com.LMS.assignment.dto.CreateAssignmentRequest;
import com.LMS.course.module.CourseModule;
import com.LMS.course.module.CourseModuleRepository;
import com.LMS.enrollment.EnrollmentRepository;
import com.LMS.user.Role;
import com.LMS.user.User;
import com.LMS.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AssignmentServiceImpl implements AssignmentService {

    private final AssignmentRepository assignmentRepository;
    private final CourseModuleRepository moduleRepository;
    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;

    public AssignmentServiceImpl(
            AssignmentRepository assignmentRepository,
            CourseModuleRepository moduleRepository,
            UserRepository userRepository,
            EnrollmentRepository enrollmentRepository) {

        this.assignmentRepository = assignmentRepository;
        this.moduleRepository = moduleRepository;
        this.userRepository = userRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Override
    @Transactional
    public AssignmentResponse createAssignment(
            Long moduleId,
            String teacherEmail,
            CreateAssignmentRequest request) {

        User teacher = userRepository.findByEmailIgnoreCase(teacherEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("Teacher not found"));

        if (teacher.getRole() != Role.TEACHER) {
            throw new IllegalArgumentException(
                    "Only teachers can create assignments");
        }

        CourseModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Course module not found"));

        if (!module.getCourse().getTeacher().getId()
                .equals(teacher.getId())) {
            throw new IllegalArgumentException(
                    "You can only create assignments for your own courses");
        }

        Assignment assignment = new Assignment();
        assignment.setTitle(request.title().trim());
        assignment.setDescription(request.description());
        assignment.setDueDate(request.dueDate());
        assignment.setModule(module);

        Assignment savedAssignment =
                assignmentRepository.save(assignment);

        return toResponse(savedAssignment);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AssignmentResponse> getModuleAssignments(
            Long moduleId,
            String userEmail) {

        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        CourseModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Course module not found"));

        boolean isCourseTeacher =
                user.getRole() == Role.TEACHER
                        && module.getCourse().getTeacher().getId()
                        .equals(user.getId());

        boolean isEnrolledStudent =
                user.getRole() == Role.STUDENT
                        && enrollmentRepository.existsByStudentIdAndCourseId(
                        user.getId(),
                        module.getCourse().getId()
                );

        if (!isCourseTeacher && !isEnrolledStudent) {
            throw new IllegalArgumentException(
                    "You must teach or be enrolled in this course "
                            + "to view its assignments");
        }

        return assignmentRepository
                .findByModuleIdOrderByDueDateAsc(moduleId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private AssignmentResponse toResponse(Assignment assignment) {
        return new AssignmentResponse(
                assignment.getId(),
                assignment.getModule().getId(),
                assignment.getModule().getTitle(),
                assignment.getTitle(),
                assignment.getDescription(),
                assignment.getDueDate(),
                assignment.getCreatedAt()
        );
    }
}
