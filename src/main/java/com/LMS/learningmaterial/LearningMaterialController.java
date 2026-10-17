
package com.LMS.learningmaterial;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@RestController
public class LearningMaterialController {

    private final LearningMaterialService materialService;

    public LearningMaterialController(
            LearningMaterialService materialService) {
        this.materialService = materialService;
    }

    // Upload a learning material to a module.
    @PostMapping(
            value = "/api/modules/{moduleId}/materials",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<MaterialResponse> uploadMaterial(
            @PathVariable Long moduleId,
            @RequestParam("file") MultipartFile file,
            Authentication authentication) throws IOException {

        LearningMaterial material = materialService.upload(
                moduleId,
                authentication.getName(),
                file
        );

        return ResponseEntity.ok(toResponse(material));
    }

    // List the learning materials belonging to a module.
    @GetMapping("/api/modules/{moduleId}/materials")
    public List<MaterialResponse> getMaterials(
            @PathVariable Long moduleId,
            Authentication authentication) {

        return materialService.getMaterials(
                        moduleId,
                        authentication.getName())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Download a material after checking the user's permission.
    @GetMapping("/api/learning-materials/{materialId}/download")
    public ResponseEntity<Resource> downloadMaterial(
            @PathVariable Long materialId,
            Authentication authentication) throws IOException {

        LearningMaterial material = materialService.getMaterial(
                materialId,
                authentication.getName()
        );

        Path filePath = materialService.getFilePath(material);

        if (!Files.isRegularFile(filePath)) {
            return ResponseEntity.notFound().build();
        }

        Resource resource = new UrlResource(filePath.toUri());

        MediaType mediaType;

        try {
            mediaType = MediaType.parseMediaType(
                    material.getContentType());
        } catch (Exception exception) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(material.getOriginalName())
                .build();

        return ResponseEntity.ok()
                .contentType(mediaType)
                .contentLength(material.getSize())
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        disposition.toString())
                .body(resource);
    }

    private MaterialResponse toResponse(LearningMaterial material) {
        return new MaterialResponse(
                material.getId(),
                material.getOriginalName(),
                material.getContentType(),
                material.getSize(),
                material.getCreatedAt()
        );
    }

    public record MaterialResponse(
            Long id,
            String originalName,
            String contentType,
            Long size,
            java.time.LocalDateTime createdAt
    ) {}
}

