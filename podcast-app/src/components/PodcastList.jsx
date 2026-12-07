import React, { useState, useEffect } from "react";
import { EpisodeSidebar } from "./EpisodeSidebar";
import { AuthForm } from "./AuthForm";
import { PodcastCard } from "./PodcastCard";
import {
  fetchPodcasts,
  fetchSubscriptions,
  addSubscription,
  deleteSubscription,
  addEpisode,
} from "../api";

export default function PodcastList({
  onSelectPodcast,
  currentUser,
  onLoginSuccess,
  onLogout,
}) {
  const [podcasts, setPodcasts] = useState([]);
  const [episodes, setEpisodes] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [selectedPodcast, setSelectedPodcast] = useState("all");
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Загрузка данных (подкасты вместе с их эпизодами из бэкенда)
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);

    const loadData = async () => {
      try {
        const podRes = await fetchPodcasts(controller.signal);
        const podcastsData = podRes.data || [];
        setPodcasts(podcastsData);

        // Собираем все эпизоды изо всех подкастов автоматически
        const allEpisodesFromPodcasts = podcastsData.flatMap(
          (p) => p.Episodes || p.episodes || []
        );
        setEpisodes(allEpisodesFromPodcasts);

        if (currentUser) {
          try {
            const subRes = await fetchSubscriptions();
            setSubscriptions(subRes.data || []);
          } catch (subErr) {
            if (subErr.response?.status === 401) {
              onLogout(); // Автоматически выходим, если токен недействителен
            }
          }
        } else {
          setSubscriptions([]);
        }
      } catch (err) {
        // Игнорируем стандартную ошибку отмены запроса (AbortController / CanceledError)
        if (err.name !== "CanceledError" && err.code !== "ERR_CANCELED") {
          console.error("Ошибка загрузки данных:", err);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
    return () => controller.abort();
  }, [currentUser, onLogout]);

  // Динамический заголовок вкладки браузера
  useEffect(() => {
    if (isLoading) {
      document.title = "Загрузка...";
    } else {
      const count = episodes.length;
      document.title = `Подкасты (${count} вып.)`;
    }
  }, [isLoading, episodes.length]);

  // Обработка подписки/отписки
  const handleToggleSubscribe = async (podcastId) => {
    if (!currentUser) {
      setIsAuthOpen(true);
      return;
    }

    const existingSub = subscriptions.find((s) => s.podcastId === podcastId);

    try {
      if (existingSub) {
        await deleteSubscription(existingSub.id);
        setSubscriptions((prev) => prev.filter((s) => s.id !== existingSub.id));
      } else {
        const res = await addSubscription(podcastId);
        setSubscriptions((prev) => [...prev, res.data]);
      }
    } catch (err) {
      alert(
        "Ошибка при изменении подписки: " +
          (err.response?.data?.error || err.message)
      );
    }
  };

  // Обработка добавления нового выпуска с главной страницы
  const handleAddEpisode = async (newEpisodeData) => {
    try {
      await addEpisode({
        ...newEpisodeData,
        durationMinutes: Number(newEpisodeData.durationMinutes),
        isExplicit: Boolean(newEpisodeData.isExplicit),
      });

      // Перезагружаем актуальный список подкастов и эпизодов с сервера,
      // чтобы подхватился новый подкаст (если он был создан на лету) и новый выпуск
      const podRes = await fetchPodcasts();
      const podcastsData = podRes.data || [];
      setPodcasts(podcastsData);
      setEpisodes(podcastsData.flatMap((p) => p.Episodes || p.episodes || []));

      alert("Выпуск успешно добавлен!");
    } catch (err) {
      alert("Ошибка добавления: " + (err.response?.data?.error || err.message));
    }
  };

  // Фильтрация и сортировка подкастов
  const displayedPodcasts = podcasts
    .filter((p) => {
      if (selectedPodcast !== "all") {
        const currentTitle = (p.title || "").trim().toLowerCase();
        const selected = String(selectedPodcast).trim().toLowerCase();
        if (currentTitle !== selected) return false;
      }

      const query = searchQuery.toLowerCase().trim();
      if (!query) return true;
      return (
        p.title?.toLowerCase().includes(query) ||
        p.description?.toLowerCase().includes(query) ||
        p.author?.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      const aEps = a.Episodes || a.episodes || [];
      const bEps = b.Episodes || b.episodes || [];

      if (sortBy === "duration") {
        const aDur = aEps.reduce(
          (sum, ep) => sum + (Number(ep.durationMinutes) || 0),
          0
        );
        const bDur = bEps.reduce(
          (sum, ep) => sum + (Number(ep.durationMinutes) || 0),
          0
        );
        return bDur - aDur;
      }

      if (sortBy === "plays") {
        const aPlays = aEps.reduce(
          (sum, ep) => sum + (Number(ep.playsCount) || 0),
          0
        );
        const bPlays = bEps.reduce(
          (sum, ep) => sum + (Number(ep.playsCount) || 0),
          0
        );
        return bPlays - aPlays;
      }

      return (b.id || 0) - (a.id || 0);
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
      <AuthForm
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(userData) => {
          onLoginSuccess(userData);
          setIsAuthOpen(false);
        }}
      />

      <EpisodeSidebar
        episodes={episodes}
        allPodcasts={podcasts}
        selectedPodcast={selectedPodcast}
        onSelectPodcast={setSelectedPodcast}
        onAddEpisode={handleAddEpisode}
        hideForm={false}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={onLogout}
      />

      <main className="main-content">
        <div className="controls">
          <input
            type="text"
            placeholder="Поиск по названию, автору или описанию подкаста..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="select-input"
          >
            <option value="newest">Сначала новые</option>
            <option value="duration">По длительности</option>
            <option value="plays">По популярности</option>
          </select>
        </div>

        <div
          className="podcast-grid"
          style={{ display: "flex", flexDirection: "column", gap: "16px" }}
        >
          {displayedPodcasts.length === 0 ? (
            <div className="empty-state">
              <p>Подкасты не найдены.</p>
            </div>
          ) : (
            displayedPodcasts.map((podcast) => (
              <PodcastCard
                key={podcast.id}
                podcast={podcast}
                onSelect={onSelectPodcast}
                isSubscribed={subscriptions.some(
                  (s) => s.podcastId === podcast.id
                )}
                onToggleSubscribe={handleToggleSubscribe}
                currentUser={currentUser}
              />
            ))
          )}
        </div>
      </main>
    </div>
  );
}