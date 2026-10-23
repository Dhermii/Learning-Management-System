package com.LMS.user;

import com.LMS.user.dto.CreateUserRequest;
import com.LMS.user.dto.UserResponse;

import java.util.List;

public interface UserService {

    List<UserResponse> getAllUsers();

    UserResponse createUser(CreateUserRequest request);

    UserResponse updateUserStatus(Long id, boolean active);
}
