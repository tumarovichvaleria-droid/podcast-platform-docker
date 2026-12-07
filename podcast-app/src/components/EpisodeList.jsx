import React, { useState, useEffect } from "react";
import { EpisodeSidebar } from "./EpisodeSidebar";
import { EpisodeCard } from "./EpisodeCard";
import { AuthForm } from "./AuthForm";
import {
  fetchEpisodes,
  addEpisode,
  updateEpisode,
  deleteEpisode,
} from "../api";

export default function EpisodeList() {
  const [episodes, setEpisodes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

 
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => {
  try {
    const savedUser = localStorage.getItem("user");
    return savedUser && savedUser !== "undefined" ? JSON.parse(savedUser) : null;
  } catch (e) {
    console.error("Ошибка чтения пользователя из localStorage:", e);
    localStorage.removeItem("user");
    return null;
  }
});

  const [selectedPodcast, setSelectedPodcast] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterExplicit, setFilterExplicit] = useState("all");
  const [sortBy, setSortBy] = useState("id");

  const handleLoginSuccess = (userData) => {
    setCurrentUser(userData);
  };

  const handleLogout = () => {
    if (window.confirm("Вы действительно хотите выйти из аккаунта?")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setCurrentUser(null);
    }
  };

 
  const normalizeEpisode = (ep) => ({
    ...ep,
    durationMinutes: Number(ep.durationMinutes),
    playsCount: Number(ep.playsCount) || 0,
    isExplicit: Boolean(ep.isExplicit === true || ep.isExplicit === 1 || ep.isExplicit === "true"),
  });

 const loadEpisodes = () => {
    
    const cached = localStorage.getItem('episodes_cache');
    let hasValidCache = false;
    
    if (cached) {
      try {
        const { timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < 5 * 60 * 1000) {
          hasValidCache = true;
        }
      } catch (e) {}
    }

   
    if (!hasValidCache) {
      setIsLoading(true);
    }
    
    setError(null);
    const controller = new AbortController();

    fetchEpisodes(controller.signal)
      .then((res) => {
        const normalized = (res.data || []).map(normalizeEpisode);
        setEpisodes(normalized);
        setIsLoading(false);
      })
      .catch((err) => {
        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") return;
        setError(
          err.response?.data?.error || err.message || "Ошибка загрузки данных"
        );
        setIsLoading(false);
      });

    return controller;
  };

  useEffect(() => {
    const controller = loadEpisodes();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (isLoading) {
      document.title = " Загрузка подкастов...";
    } else {
      document.title = `Подкасты (${episodes.length} вып.)`;
    }
  }, [episodes.length, isLoading]);

  const handleAddEpisode = async (newEpisodeData) => {
    const tempId = Date.now();
    const tempEpisode = normalizeEpisode({
      ...newEpisodeData,
      id: tempId,
      playsCount: 0,
    });

    const previousEpisodes = [...episodes];
    setEpisodes((prev) => [tempEpisode, ...prev]);

    try {
      const res = await addEpisode({
        ...newEpisodeData,
        durationMinutes: Number(newEpisodeData.durationMinutes),
        isExplicit: Boolean(newEpisodeData.isExplicit),
      });
      setEpisodes((prev) =>
        prev.map((item) => (item.id === tempId ? normalizeEpisode(res.data) : item))
      );
    } catch (err) {
      setEpisodes(previousEpisodes);
      alert(
        "Ошибка при добавлении: " +
          (err.response?.data?.error || err.response?.data?.message || err.message)
      );
    }
  };

  const handleDeleteEpisode = async (id) => {
    if (!window.confirm("Удалить этот выпуск?")) return;

    const previousEpisodes = [...episodes];
    setEpisodes((prev) => prev.filter((item) => item.id !== id));

    try {
      await deleteEpisode(id);
    } catch (err) {
      setEpisodes(previousEpisodes);
      alert(
        "Ошибка при удалении: " +
          (err.response?.data?.error || err.response?.data?.message || err.message)
      );
    }
  };

  const handleUpdateEpisode = async (updatedEpisode) => {
    const previousEpisodes = [...episodes];
    const normalizedUpdated = normalizeEpisode(updatedEpisode);

    
    setEpisodes((prev) =>
      prev.map((ep) => (ep.id === updatedEpisode.id ? normalizedUpdated : ep))
    );

    try {
      const res = await updateEpisode(updatedEpisode.id, normalizedUpdated);
      
      const updatedFromServer = res.data ? normalizeEpisode(res.data) : normalizedUpdated;
      
      setEpisodes((prev) =>
        prev.map((ep) => (ep.id === updatedEpisode.id ? updatedFromServer : ep))
      );
    } catch (err) {
      setEpisodes(previousEpisodes);
      alert(
        "Ошибка при обновлении: " +
          (err.response?.data?.error || err.response?.data?.message || err.message)
      );
    }
  };

  const displayedEpisodes = episodes
    .filter(
      (ep) => selectedPodcast === "all" || ep.podcastName === selectedPodcast
    )
    .filter((ep) => {
      const matchesSearch =
        ep.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ep.podcastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (ep.description &&
          ep.description.toLowerCase().includes(searchQuery.toLowerCase()));

      const isExplicitBool = Boolean(ep.isExplicit);

      if (filterExplicit === "explicit") return matchesSearch && isExplicitBool;
      if (filterExplicit === "clean") return matchesSearch && !isExplicitBool;
      return matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === "duration") return b.durationMinutes - a.durationMinutes;
      if (sortBy === "plays") return b.playsCount - a.playsCount;
      return b.id - a.id;
    });

  if (isLoading) {
    return (
      <div className="loading-spinner">
        <h2>Загрузка каталога подкастов...</h2>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Модальная форма авторизации */}
      <AuthForm
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      <EpisodeSidebar
        episodes={episodes}
        selectedPodcast={selectedPodcast}
        onSelectPodcast={setSelectedPodcast}
        onAddEpisode={handleAddEpisode}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      <main className="main-content">
        {error && (
          <div
            className="error-banner"
            style={{ color: "red", marginBottom: "15px" }}
          >
            <p>Не удалось загрузить данные: {error}</p>
            <button onClick={loadEpisodes}>Повторить попытку</button>
          </div>
        )}

        <div className="controls">
          <input
            type="text"
            placeholder="🔍 Поиск по названию или описанию..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />

          <select
            value={filterExplicit}
            onChange={(e) => setFilterExplicit(e.target.value)}
            className="select-input"
          >
            <option value="all">Все выпуски</option>
            <option value="clean">Без ограничений</option>
            <option value="explicit">18+</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="select-input"
          >
            <option value="id">Сначала новые</option>
            <option value="duration">По длительности</option>
            <option value="plays">По популярности</option>
          </select>
        </div>

        <div className="episode-list">
          {displayedEpisodes.length === 0 ? (
            <div className="empty-state">
              <p>Выпуски не найдены.</p>
            </div>
          ) : (
            displayedEpisodes.map((episode) => (
              <EpisodeCard
                key={episode.id}
                episode={episode}
                onDelete={handleDeleteEpisode}
                onUpdate={handleUpdateEpisode}
              
              />
            ))
          )}
        </div>
      </main>
    </div>
  );
}