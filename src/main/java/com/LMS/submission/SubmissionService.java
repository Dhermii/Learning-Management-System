
package com.LMS.submission;

import com.LMS.submission.dto.GradeSubmissionRequest;
import com.LMS.submission.dto.SubmissionResponse;

import java.util.List;

public interface SubmissionService {

    SubmissionResponse submitAssignment(
            Long assignmentId,
            String studentEmail,
            String answerText,
            org.springframework.web.multipart.MultipartFile file
    );

    SubmissionResponse getMySubmission(
            Long assignmentId,
            String studentEmail
    );

    List<SubmissionResponse> getAssignmentSubmissions(
            Long assignmentId,
            String teacherEmail
    );

    SubmissionResponse gradeSubmission(
            Long submissionId,
            String teacherEmail,
            GradeSubmissionRequest request
    );


    SubmissionFileDownload getSubmissionFile(
            Long submissionId,
            String userEmail
    );

}

