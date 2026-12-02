import { Routes, Route, Navigate, useParams } from "react-router-dom";
import { useAuth0 } from "@auth0/auth0-react";
import Layout from "./layout/Layout";
import { DistrictsProvider } from "./hooks/useDistricts";
import { ColorModeProvider } from "./context/ColorModeContext";

import Login from "./pages/login";
import DistrictPage from "./pages/districtPage";
import Home from "./pages/home";
import DistrictsManage from "./pages/districtsManage";

function ProtectedLayout() {
  const { isAuthenticated, isLoading } = useAuth0();
  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <ColorModeProvider><Layout /></ColorModeProvider>;
}

function oldRedirect({ view }) {
  const { district } = useParams();
  return <Navigate to={`/${district}?view=${view}`} replace />;
}

export default function App() {
  return (
    <DistrictsProvider>
      <Routes>
        <Route path="/login" element={<ColorModeProvider><Login /></ColorModeProvider>} />

        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/home" element={<Home />} />
          <Route path="/districts" element={<DistrictsManage />} />

          <Route path="/:district" element={<DistrictPage />} />

          <Route
            path="/:district/facilities-audit"
            element={<oldRedirect view="facilities" />}
          />
          <Route
            path="/:district/pre-referendum"
            element={<oldRedirect view="pre" />}
          />
          <Route
            path="/:district/post-referendum"
            element={<oldRedirect view="post" />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </DistrictsProvider>
  );
}
