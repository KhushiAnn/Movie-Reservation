import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { FavoritesProvider } from "./context/FavoritesContext";
import { ThemeProvider } from "./context/ThemeContext";
import { Layout } from "./components/layout/Layout";
import { ProtectedRoute } from "./components/common/ProtectedRoute";
import { AdminRoute } from "./components/common/AdminRoute";

import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { MovieDetailsPage } from "./pages/MovieDetailsPage";
import { SelectShowtimePage } from "./pages/SelectShowtimePage";
import { SelectSeatsPage } from "./pages/SelectSeatsPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { BookingConfirmedPage } from "./pages/BookingConfirmedPage";
import { MyBookingsPage } from "./pages/MyBookingsPage";
import { AdminPage } from "./pages/AdminPage";
import { TheatresPage } from "./pages/TheatresPage";
import { TheaterShowtimesPage } from "./pages/TheaterShowtimesPage";
import { FavoritesPage } from "./pages/FavoritesPage";

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <FavoritesProvider>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/theatres" element={<TheatresPage />} />
              <Route path="/theatres/:id" element={<TheaterShowtimesPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/movies/:id" element={<MovieDetailsPage />} />
              <Route path="/movies/:id/showtimes" element={<SelectShowtimePage />} />
              <Route path="/showtimes/:id/seats" element={<SelectSeatsPage />} />

              <Route
                path="/reservations/:id/checkout"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reservations/:id/confirmed"
                element={
                  <ProtectedRoute>
                    <BookingConfirmedPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-bookings"
                element={
                  <ProtectedRoute>
                    <MyBookingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/favorites"
                element={
                  <ProtectedRoute>
                    <FavoritesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminPage />
                  </AdminRoute>
                }
              />
            </Routes>
          </Layout>
        </FavoritesProvider>
      </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
