
package com.LMS.learningmaterial;

import com.LMS.course.Course;
import com.LMS.course.CourseRepository;
import com.LMS.course.module.CourseModule;
import com.LMS.course.module.CourseModuleRepository;
import com.LMS.enrollment.EnrollmentRepository;
import com.LMS.user.Role;
import com.LMS.user.User;
import com.LMS.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.util.List;

@Service
public class LearningMaterialService {

    private final LearningMaterialRepository materialRepository;
    private final CourseModuleRepository moduleRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LearningMaterialStorageService storageService;

    public LearningMaterialService(
            LearningMaterialRepository materialRepository,
            CourseModuleRepository moduleRepository,
            CourseRepository courseRepository,
            UserRepository userRepository,
            EnrollmentRepository enrollmentRepository,
            LearningMaterialStorageService storageService) {
        this.materialRepository = materialRepository;
        this.moduleRepository = moduleRepository;
        this.courseRepository = courseRepository;
        this.userRepository = userRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.storageService = storageService;
    }

    @Transactional
    public LearningMaterial upload(
            Long moduleId,
            String teacherEmail,
            MultipartFile file) throws IOException {

        User teacher = userRepository.findByEmailIgnoreCase(teacherEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("Teacher not found"));

        if (teacher.getRole() != Role.TEACHER) {
            throw new IllegalArgumentException(
                    "Only teachers can upload learning materials");
        }

        CourseModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Module not found"));

        Course course = module.getCourse();

        if (!course.getTeacher().getId().equals(teacher.getId())) {
            throw new IllegalArgumentException(
                    "You can only upload materials to your own courses");
        }

        LearningMaterialStorageService.StoredFile stored =
                storageService.store(file);

        try {
            LearningMaterial material = LearningMaterial.builder()
                    .originalName(stored.originalName())
                    .storedName(stored.storedName())
                    .contentType(stored.contentType())
                    .size(stored.size())
                    .courseModule(module)
                    .build();

            return materialRepository.save(material);
        } catch (RuntimeException exception) {
            storageService.delete(stored.storedName());
            throw exception;
        }
    }


    @Transactional(readOnly = true)
    public List<LearningMaterial> getMaterials(
            Long moduleId,
            String userEmail) {

        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        CourseModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Module not found"));

        Course course = module.getCourse();

        boolean isDirector = user.getRole() == Role.DIRECTOR;

        boolean isCourseTeacher =
                user.getRole() == Role.TEACHER
                        && course.getTeacher() != null
                        && course.getTeacher().getId().equals(user.getId());

        boolean isEnrolledStudent =
                user.getRole() == Role.STUDENT
                        && enrollmentRepository.existsByStudentIdAndCourseId(
                        user.getId(), course.getId());

        if (!isDirector && !isCourseTeacher && !isEnrolledStudent) {
            throw new IllegalArgumentException(
                    "You are not authorized to view this course's materials");
        }

        return materialRepository
                .findByCourseModuleIdOrderByCreatedAtDesc(moduleId);
    }



    @Transactional(readOnly = true)
    public LearningMaterial getMaterial(
            Long materialId,
            String userEmail) {

        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        LearningMaterial material = materialRepository.findById(materialId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Learning material not found"));

        Course course = material.getCourseModule().getCourse();

        boolean isDirector = user.getRole() == Role.DIRECTOR;

        boolean isCourseTeacher =
                user.getRole() == Role.TEACHER
                        && course.getTeacher() != null
                        && course.getTeacher().getId().equals(user.getId());

        boolean isEnrolledStudent =
                user.getRole() == Role.STUDENT
                        && enrollmentRepository.existsByStudentIdAndCourseId(
                        user.getId(), course.getId());

        if (!isDirector && !isCourseTeacher && !isEnrolledStudent) {
            throw new IllegalArgumentException(
                    "You are not authorized to access this learning material");
        }

        return material;
    }


    public java.nio.file.Path getFilePath(LearningMaterial material) {
        return storageService.getFilePath(material.getStoredName());
    }

    public void deleteFile(LearningMaterial material) throws IOException {
        storageService.delete(material.getStoredName());
    }
}

