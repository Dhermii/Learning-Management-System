
package com.LMS.submission;

import com.LMS.assignment.Assignment;
import com.LMS.assignment.AssignmentRepository;
import com.LMS.course.module.CourseModule;
import com.LMS.enrollment.EnrollmentRepository;
import com.LMS.submission.dto.CreateSubmissionRequest;
import com.LMS.submission.dto.GradeSubmissionRequest;
import com.LMS.submission.dto.SubmissionResponse;
import com.LMS.user.Role;
import com.LMS.user.User;
import com.LMS.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;


import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.io.IOException;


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

        if (LocalDateTime.now().isAfter(assignment.getDueDate())) {
            throw new IllegalArgumentException("The deadline has passed");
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

        // Store a new file before updating the submission record.
        SubmissionFileStorageService.StoredFile storedFile = null;

        if (hasFile) {
            try {
                storedFile = fileStorageService.store(file);
            } catch (IOException exception) {
                throw new IllegalStateException(
                        "Could not save the uploaded file", exception);
            }
        }

        String oldStoredName = submission.getStoredFileName();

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

        submission.setGrade(null);
        submission.setTeacherFeedback(null);

        Submission saved = submissionRepository.save(submission);

        // Delete the old file only after the database save succeeds.
        if (storedFile != null && oldStoredName != null
                && !oldStoredName.equals(storedFile.storedName())) {
            try {
                fileStorageService.delete(oldStoredName);
            } catch (IOException exception) {
                // The new submission is saved; log this cleanup failure.
                System.err.println("Could not delete old submission file: "
                        + exception.getMessage());
            }
        }

        return toResponse(saved);
    }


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

        submission.setGrade(request.grade());
        submission.setTeacherFeedback(request.teacherFeedback());

        return toResponse(submissionRepository.save(submission));
    }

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
        Long courseId = assignment.getModule().getCourse().getId();

        boolean isOwner = user.getRole() == Role.STUDENT
                && submission.getStudent().getId().equals(user.getId());

        boolean isCourseTeacher = user.getRole() == Role.TEACHER
                && assignment.getModule().getCourse().getTeacher()
                .getId().equals(user.getId());

        boolean isEnrolled = user.getRole() == Role.STUDENT
                && enrollmentRepository.existsByStudentIdAndCourseId(
                user.getId(), courseId);

        if (!isOwner && !isCourseTeacher && !isEnrolled) {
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
