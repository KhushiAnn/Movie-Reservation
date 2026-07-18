package com.moviereservation.favorite;

import com.moviereservation.common.exception.ResourceNotFoundException;
import com.moviereservation.favorite.dto.FavoriteToggleResponse;
import com.moviereservation.movie.Movie;
import com.moviereservation.movie.MovieRepository;
import com.moviereservation.movie.dto.MovieResponse;
import com.moviereservation.user.User;
import com.moviereservation.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final MovieRepository movieRepository;
    private final UserRepository userRepository;

    @Transactional
    public FavoriteToggleResponse toggleFavorite(Long userId, Long movieId) {
        if (favoriteRepository.existsByUserIdAndMovieId(userId, movieId)) {
            favoriteRepository.deleteByUserIdAndMovieId(userId, movieId);
            return new FavoriteToggleResponse(false);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
        Movie movie = movieRepository.findById(movieId)
                .orElseThrow(() -> new ResourceNotFoundException("Movie not found with id: " + movieId));

        favoriteRepository.save(Favorite.builder().user(user).movie(movie).build());
        return new FavoriteToggleResponse(true);
    }

    @Transactional(readOnly = true)
    public List<MovieResponse> listFavoriteMovies(Long userId) {
        return favoriteRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(f -> MovieResponse.from(f.getMovie()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Long> listFavoriteMovieIds(Long userId) {
        return favoriteRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(f -> f.getMovie().getId())
                .toList();
    }
}
