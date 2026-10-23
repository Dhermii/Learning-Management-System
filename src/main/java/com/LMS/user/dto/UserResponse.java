package com.LMS.user.dto;

import com.LMS.user.Role;
import java.time.LocalDateTime;

public record UserResponse (
                           Long id,
                            String firstName,
                            String lastName,
                            String email,
                            Role role,
                            LocalDateTime createdAt,
                            boolean active
) {
}
