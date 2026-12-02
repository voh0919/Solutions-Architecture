import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth0 } from "@auth0/auth0-react";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";

export default function Login() {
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
        bgcolor: "var(--charcoal-2)",
        display: "grid",
        placeItems: "center",
      }}
    >
      <Paper
        elevation={6}
        sx={{
          width: 380,
          p: 4,
          borderRadius: 2,
        }}
      >
        <Typography
          sx={{
            textAlign: "center",
            letterSpacing: 4,
            fontWeight: 600,
            mb: 3,
          }}
        >
          LOGIN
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
            sx={{ mt: 3, py: 1.2, letterSpacing: 2 }}
          >
            Log In
          </Button>
        </form>

        <Divider sx={{ my: 3 }}>OR</Divider>

        <Button
          fullWidth
          variant="outlined"
          sx={{ py: 1.2, letterSpacing: 1.5 }}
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
