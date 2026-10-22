package com.LMS.submission;

import com.LMS.assignment.Assignment;
import com.LMS.assignment.AssignmentRepository;
import com.LMS.enrollment.EnrollmentRepository;
import com.LMS.submission.dto.GradeSubmissionRequest;
import com.LMS.submission.dto.SubmissionResponse;
import com.LMS.user.Role;
import com.LMS.user.User;
import com.LMS.user.UserRepository;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class SubmissionServiceImpl implements SubmissionService {

    private final SubmissionRepository submissionRepository;
    private final AssignmentRepository assignmentRepository;
    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final SubmissionFileStorageService fileStorageService;

    public SubmissionServiceImpl(
            SubmissionRepository submissionRepository,
            AssignmentRepository assignmentRepository,
            UserRepository userRepository,
            EnrollmentRepository enrollmentRepository,
            SubmissionFileStorageService fileStorageService) {

        this.submissionRepository = submissionRepository;
        this.assignmentRepository = assignmentRepository;
        this.userRepository = userRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.fileStorageService = fileStorageService;
    }

    // Submit a new assignment or update an existing submission.
    @Override
    @Transactional
    public SubmissionResponse submitAssignment(
            Long assignmentId,
            String studentEmail,
            String answerText,
            MultipartFile file) {

        User student = userRepository.findByEmailIgnoreCase(studentEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("Student not found"));

        if (student.getRole() != Role.STUDENT) {
            throw new IllegalArgumentException(
                    "Only students can submit assignments");
        }

        Assignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Assignment not found"));

        Long courseId = assignment.getModule().getCourse().getId();

        if (!enrollmentRepository.existsByStudentIdAndCourseId(
                student.getId(), courseId)) {
            throw new IllegalArgumentException(
                    "You must be enrolled in this course");
        }

        LocalDateTime dueDate = assignment.getDueDate();

        if (dueDate == null) {
            throw new IllegalStateException(
                    "The assignment deadline has not been configured");
        }

        if (!LocalDateTime.now().isBefore(dueDate)) {
            throw new IllegalArgumentException(
                    "The assignment deadline has passed");
        }

        boolean hasText = answerText != null && !answerText.isBlank();
        boolean hasFile = file != null && !file.isEmpty();

        if (!hasText && !hasFile) {
            throw new IllegalArgumentException(
                    "Provide an answer or upload a file");
        }

        Submission submission = submissionRepository
                .findByStudentIdAndAssignmentId(
                        student.getId(), assignmentId)
                .orElseGet(Submission::new);

        String oldStoredName = submission.getStoredFileName();

        SubmissionFileStorageService.StoredFile storedFile = null;

        // Store the new file before updating the submission.
        if (hasFile) {
            try {
                storedFile = fileStorageService.store(file);
            } catch (IOException exception) {
                throw new IllegalStateException(
                        "Could not save the uploaded file", exception);
            }
        }

        submission.setStudent(student);
        submission.setAssignment(assignment);
        submission.setAnswerText(
                hasText ? answerText.trim() : null);
        submission.setSubmittedAt(LocalDateTime.now());

        if (storedFile != null) {
            submission.setFileName(storedFile.originalName());
            submission.setStoredFileName(storedFile.storedName());
            submission.setFileContentType(storedFile.contentType());
            submission.setFileSize(storedFile.size());
        }

        // A resubmission must be graded again.
        submission.setGrade(null);
        submission.setTeacherFeedback(null);

        Submission saved;

        try {
            saved = submissionRepository.save(submission);
            submissionRepository.flush();
        } catch (RuntimeException exception) {
            // If the database update fails, remove the newly stored file.
            if (storedFile != null) {
                try {
                    fileStorageService.delete(storedFile.storedName());
                } catch (IOException cleanupException) {
                    exception.addSuppressed(cleanupException);
                }
            }

            throw exception;
        }

        // Delete the old file only after the database save succeeds.
        if (storedFile != null
                && oldStoredName != null
                && !oldStoredName.equals(storedFile.storedName())) {

            try {
                fileStorageService.delete(oldStoredName);
            } catch (IOException exception) {
                // The submission was saved; report cleanup failure.
                System.err.println(
                        "Could not delete old submission file: "
                                + exception.getMessage());
            }
        }

        return toResponse(saved);
    }

    // Get the authenticated student's submission for an assignment.
    @Override
    @Transactional(readOnly = true)
    public SubmissionResponse getMySubmission(
            Long assignmentId,
            String studentEmail) {

        User student = userRepository.findByEmailIgnoreCase(studentEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("Student not found"));

        if (student.getRole() != Role.STUDENT) {
            throw new IllegalArgumentException(
                    "Only students can access this endpoint");
        }

        Assignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Assignment not found"));

        Long courseId = assignment.getModule().getCourse().getId();

        if (!enrollmentRepository.existsByStudentIdAndCourseId(
                student.getId(), courseId)) {
            throw new IllegalArgumentException(
                    "You are not enrolled in this course");
        }

        Submission submission = submissionRepository
                .findByStudentIdAndAssignmentId(
                        student.getId(), assignmentId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "You have not submitted this assignment yet"));

        return toResponse(submission);
    }

    // Get all submissions for an assignment owned by the teacher.
    @Override
    @Transactional(readOnly = true)
    public List<SubmissionResponse> getAssignmentSubmissions(
            Long assignmentId,
            String teacherEmail) {

        User teacher = userRepository.findByEmailIgnoreCase(teacherEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("Teacher not found"));

        if (teacher.getRole() != Role.TEACHER) {
            throw new IllegalArgumentException(
                    "Only teachers can view all submissions");
        }

        Assignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Assignment not found"));

        if (!assignment.getModule().getCourse().getTeacher().getId()
                .equals(teacher.getId())) {
            throw new IllegalArgumentException(
                    "You can only view submissions for your own courses");
        }

        return submissionRepository
                .findByAssignmentIdOrderBySubmittedAtAsc(assignmentId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Grade a student's submission.
    @Override
    @Transactional
    public SubmissionResponse gradeSubmission(
            Long submissionId,
            String teacherEmail,
            GradeSubmissionRequest request) {

        User teacher = userRepository.findByEmailIgnoreCase(teacherEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("Teacher not found"));

        if (teacher.getRole() != Role.TEACHER) {
            throw new IllegalArgumentException(
                    "Only teachers can grade submissions");
        }

        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Submission not found"));

        Assignment assignment = submission.getAssignment();

        if (!assignment.getModule().getCourse().getTeacher().getId()
                .equals(teacher.getId())) {
            throw new IllegalArgumentException(
                    "You can only grade submissions for your own courses");
        }

        if (request == null || request.grade() == null) {
            throw new IllegalArgumentException(
                    "A grade is required");
        }

        if (request.grade().doubleValue() < 0
                || request.grade().doubleValue() > 100) {
            throw new IllegalArgumentException(
                    "Grade must be between 0 and 100");
        }

        submission.setGrade(request.grade());
        submission.setTeacherFeedback(request.teacherFeedback());

        return toResponse(submissionRepository.save(submission));
    }

    // Download a submission file.
    @Override
    @Transactional(readOnly = true)
    public SubmissionFileDownload getSubmissionFile(
            Long submissionId,
            String userEmail) {

        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Submission not found"));

        Assignment assignment = submission.getAssignment();

        boolean isOwner =
                user.getRole() == Role.STUDENT
                        && submission.getStudent().getId().equals(user.getId());

        boolean isCourseTeacher =
                user.getRole() == Role.TEACHER
                        && assignment.getModule().getCourse().getTeacher()
                        .getId().equals(user.getId());

        // Only the student who submitted the file or the course teacher
        // can download it. Other enrolled students are not authorized.
        if (!isOwner && !isCourseTeacher) {
            throw new IllegalArgumentException(
                    "You are not allowed to download this file");
        }

        if (submission.getStoredFileName() == null) {
            throw new IllegalArgumentException(
                    "This submission has no attached file");
        }

        try {
            Path path = fileStorageService.getFilePath(
                    submission.getStoredFileName());

            Resource resource = new UrlResource(path.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                throw new IllegalArgumentException(
                        "The submitted file could not be found");
            }

            return new SubmissionFileDownload(
                    resource,
                    submission.getFileName(),
                    submission.getFileContentType()
            );

        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Could not read the submitted file", exception);
        }
    }

    // Convert the entity into a response DTO.
    private SubmissionResponse toResponse(Submission submission) {

        User student = submission.getStudent();

        String downloadUrl = submission.getStoredFileName() == null
                ? null
                : "/api/submissions/" + submission.getId() + "/file";

        return new SubmissionResponse(
                submission.getId(),
                submission.getAssignment().getId(),
                submission.getAssignment().getTitle(),
                student.getId(),
                student.getFirstName() + " " + student.getLastName(),
                submission.getAnswerText(),
                submission.getSubmittedAt(),
                submission.getGrade(),
                submission.getTeacherFeedback(),
                submission.getFileName(),
                submission.getFileContentType(),
                submission.getFileSize(),
                downloadUrl
        );
    }
}
