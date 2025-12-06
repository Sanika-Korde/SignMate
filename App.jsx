import { Routes, Route, Navigate, Link } from "react-router-dom";
import {
  createTheme,
  ThemeProvider,
  CssBaseline,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Button,
  Menu,
  MenuItem,
  Fade,
} from "@mui/material";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import ForgotPage from "./pages/auth/ForgotPage";
import ResetPage from "./pages/auth/ResetPage";
import ProfilePage from "./pages/ProfilePage";
import DictionaryPage from "./pages/DictionaryPage";
import LessonPage from "./pages/LessonPage";
import React from "react";
import SignDetectionPage from "./pages/SignDetectionPage";

const theme = createTheme({
  palette: { mode: "light", primary: { main: "#1976d2" } },
});

function Header() {
  const { isAuthenticated, logout } = useAuth();
  const [anchorEl, setAnchorEl] = React.useState(null);
  const menuOpen = Boolean(anchorEl);

  const handleOpen = (event) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  return (
    <AppBar position="static">
      <Toolbar>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          <Button color="inherit" component={Link} to="/">
            SignMate
          </Button>
        </Typography>
        <Button color="inherit" component={Link} to="/">
          Home
        </Button>
        <Button color="inherit" component={Link} to="/lesson">
          Lesson
        </Button>
        <Button color="inherit" component={Link} to="/dictionary">
          Dictionary
        </Button>
        <Button color="inherit" component={Link} to="/sign-detection">
          Sign Detection
        </Button>

        {!isAuthenticated ? (
          <Button
            color="inherit"
            component={Link}
            to="/login"
            startIcon={<AccountCircleIcon />}
            sx={{ ml: 1 }}
          >
            Login
          </Button>
        ) : (
          <>
            <IconButton
              id="user-menu-button"
              color="inherit"
              onClick={handleOpen}
              aria-controls={menuOpen ? "user-menu" : undefined}
              aria-haspopup="true"
              aria-expanded={menuOpen ? "true" : undefined}
              sx={{ ml: 1 }}
            >
              <AccountCircleIcon />
            </IconButton>
            <Menu
              id="user-menu"
              anchorEl={anchorEl}
              open={menuOpen}
              onClose={handleClose}
              TransitionComponent={Fade}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
            >
              <MenuItem component={Link} to="/profile" onClick={handleClose}>
                Profile Management
              </MenuItem>
              <MenuItem
                onClick={() => {
                  handleClose();
                  logout();
                }}
              >
                Logout
              </MenuItem>
            </Menu>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Header />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot" element={<ForgotPage />} />
          <Route path="/reset" element={<ResetPage />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dictionary"
            element={
              <ProtectedRoute>
                <DictionaryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lesson"
            element={
              <ProtectedRoute>
                <LessonPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sign-detection"
            element={
              <ProtectedRoute>
                <SignDetectionPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  );
}
