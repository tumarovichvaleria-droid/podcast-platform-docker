import React, { useState, useEffect, useCallback } from "react";
import { EpisodeSidebar } from "./EpisodeSidebar";
import { EpisodeCard } from "./EpisodeCard";
import { AuthForm } from "./AuthForm";
import { PodcastComments } from "./PodcastComments";
import "../PodcastCard.css";
import { resolvePodcastCover } from "../utils/podcastCovers";
import {
  fetchPodcastById,
  fetchSubscriptions,
  addSubscription,
  deleteSubscription,
  addEpisode,
  deleteEpisode,
  updatePodcast,
  deletePodcast,
  fetchWatchlist,
  toggleWatchlistEpisode,
} from "../api";

const parseValidId = (value) => {
  if (
    value === undefined ||
    value === null ||
    value === "" ||
    value === "undefined"
  ) {
    return null;
  }
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
};

const isMissingPodcastError = (err) => {
  const status = err?.response?.status;
  const serverMsg = String(
    err?.response?.data?.error ||
      err?.response?.data?.message ||
      err?.message ||
      ""
  ).toLowerCase();

  return (
    status === 404 ||
    serverMsg.includes("not found") ||
    serverMsg.includes("не найден") ||
    serverMsg.includes("не существует") ||
    (status === 400 && serverMsg.includes("podcast"))
  );
};

export default function PodcastDetails({
  podcastId,
  onBack,
  onPodcastUpdated,
  onNotify,
  currentUser,
  onLoginSuccess,
  onLogout,
}) {
  const validPodcastId = parseValidId(podcastId);

  const [podcast, setPodcast] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [watchlistItems, setWatchlistItems] = useState([]);
  const [isLoading, setIsLoading] = useState(Boolean(validPodcastId));
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  const [isEditingPodcast, setIsEditingPodcast] = useState(false);
  const [isSavingPodcast, setIsSavingPodcast] = useState(false);

  const [conflictData, setConflictData] = useState(null);

  const [deletedConflict, setDeletedConflict] = useState(false);

  const [podcastForm, setPodcastForm] = useState({
    title: "",
    author: "",
    description: "",
    coverUrl: "",
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [filterExplicit, setFilterExplicit] = useState("all");
  const [sortBy, setSortBy] = useState("id");

  const isAdmin = Boolean(
    currentUser &&
      (currentUser.role === "admin" ||
        currentUser.role === "ADMIN" ||
        currentUser.isAdmin === true ||
        currentUser.email?.includes("admin"))
  );

  const normalizeEpisode = (ep) => ({
    ...ep,
    durationMinutes: Number(ep.durationMinutes),
    playsCount: Number(ep.playsCount) || 0,
    isExplicit: Boolean(
      ep.isExplicit === true || ep.isExplicit === 1 || ep.isExplicit === "true"
    ),
  });

  const syncPodcastForm = (pod) => {
    setPodcastForm({
      title: pod.title || "",
      author: pod.author || "",
      description: pod.description || "",
      coverUrl: pod.coverUrl || "",
    });
  };

  const loadWatchlist = useCallback(async () => {
    if (!currentUser) {
      setWatchlistItems([]);
      return;
    }
    try {
      const res = await fetchWatchlist();
      setWatchlistItems(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      console.error("Ошибка загрузки списка «Послушать позже»:", err);
    }
  }, [currentUser]);

  const loadPodcastData = useCallback(async () => {
    if (!validPodcastId) {
      setIsLoading(false);
      setPodcast(null);
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetchPodcastById(validPodcastId);
      setPodcast(res.data);
      syncPodcastForm(res.data);
      setEpisodes(
        (res.data.episodes || res.data.Episodes || []).map(normalizeEpisode)
      );
      if (currentUser) {
        try {
          const subRes = await fetchSubscriptions();
          setSubscriptions(subRes.data || []);
        } catch (e) {}
      }
    } catch (err) {
      console.error("Ошибка загрузки подкаста:", err);
      setPodcast(null);
    } finally {
      setIsLoading(false);
    }
  }, [validPodcastId, currentUser]);

  useEffect(() => {
    loadPodcastData();
  }, [loadPodcastData]);

  useEffect(() => {
    loadWatchlist();
  }, [loadWatchlist]);

  useEffect(() => {
    if (isLoading) {
      document.title = "⏳ Загрузка...";
    } else if (podcast) {
      document.title = `${podcast.title} (${episodes.length} вып.)`;
    }
  }, [isLoading, podcast, episodes.length]);

  const savedEpisodeIds = new Set(
    watchlistItems.map((item) => Number(item.episodeId ?? item.id))
  );

  const handleToggleWatchlist = async (episode) => {
    if (!currentUser) {
      setIsAuthOpen(true);
      return;
    }
    try {
      const res = await toggleWatchlistEpisode(episode.id);
      const saved = Boolean(res?.data?.saved);
      if (saved) {
        setWatchlistItems((prev) => [
          { ...episode, episodeId: episode.id },
          ...prev.filter(
            (item) => Number(item.episodeId ?? item.id) !== Number(episode.id)
          ),
        ]);
        onNotify?.("Добавлено в «Послушать позже»", "success");
      } else {
        setWatchlistItems((prev) =>
          prev.filter(
            (item) => Number(item.episodeId ?? item.id) !== Number(episode.id)
          )
        );
        onNotify?.("Удалено из «Послушать позже»", "info");
      }
    } catch (err) {
      alert(
        "Не удалось обновить список «Послушать позже»: " +
          (err.response?.data?.error || err.message)
      );
    }
  };

  const handleStartEditPodcast = () => {
    if (!isAdmin || !podcast) return;
    syncPodcastForm(podcast);
    setConflictData(null);
    setDeletedConflict(false);
    setIsEditingPodcast(true);
  };

  const handleSavePodcast = async (e, forceOverwrite = false) => {
    if (e) e.preventDefault();
    if (!podcast || !validPodcastId) return;

    setIsSavingPodcast(true);
    try {
      const nextTitle = podcastForm.title.trim();
      const payload = {
        title: nextTitle,
        clientUpdatedAt: podcast.updatedAt,
        forceOverwrite,
      };
      if (podcastForm.author.trim()) {
        payload.author = podcastForm.author.trim();
      }
      if (podcastForm.description.trim()) {
        payload.description = podcastForm.description.trim();
      }
      if (podcastForm.coverUrl.trim()) {
        payload.coverUrl = podcastForm.coverUrl.trim();
      }

      const res = await updatePodcast(validPodcastId, payload);
      const updated = {
        ...podcast,
        ...(res.data || {}),
        title: nextTitle,
      };

      setPodcast(updated);
      syncPodcastForm(updated);
      setEpisodes((prev) =>
        prev.map((ep) => ({ ...ep, podcastName: nextTitle }))
      );
      setConflictData(null);
      setDeletedConflict(false);
      setIsEditingPodcast(false);
      if (onPodcastUpdated) {
        onPodcastUpdated(updated);
      }
    } catch (err) {
      const status = err.response?.status;
      const code = err.response?.data?.code;

      if (status === 409 && err.response?.data?.currentData) {
        setDeletedConflict(false);
        setConflictData(err.response.data.currentData);
        if (onNotify) {
          onNotify(
            "Подкаст был изменён другим администратором. Выберите вариант разрешения конфликта.",
            "warning"
          );
        }
        return;
      }

      if (status === 404 || code === "ENTITY_DELETED") {
        setConflictData(null);
        setDeletedConflict(true);
        if (onNotify) {
          onNotify(
            "Пока вы редактировали, другой администратор удалил этот подкаст.",
            "warning"
          );
        }
        return;
      }

      alert(
        "Ошибка обновления подкаста: " +
          (err.response?.data?.error || err.message)
      );
    } finally {
      setIsSavingPodcast(false);
    }
  };

  const handleDeletePodcast = async () => {
    if (!podcast || !validPodcastId || !isAdmin) return;
    if (
      !window.confirm(
        `Удалить подкаст «${podcast.title}» и все связанные с ним выпуски?`
      )
    ) {
      return;
    }

    try {
      await deletePodcast(validPodcastId);
      onBack();
    } catch (err) {
      alert(
        "Ошибка удаления подкаста: " +
          (err.response?.data?.error || err.message)
      );
    }
  };

  const isSubscribed =
    validPodcastId !== null &&
    subscriptions.some((s) => s.podcastId === validPodcastId);

  const handleToggleSubscribe = async () => {
    if (!validPodcastId) return;
    if (!currentUser) {
      setIsAuthOpen(true);
      return;
    }

    try {
      const existingSub = subscriptions.find(
        (s) => s.podcastId === validPodcastId
      );
      if (existingSub) {
        await deleteSubscription(existingSub.id);
        setSubscriptions((prev) =>
          prev.filter((s) => s.id !== existingSub.id)
        );
      } else {
        const res = await addSubscription(validPodcastId);
        setSubscriptions((prev) => [...prev, res.data]);
      }
    } catch (err) {
      if (isMissingPodcastError(err)) {
        const message = "Такого подкаста больше не существует.";
        if (onNotify) {
          onNotify(message, "warning");
        } else {
          alert(message);
        }
        onBack();
        return;
      }

      alert(
        "Ошибка изменения подписки: " +
          (err.response?.data?.error || err.message)
      );
    }
  };

  const handleAddEpisode = async (newEpisodeData) => {
    if (!podcast || !validPodcastId) return;

    try {
      const res = await addEpisode({
        ...newEpisodeData,
        podcastId: validPodcastId,
        podcastName: podcast.title,
        durationMinutes: Number(newEpisodeData.durationMinutes),
        isExplicit: Boolean(newEpisodeData.isExplicit),
      });

      const createdEpisode = normalizeEpisode(res.data);

      if (
        createdEpisode.podcastId === validPodcastId ||
        createdEpisode.podcastName === podcast.title
      ) {
        setEpisodes((prev) => [createdEpisode, ...prev]);
      } else {
        alert(
          `Выпуск успешно добавлен, но он принадлежит другому подкасту («${createdEpisode.podcastName}»)!`
        );
      }
    } catch (err) {
      alert(
        "Ошибка добавления: " + (err.response?.data?.error || err.message)
      );
    }
  };

  const handleDeleteEpisode = async (id) => {
    if (!window.confirm("Удалить этот выпуск?")) return;
    const prev = [...episodes];
    setEpisodes((ep) => ep.filter((item) => item.id !== id));
    try {
      await deleteEpisode(id);
    } catch (err) {
      setEpisodes(prev);
      alert("Ошибка удаления: " + (err.response?.data?.error || err.message));
    }
  };

  const handleUpdateEpisode = (updatedEpisode) => {
    const normalized = normalizeEpisode(updatedEpisode);
    setEpisodes((items) =>
      items.map((ep) => (ep.id === updatedEpisode.id ? normalized : ep))
    );
  };

  const handleRemoveEpisodeFromList = (id) => {
    setEpisodes((items) => items.filter((ep) => ep.id !== id));
  };

  const displayedEpisodes = episodes
    .filter((ep) => {
      const matchesSearch =
        ep.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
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

  if (!validPodcastId) {
    return (
      <div className="empty-state">
        <p>Некорректный идентификатор подкаста.</p>
        <button onClick={onBack} className="btn-home-back">
          ← Главная
        </button>
      </div>
    );
  }

  if (isLoading)
    return (
      <div className="loading-spinner">
        <h2>🎙️ Загрузка выпусков...</h2>
      </div>
    );
  if (!podcast) return <div>Подкаст не найден</div>;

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
        selectedPodcast={podcast.title}
        selectedPodcastId={validPodcastId}
        onAddEpisode={handleAddEpisode}
        hideForm={false}
        hidePodcastSelect={true}
        lockPodcastName={true}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={onLogout}
      />

      <main className="main-content">
        <button onClick={onBack} className="btn-home-back">
          ← Главная
        </button>

        {isEditingPodcast ? (
          <div className="podcast-header-card podcast-edit-card">
            <h3 className="podcast-edit-title">Редактирование подкаста</h3>

            <form onSubmit={handleSavePodcast} className="podcast-edit-form">
              <div>
                <label className="podcast-edit-label">Название подкаста*</label>
                <input
                  type="text"
                  value={podcastForm.title}
                  onChange={(e) =>
                    setPodcastForm((prev) => ({
                      ...prev,
                      title: e.target.value,
                    }))
                  }
                  placeholder="Введите название подкаста"
                  maxLength={50}
                  required
                  className="podcast-edit-input"
                />
              </div>

              <div>
                <label className="podcast-edit-label">Автор</label>
                <input
                  type="text"
                  value={podcastForm.author}
                  onChange={(e) =>
                    setPodcastForm((prev) => ({
                      ...prev,
                      author: e.target.value,
                    }))
                  }
                  placeholder="Имя автора"
                  maxLength={50}
                  className="podcast-edit-input"
                />
              </div>

              <div>
                <label className="podcast-edit-label">Ссылка на обложку</label>
                <input
                  type="text"
                  value={podcastForm.coverUrl}
                  onChange={(e) =>
                    setPodcastForm((prev) => ({
                      ...prev,
                      coverUrl: e.target.value,
                    }))
                  }
                  placeholder="https://example.com/cover.png"
                  maxLength={100}
                  className="podcast-edit-input"
                />
              </div>

              <div>
                <label className="podcast-edit-label">Описание подкаста</label>
                <textarea
                  value={podcastForm.description}
                  onChange={(e) =>
                    setPodcastForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Краткое описание подкаста"
                  maxLength={150}
                  rows={3}
                  className="podcast-edit-textarea"
                />
              </div>

              {conflictData && (
                <div className="edit-conflict-box">
                  <p className="edit-conflict-title">
                    ⚠️ Конфликт редактирования: пока вы редактировали, другой
                    администратор уже обновил этот подкаст. Ваши изменения
                    сохранены в форме — выберите действие:
                  </p>
                  <div className="edit-conflict-diff">
                    <strong>Актуально в базе сейчас:</strong>
                    <p>Название: {conflictData.title}</p>
                    <p>Автор: {conflictData.author || "—"}</p>
                    <p>Описание: {conflictData.description || "—"}</p>
                  </div>
                  <div className="edit-conflict-actions">
                    <button
                      type="button"
                      className="btn-podcast-save"
                      disabled={isSavingPodcast}
                      onClick={() => handleSavePodcast(null, true)}
                    >
                      Перезаписать своими данными
                    </button>
                    <button
                      type="button"
                      className="btn-podcast-cancel"
                      onClick={() => {
                        setPodcast(conflictData);
                        syncPodcastForm(conflictData);
                        setConflictData(null);
                      }}
                    >
                      Принять версию из базы
                    </button>
                  </div>
                </div>
              )}

              {deletedConflict && (
                <div className="edit-deleted-box">
                  <p className="edit-deleted-title">
                    🗑️ Конфликт редактирования: пока вы редактировали, другой
                    администратор удалил этот подкаст.
                  </p>
                  <p className="edit-deleted-text">
                    Сохранение невозможно, так как подкаст больше не существует.
                    При необходимости скопируйте введённый текст из полей выше
                    перед возвратом.
                  </p>
                  <div className="edit-conflict-actions">
                    <button
                      type="button"
                      className="btn-podcast-cancel"
                      onClick={onBack}
                    >
                      Вернуться на главную
                    </button>
                  </div>
                </div>
              )}

              <div className="podcast-edit-actions">
                {!deletedConflict && (
                  <button
                    type="submit"
                    disabled={isSavingPodcast}
                    className="btn-podcast-save"
                  >
                    {isSavingPodcast ? "Сохранение..." : "Сохранить"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (deletedConflict) {
                      onBack();
                      return;
                    }
                    syncPodcastForm(podcast);
                    setConflictData(null);
                    setIsEditingPodcast(false);
                  }}
                  className="btn-podcast-cancel"
                >
                  {deletedConflict ? "Закрыть" : "Отмена"}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="podcast-header-card podcast-header-card--details">
            <div className="podcast-header-main">
              <img
                src={resolvePodcastCover(podcast)}
                alt={podcast.title}
                className="podcast-header-cover"
                onError={(e) => {
                  e.currentTarget.src = "/covers/tech0-podcast.jpg";
                }}
              />

              <div className="podcast-header-info">
                <div className="podcast-header-top">
                  <div>
                    <h2 className="podcast-header-title">{podcast.title}</h2>
                    {podcast.author && (
                      <p className="podcast-header-author">
                        Автор: {podcast.author}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={handleToggleSubscribe}
                    className={`btn-soft-rounded ${
                      isSubscribed ? "is-subscribed" : ""
                    }`}
                  >
                    {isSubscribed ? "✓ Вы подписаны" : "+ Подписаться"}
                  </button>
                </div>

                <p className="podcast-header-description">
                  {podcast.description || "Описание отсутствует."}
                </p>
              </div>
            </div>

            {isAdmin && (
              <div className="podcast-admin-actions">
                <button
                  type="button"
                  onClick={handleStartEditPodcast}
                  className="btn-podcast-edit"
                >
                  Редактировать
                </button>
                <button
                  type="button"
                  onClick={handleDeletePodcast}
                  className="btn-podcast-delete"
                >
                  Удалить
                </button>
              </div>
            )}
          </div>
        )}

        <div className="controls">
          <input
            type="text"
            placeholder="🔍 Поиск по выпуску или описанию..."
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
            displayedEpisodes.map((ep) => (
              <EpisodeCard
                key={ep.id}
                episode={ep}
                onDelete={handleDeleteEpisode}
                onUpdate={handleUpdateEpisode}
                onRemoveFromList={handleRemoveEpisodeFromList}
                onNotify={onNotify}
                onOpenAuth={() => setIsAuthOpen(true)}
                isSavedToWatchlist={savedEpisodeIds.has(Number(ep.id))}
                onToggleWatchlist={handleToggleWatchlist}
                currentUser={currentUser}
              />
            ))
          )}
        </div>

        <PodcastComments
          podcastId={validPodcastId}
          currentUser={currentUser}
          onOpenAuth={() => setIsAuthOpen(true)}
          onNotify={onNotify}
        />
      </main>
    </div>
  );
}