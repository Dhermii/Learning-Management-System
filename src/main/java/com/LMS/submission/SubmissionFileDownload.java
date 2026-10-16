
package com.LMS.submission;

import org.springframework.core.io.Resource;

public record SubmissionFileDownload(
        Resource resource,
        String fileName,
        String contentType
) {
}

