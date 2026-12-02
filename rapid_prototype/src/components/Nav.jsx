import { useMemo, useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import IconButton from "@mui/material/IconButton";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import Tooltip from "@mui/material/Tooltip";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import MenuIcon from "@mui/icons-material/Menu";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import { useAuth0 } from "@auth0/auth0-react";

import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import logo from "../assets/logo.png";

import { useDistricts } from "../hooks/useDistricts";
import AddDistrictModal from "./AddDistrictModal";
import { useColorMode } from "../context/ColorModeContext";

const NAV_ORDER_KEY = "sa_nav_district_order";
const loadNavOrder = () => { try { return JSON.parse(localStorage.getItem(NAV_ORDER_KEY) ?? "[]"); } catch { return []; } };
const saveNavOrder = (slugs) => localStorage.setItem(NAV_ORDER_KEY, JSON.stringify(slugs));

function applyNavOrder(routes, order) {
  if (!order.length) return routes;
  const map = Object.fromEntries(routes.map((r) => [r.path, r]));
  const ordered = order.filter((p) => map[p]).map((p) => map[p]);
  const rest = routes.filter((r) => !order.includes(r.path));
  return [...ordered, ...rest];
}

function SortableTab({ route, isActive, navigate }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: route.path });

  return (
    <Box
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }}
      onClick={() => navigate(route.path)}
      {...attributes}
      {...listeners}
      sx={{
        cursor: "grab",
        userSelect: "none",
        color: isActive ? "var(--sa-text)" : "var(--sa-text-dim)",
        fontWeight: isActive ? 600 : 500,
        fontSize: 14,
        whiteSpace: "nowrap",
        borderRadius: "8px",
        px: 1.5,
        height: 34,
        backgroundColor: isActive ? "var(--sa-hover-strong)" : "transparent",
        boxShadow: isActive ? "inset 0 -2px 0 var(--orange)" : "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transition: "background-color 150ms ease, color 150ms ease",
        "&:hover": {
          backgroundColor: isActive ? "var(--sa-hover-strong)" : "var(--sa-hover)",
          color: "var(--sa-text)",
        },
        "&:active": { cursor: "grabbing" },
      }}
    >
      {route.label}
    </Box>
  );
}

function pickTabValue(pathname, routes) {
  const match = routes.find((r) => pathname.startsWith(r.path));
  return match?.path ?? false;
}

export default function Nav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { navDistricts } = useDistricts();

  const baseRoutes = useMemo(
    () => navDistricts.map((d) => ({ label: d.name, path: `/${d.slug}` })),
    [navDistricts]
  );

  const [routes, setRoutes] = useState(() => applyNavOrder(baseRoutes, loadNavOrder()));

  useEffect(() => {
    setRoutes(applyNavOrder(baseRoutes, loadNavOrder()));
  }, [baseRoutes]);

  const value = useMemo(() => pickTabValue(pathname, routes), [pathname, routes]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    setRoutes((prev) => {
      const oldIdx = prev.findIndex((r) => r.path === active.id);
      const newIdx = prev.findIndex((r) => r.path === over.id);
      const next = arrayMove(prev, oldIdx, newIdx);
      saveNavOrder(next.map((r) => r.path));
      return next;
    });
  };

  const { isAuthenticated, user, logout } = useAuth0();
  const { mode, toggleColorMode } = useColorMode();

  const [profileAnchor, setProfileAnchor] = useState(null);
  const profileOpen = Boolean(profileAnchor);
  const [modalOpen, setModalOpen] = useState(false);

  const handleLogout = () => {
    setProfileAnchor(null);
    logout({ logoutParams: { returnTo: window.location.origin + "/login" } });
  };

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: "var(--sa-nav)",
          color: "var(--sa-text)",
          borderBottom: "1px solid var(--sa-border)",
          boxShadow: "inset 0 2px 0 var(--orange)",
        }}
      >
        <Toolbar sx={{ gap: 2.5, minHeight: { xs: 60, sm: 64 } }}>

          <Box onClick={() => navigate("/home")} sx={{ cursor: "pointer", display: "flex", alignItems: "center" }}>
            <Box
              component="img"
              src={logo}
              alt="Solutions Architecture logo"
              sx={{
                height: 30,
                width: "auto",
                objectFit: "contain",
                userSelect: "none",
                // the logo's wordmark is dark grey; render it light on the dark bar
                filter: mode === "dark" ? "brightness(0) invert(1)" : "none",
                opacity: mode === "dark" ? 0.92 : 1,
              }}
            />
          </Box>

          <Box sx={{ width: "1px", height: 24, bgcolor: "var(--sa-border)", flexShrink: 0 }} />

          <Box sx={{ display: "flex", alignItems: "center", flex: 1, minWidth: 0, overflow: "hidden" }}>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={routes.map((r) => r.path)} strategy={horizontalListSortingStrategy}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, overflow: "hidden" }}>
                  {routes.map((r) => (
                    <SortableTab key={r.path} route={r} isActive={value === r.path} navigate={navigate} />
                  ))}
                </Box>
              </SortableContext>
            </DndContext>

            <Tooltip title="Manage Districts" placement="bottom" arrow>
              <IconButton
                onClick={() => navigate("/districts")}
                sx={{
                  ml: 1,
                  width: 34,
                  height: 34,
                  borderRadius: "8px",
                  border: "1px solid var(--sa-border)",
                  bgcolor: pathname === "/districts" ? "var(--sa-hover-strong)" : "transparent",
                  color: pathname === "/districts" ? "var(--sa-text)" : "var(--sa-text-dim)",
                  "&:hover": { bgcolor: "var(--sa-hover)", color: "var(--sa-text)" },
                }}
              >
                <MenuIcon sx={{ fontSize: 20 }} />
              </IconButton>
            </Tooltip>
          </Box>

          {isAuthenticated && (
            <>
              <Box
                onClick={(e) => setProfileAnchor(e.currentTarget)}
                sx={{
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  pl: 0.5,
                  pr: 1,
                  height: 38,
                  borderRadius: 999,
                  bgcolor: profileOpen ? "var(--sa-hover-strong)" : "transparent",
                  border: "1px solid var(--sa-border)",
                  color: "var(--sa-text)",
                  transition: "background-color 150ms ease",
                  "&:hover": { bgcolor: "var(--sa-hover)" },
                }}
              >
                <Box
                  sx={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    bgcolor: "var(--sa-accent-soft)",
                    color: "var(--sa-accent-text)",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <AccountCircleIcon sx={{ fontSize: 20 }} />
                </Box>
                <Typography sx={{ fontSize: 14, fontWeight: 500, display: { xs: "none", sm: "block" } }}>{user?.name}</Typography>
                <KeyboardArrowDownIcon
                  sx={{
                    fontSize: 18,
                    transition: "transform 150ms ease",
                    transform: profileOpen ? "rotate(180deg)" : "rotate(0deg)",
                  }}
                />
              </Box>

              <Menu
                anchorEl={profileAnchor}
                open={profileOpen}
                onClose={() => setProfileAnchor(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                PaperProps={{
                  sx: {
                    mt: 1,
                    minWidth: 220,
                    overflow: "hidden",
                    py: 0.5,
                  },
                }}
              >
                <MenuItem
                  onClick={toggleColorMode}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 1,
                    px: 2,
                    py: 1,
                    fontWeight: 500,
                    fontSize: 14,
                    color: "var(--sa-text)",
                    "&:hover": { bgcolor: "var(--sa-hover)" },
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    {mode === "dark" ? <DarkModeIcon fontSize="small" /> : <LightModeIcon fontSize="small" />}
                    {mode === "dark" ? "Dark Mode" : "Light Mode"}
                  </Box>
                  <Switch
                    checked={mode === "dark"}
                    size="small"
                    onClick={(e) => e.stopPropagation()}
                    onChange={toggleColorMode}
                    sx={{ pointerEvents: "none" }}
                    slotProps={{ input: { "aria-label": "Dark mode" } }}
                  />
                </MenuItem>

                <Divider />

                <MenuItem
                  onClick={handleLogout}
                  sx={{
                    fontWeight: 500,
                    fontSize: 14,
                    color: "var(--sa-text)",
                    "&:hover": { bgcolor: "var(--sa-hover)" },
                  }}
                >
                  Logout
                </MenuItem>
              </Menu>
            </>
          )}
        </Toolbar>
      </AppBar>

      <AddDistrictModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}
