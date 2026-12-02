import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth0 } from "@auth0/auth0-react";

import logo from "../assets/logo.png";
import { useColorMode } from "../context/ColorModeContext";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";

export default function Login() {
  const { mode } = useColorMode();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { loginWithRedirect } = useAuth0();

  const goToHome = () => {
    navigate("/home");
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (!email || !password) return;

    goToHome();
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "var(--sa-base)",
        backgroundImage: "radial-gradient(1200px 600px at 50% -10%, rgba(242,140,24,0.10), transparent 60%)",
        px: 2,
        display: "grid",
        placeItems: "center",
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: 400,
          p: { xs: 3, sm: 4.5 },
          borderRadius: 4,
          border: "1px solid var(--sa-border)",
          boxShadow: mode === "dark" ? "0 24px 48px rgba(0,0,0,0.35)" : "0 24px 48px rgba(16,24,40,0.10)",
        }}
      >
        <Box
          component="img"
          src={logo}
          alt="Solutions Architecture"
          sx={{ height: 30, display: "block", mx: "auto", mb: 3, filter: mode === "dark" ? "brightness(0) invert(1)" : "none", opacity: mode === "dark" ? 0.92 : 1 }}
        />
        <Typography component="h1" className="sa-display" sx={{ textAlign: "center", fontWeight: 700, fontSize: 22, letterSpacing: "-0.015em" }}>
          Log in
        </Typography>
        <Typography sx={{ textAlign: "center", color: "text.secondary", fontSize: 14, mt: 0.75, mb: 2 }}>
          Contract Manager for district capital projects
        </Typography>

        <form onSubmit={handleLogin}>
          <TextField
            fullWidth
            label="Email"
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <TextField
            fullWidth
            label="Password"
            type="password"
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Button
            fullWidth
            variant="contained"
            type="submit"
            size="large"
            sx={{ mt: 3, py: 1.25 }}
          >
            Log In
          </Button>
        </form>

        <Divider sx={{ my: 3, color: "text.secondary", fontSize: 12 }}>or</Divider>

        <Button
          fullWidth
          variant="outlined"
          size="large"
          sx={{ py: 1.25, borderColor: "var(--sa-input-border)", color: "var(--sa-text)", "&:hover": { borderColor: "#f28c18", bgcolor: "var(--sa-accent-soft)" } }}
          onClick={() =>
            loginWithRedirect({
              appState: { returnTo: "/home" },
              authorizationParams: {
                prompt: "login",
              },
            })
          }
        >
          Login with Auth0
        </Button>
      </Paper>
    </Box>
  );
}
