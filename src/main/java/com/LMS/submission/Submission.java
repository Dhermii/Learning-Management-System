
package com.LMS.submission;

import com.LMS.assignment.Assignment;
import com.LMS.user.User;
import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "submissions",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_student_assignment",
                        columnNames = {"student_id", "assignment_id"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Submission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assignment_id", nullable = false)
    private Assignment assignment;

    @Size(max = 10000)
    @Column(length = 10000)
    private String answerText;

    @Column(nullable = false)
    private LocalDateTime submittedAt;

    @DecimalMin("0.0")
    @DecimalMax("100.0")
    @Column(precision = 5, scale = 2)
    private BigDecimal grade;

    @Size(max = 2000)
    @Column(length = 2000)
    private String teacherFeedback;


    @Column(length = 255)
    private String fileName;

    @Column(length = 255)
    private String storedFileName;

    @Column(length = 150)
    private String fileContentType;

    private Long fileSize;


    @PrePersist
    protected void onCreate() {
        if (submittedAt == null) {
            submittedAt = LocalDateTime.now();
        }
    }
}

