import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Box from "@mui/material/Box";
import Nav from "../components/Nav.jsx";
import "../App.css";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function Layout() {
  return (
    <Box className="appShell">
      <ScrollToTop />
      <Nav />
      <Box component="main" className="appMain">
        <Box className="appCanvas">
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
