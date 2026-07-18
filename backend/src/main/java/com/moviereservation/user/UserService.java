package com.moviereservation.user;

import com.moviereservation.common.exception.EmailAlreadyExistsException;
import com.moviereservation.security.JwtService;
import com.moviereservation.security.SecurityUser;
import com.moviereservation.user.dto.AuthResponse;
import com.moviereservation.user.dto.LoginRequest;
import com.moviereservation.user.dto.RegisterRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new EmailAlreadyExistsException(request.email());
        }

        User user = User.builder()
                .name(request.name())
                .email(request.email())
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(Role.USER) // registration always creates a plain USER; admins are promoted manually/via seed data
                .build();

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(new SecurityUser(saved));

        return toAuthResponse(saved, token);
    }

    public AuthResponse login(LoginRequest request) {
        // Delegates to Spring Security's AuthenticationManager, which uses
        // our DaoAuthenticationProvider (UserDetailsService + PasswordEncoder)
        // under the hood. Throws BadCredentialsException on failure, handled
        // by GlobalExceptionHandler.
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email(), request.password())
        );

        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new IllegalStateException("User authenticated but not found: " + request.email()));

        String token = jwtService.generateToken(new SecurityUser(user));
        return toAuthResponse(user, token);
    }

    private AuthResponse toAuthResponse(User user, String token) {
        return new AuthResponse(token, user.getId(), user.getName(), user.getEmail(), user.getRole().name());
    }
}
