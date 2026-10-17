
package com.LMS.learningmaterial;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class LearningMaterialStorageService {

    private static final long MAX_FILE_SIZE = 10L * 1024 * 1024;

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            "pdf", "doc", "docx", "ppt", "pptx",
            "txt", "zip", "jpg", "jpeg", "png"
    );

    private final Path uploadDirectory;

    public LearningMaterialStorageService(
            @Value("${lms.learning-material-dir:uploads/learning-materials}")
            String uploadDirectory) {

        this.uploadDirectory =
                Paths.get(uploadDirectory).toAbsolutePath().normalize();
    }

    public StoredFile store(MultipartFile file) throws IOException {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a file");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "File size must not exceed 10 MB");
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null || originalName.isBlank()) {
            throw new IllegalArgumentException("Invalid filename");
        }

        // Remove any path included in the submitted filename.
        originalName = originalName.replace('\\', '/');
        originalName = originalName.substring(
                originalName.lastIndexOf('/') + 1);

        if (originalName.isBlank()
                || originalName.equals(".")
                || originalName.equals("..")) {
            throw new IllegalArgumentException("Invalid filename");
        }

        int dot = originalName.lastIndexOf('.');

        if (dot <= 0 || dot == originalName.length() - 1) {
            throw new IllegalArgumentException(
                    "The file must have an allowed extension");
        }

        String extension = originalName.substring(dot + 1)
                .toLowerCase(Locale.ROOT);

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException(
                    "File type not allowed: " + extension);
        }

        Files.createDirectories(uploadDirectory);

        String storedName = UUID.randomUUID() + "." + extension;
        Path destination = uploadDirectory.resolve(storedName).normalize();

        if (!destination.startsWith(uploadDirectory)) {
            throw new IllegalArgumentException("Invalid file path");
        }

        try {
            Files.copy(file.getInputStream(), destination);
        } catch (IOException exception) {
            Files.deleteIfExists(destination);
            throw exception;
        }

        String contentType = file.getContentType();

        if (contentType == null || contentType.isBlank()) {
            contentType = "application/octet-stream";
        }

        return new StoredFile(
                originalName,
                storedName,
                contentType,
                file.getSize()
        );
    }

    public Path getFilePath(String storedName) {

        if (storedName == null
                || !storedName.matches(
                "[a-fA-F0-9-]{36}\\.[a-z0-9]+")) {
            throw new IllegalArgumentException("Invalid stored filename");
        }

        Path path = uploadDirectory.resolve(storedName).normalize();

        if (!path.startsWith(uploadDirectory)) {
            throw new IllegalArgumentException("Invalid file path");
        }

        return path;
    }

    public void delete(String storedName) throws IOException {
        if (storedName != null) {
            Files.deleteIfExists(getFilePath(storedName));
        }
    }

    public record StoredFile(
            String originalName,
            String storedName,
            String contentType,
            long size
    ) {}
}

