package com.LMS.submission;

import com.LMS.submission.dto.GradeSubmissionRequest;
import com.LMS.submission.dto.SubmissionResponse;

import jakarta.validation.Valid;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api")
public class SubmissionController {

    private final SubmissionService submissionService;

    public SubmissionController(SubmissionService submissionService) {
        this.submissionService = submissionService;
    }

    // Submit an assignment or resubmit an existing submission.
    @PostMapping(
            value = "/assignments/{assignmentId}/submissions",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<SubmissionResponse> submitAssignment(
            @PathVariable Long assignmentId,
            @RequestParam(required = false) String answerText,
            @RequestPart(value = "file", required = false)
            MultipartFile file,
            Authentication authentication) {

        SubmissionResponse response =
                submissionService.submitAssignment(
                        assignmentId,
                        authentication.getName(),
                        answerText,
                        file
                );

        // The service supports both initial submissions and resubmissions.
        return ResponseEntity.ok(response);
    }

    // Get the current student's submission for an assignment.
    @GetMapping(
            "/assignments/{assignmentId}/submissions/my"
    )
    public SubmissionResponse getMySubmission(
            @PathVariable Long assignmentId,
            Authentication authentication) {

        return submissionService.getMySubmission(
                assignmentId,
                authentication.getName()
        );
    }

    // Get all submissions for an assignment.
    // The service verifies that the teacher owns the course.
    @GetMapping(
            "/assignments/{assignmentId}/submissions"
    )
    public List<SubmissionResponse> getAssignmentSubmissions(
            @PathVariable Long assignmentId,
            Authentication authentication) {

        return submissionService.getAssignmentSubmissions(
                assignmentId,
                authentication.getName()
        );
    }

    // Download an authorized submission file.
    @GetMapping(
            "/submissions/{submissionId}/file"
    )
    public ResponseEntity<Resource> downloadSubmissionFile(
            @PathVariable Long submissionId,
            Authentication authentication) {

        SubmissionFileDownload download =
                submissionService.getSubmissionFile(
                        submissionId,
                        authentication.getName()
                );

        String encodedName = URLEncoder.encode(
                download.fileName(),
                StandardCharsets.UTF_8
        ).replace("+", "%20");

        // Treat the file as an attachment, not an inline webpage.
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename*=UTF-8''" + encodedName
                )
                .header(
                        "X-Content-Type-Options",
                        "nosniff"
                )
                .body(download.resource());
    }

    // Grade a student's submission.
    @PatchMapping(
            "/submissions/{submissionId}/grade"
    )
    public SubmissionResponse gradeSubmission(
            @PathVariable Long submissionId,
            @Valid @RequestBody GradeSubmissionRequest request,
            Authentication authentication) {

        return submissionService.gradeSubmission(
                submissionId,
                authentication.getName(),
                request
        );
    }
}
