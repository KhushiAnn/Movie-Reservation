package com.moviereservation.favorite;

import com.moviereservation.favorite.dto.FavoriteToggleResponse;
import com.moviereservation.movie.dto.MovieResponse;
import com.moviereservation.security.SecurityUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class FavoriteController {

    private final FavoriteService favoriteService;

    @PostMapping("/api/movies/{movieId}/favorite")
    public FavoriteToggleResponse toggleFavorite(
            @AuthenticationPrincipal SecurityUser principal, @PathVariable Long movieId) {
        return favoriteService.toggleFavorite(principal.getUser().getId(), movieId);
    }

    @GetMapping("/api/favorites")
    public List<MovieResponse> listFavorites(@AuthenticationPrincipal SecurityUser principal) {
        return favoriteService.listFavoriteMovies(principal.getUser().getId());
    }

    @GetMapping("/api/favorites/ids")
    public List<Long> listFavoriteIds(@AuthenticationPrincipal SecurityUser principal) {
        return favoriteService.listFavoriteMovieIds(principal.getUser().getId());
    }
}
