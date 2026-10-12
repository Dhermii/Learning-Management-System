package com.LMS.user.dto;

import com.LMS.user.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateUserRequest  (
        @NotBlank String firstName,
@NotBlank String lastName,
@NotBlank @Email String email,
@NotBlank String password,
@NotNull Role role)
{
}
