
package com.LMS.submission;

import com.LMS.submission.dto.CreateSubmissionRequest;
import com.LMS.submission.dto.GradeSubmissionRequest;
import com.LMS.submission.dto.SubmissionResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;


@RestController
@RequestMapping("/api")
public class SubmissionController {

    private final SubmissionService submissionService;

    public SubmissionController(SubmissionService submissionService) {
        this.submissionService = submissionService;
    }


    @PostMapping(
            value = "/assignments/{assignmentId}/submissions",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @ResponseStatus(HttpStatus.CREATED)
    public SubmissionResponse submitAssignment(
            @PathVariable Long assignmentId,
            @RequestParam(required = false) String answerText,
            @RequestPart(value = "file", required = false) MultipartFile file,
            Authentication authentication) {

        System.out.println("Received answerText: " + answerText);
        System.out.println("File is null: " + (file == null));
        System.out.println("File is empty: " + (file == null || file.isEmpty()));

        return submissionService.submitAssignment(
                assignmentId,
                authentication.getName(),
                answerText,
                file
        );
    }


    @GetMapping("/assignments/{assignmentId}/submissions/my")
    public SubmissionResponse getMySubmission(
            @PathVariable Long assignmentId,
            Authentication authentication) {

        return submissionService.getMySubmission(
                assignmentId,
                authentication.getName()
        );
    }

    @GetMapping("/assignments/{assignmentId}/submissions")
    public List<SubmissionResponse> getAssignmentSubmissions(
            @PathVariable Long assignmentId,
            Authentication authentication) {

        return submissionService.getAssignmentSubmissions(
                assignmentId,
                authentication.getName()
        );
    }


    @GetMapping("/submissions/{submissionId}/file")
    public ResponseEntity<Resource> downloadSubmissionFile(
            @PathVariable Long submissionId,
            Authentication authentication) {

        SubmissionFileDownload download =
                submissionService.getSubmissionFile(
                        submissionId, authentication.getName());

        String encodedName = URLEncoder.encode(
                        download.fileName(), StandardCharsets.UTF_8)
                .replace("+", "%20");

        MediaType mediaType;

        try {
            mediaType = MediaType.parseMediaType(download.contentType());
        } catch (Exception exception) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename*=UTF-8''" + encodedName)
                .body(download.resource());
    }


    @PatchMapping("/submissions/{submissionId}/grade")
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

