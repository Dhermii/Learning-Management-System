
package com.LMS.learningmaterial;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LearningMaterialRepository
        extends JpaRepository<LearningMaterial, Long> {

    List<LearningMaterial> findByCourseModuleIdOrderByCreatedAtDesc(
            Long moduleId
    );
}
