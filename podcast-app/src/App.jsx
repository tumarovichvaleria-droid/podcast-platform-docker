import React, { useState, useEffect, useCallback } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useParams,
  useNavigate,
} from "react-router-dom";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import DashboardPage from "./pages/DashboardPage";
import PodcastList from "./components/PodcastList";
import PodcastDetails from "./components/PodcastDetails";
import EpisodeNotifications from "./components/EpisodeNotifications";
import LiveChat from "./components/LiveChatWidget";
import { AuthForm } from "./components/AuthForm";
import { fetchPodcastById } from "./api";
import "./App.css";
import "./Overlays.css";
import "./Pages.css";

const extractValidPodcastId = (value) => {
  const rawId =
    typeof value === "object" && value !== null ? value.id : value;

  if (
    rawId === undefined ||
    rawId === null ||
    rawId === "" ||
    rawId === "undefined"
  ) {
    return null;
  }

  const numId = Number(rawId);
  return Number.isInteger(numId) && numId > 0 ? numId : null;
};

function PodcastDetailsRoute({
  onNotify,
  currentUser,
  onLoginSuccess,
  onLogout,
}) {
  const { id } = useParams();
  const navigate = useNavigate();
  const validId = extractValidPodcastId(id);

  if (!validId) {
    return <Navigate to="/catalog" replace />;
  }

  return (
    <PodcastDetails
      podcastId={validId}
      onBack={() => navigate("/catalog")}
      onPodcastUpdated={() => {}}
      onNotify={onNotify}
      currentUser={currentUser}
      onLoginSuccess={onLoginSuccess}
      onLogout={onLogout}
    />
  );
}

function AppContent() {
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [pendingDashboardRedirect, setPendingDashboardRedirect] = useState(false);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser && savedUser !== "undefined"
        ? JSON.parse(savedUser)
        : null;
    } catch (e) {
      return null;
    }
  });

// В AppContent:
const handleNotify = useCallback((message, type = "info", action = null) => {
  setToast({
    id: Date.now(),
    message,
    type,
    actionLabel: action?.label || null,
    onAction: action?.onClick || null,
  });
}, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleLoginSuccess = (userData) => {
    setCurrentUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
    setIsAuthOpen(false);
    if (pendingDashboardRedirect) {
      setPendingDashboardRedirect(false);
      navigate("/dashboard", { replace: true });
    }
  };

  const handleLogout = () => {
    if (window.confirm("Вы действительно хотите выйти из аккаунта?")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setCurrentUser(null);
    }
  };

  const handleSelectPodcast = (podcastOrId) => {
    const validId = extractValidPodcastId(podcastOrId);
    if (!validId) return;
    navigate(`/catalog/${validId}`);
  };

  return (
    <div className="App">
      <Navbar
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      <AuthForm
        isOpen={isAuthOpen}
        onClose={() => {
          setIsAuthOpen(false);
          if (pendingDashboardRedirect && !currentUser) {
            setPendingDashboardRedirect(false);
            navigate("/", { replace: true });
          }
        }}
        onLoginSuccess={handleLoginSuccess}
      />

      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route
          path="/catalog"
          element={
            <PodcastList
              onSelectPodcast={handleSelectPodcast}
              currentUser={currentUser}
              onLoginSuccess={handleLoginSuccess}
              onLogout={handleLogout}
            />
          }
        />

        <Route
          path="/catalog/:id"
          element={
            <PodcastDetailsRoute
              onNotify={handleNotify}
              currentUser={currentUser}
              onLoginSuccess={handleLoginSuccess}
              onLogout={handleLogout}
            />
          }
        />

        <Route
          path="/dashboard"
          element={
            currentUser ? (
              <DashboardPage
                currentUser={currentUser}
                onNotify={handleNotify}
              />
            ) : (
              <RequireAuthRedirect
                onRequestAuth={() => {
                  setPendingDashboardRedirect(true);
                  setIsAuthOpen(true);
                }}
              />
            )
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {toast && (
        <div className="episode-notifications-container">
          <div
            className="episode-notification-card"
            style={{
              borderLeftColor: toast.type === "warning" ? "#7e57c2" : "#5e35b1",
            }}
            onClick={() => setToast(null)}
          >
            <div className="episode-notification-header">
              <span
                className="episode-notification-badge"
                style={{
                  color: toast.type === "warning" ? "#7e57c2" : "#5e35b1",
                }}
              >
                {toast.type === "warning" ? "Внимание" : "Уведомление"}
              </span>
              <span className="episode-notification-time">сейчас</span>
            </div>
            <p className="episode-notification-title" style={{ margin: 0 }}>
              {toast.message}
            </p>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                className="btn-soft-rounded"
                style={{
                  marginTop: "10px",
                  padding: "6px 14px",
                  fontSize: "13px",
                  background: "#7e57c2",
                  color: "#ffffff",
                  border: "none",
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  const callback = toast.onAction;
                  setToast(null);
                  callback();
                }}
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        </div>
      )}

      <EpisodeNotifications
        onPodcastClick={async (podcastId) => {
          const validId = extractValidPodcastId(podcastId);
          if (!validId) return;

          try {
            const res = await fetchPodcastById(validId);
            if (res.data && extractValidPodcastId(res.data)) {
              navigate(`/catalog/${validId}`);
            }
          } catch (err) {
            console.error("Не удалось открыть подкаст из уведомления:", err);
          }
        }}
      />

      <LiveChat currentUser={currentUser} />
    </div>
  );
}

function RequireAuthRedirect({ onRequestAuth }) {
  useEffect(() => {
    onRequestAuth();
  }, [onRequestAuth]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;