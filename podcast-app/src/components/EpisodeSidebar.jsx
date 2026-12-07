import React, { useMemo } from "react";
import { EpisodeForm } from "./EpisodeForm";
import "../EpisodeSidebar.css";

export function EpisodeSidebar({
  episodes = [],
  allPodcasts = [],
  selectedPodcast = "all",
  selectedPodcastId = null,
  onSelectPodcast,
  onAddEpisode,
  currentUser,
  hideForm = false,
  hidePodcastSelect = false,
  lockPodcastName = false,
}) {
  const podcastOptions = useMemo(() => {
    const seen = new Set();
    const list = [];

    for (const p of allPodcasts) {
      const title = typeof p?.title === "string" ? p.title.trim() : "";
      if (!title) continue;
      const key = title.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ id: p.id, title });
      }
    }

    return list;
  }, [allPodcasts]);

  const selectedPodcastObj = useMemo(() => {
    if (selectedPodcast === "all" && !selectedPodcastId) return null;

    if (selectedPodcastId !== null && selectedPodcastId !== undefined) {
      const byId = allPodcasts.find(
        (p) => Number(p?.id) === Number(selectedPodcastId)
      );
      if (byId) return byId;
    }

    const target = String(selectedPodcast || "").trim().toLowerCase();
    return (
      allPodcasts.find(
        (p) =>
          typeof p?.title === "string" && p.title.trim().toLowerCase() === target
      ) || null
    );
  }, [allPodcasts, selectedPodcast, selectedPodcastId]);

  const filteredEpisodes = useMemo(() => {
    if (selectedPodcast === "all" && !selectedPodcastId) return episodes;

    // На странице деталей подкаста передаётся lockPodcastName и episodes уже относятся к этому подкасту
    if (lockPodcastName && (selectedPodcastId || selectedPodcastObj?.id)) {
      return episodes;
    }

    const targetId = selectedPodcastId ?? selectedPodcastObj?.id;
    const targetTitle = String(selectedPodcastObj?.title || selectedPodcast || "")
      .trim()
      .toLowerCase();

    return episodes.filter((ep) => {
      if (
        targetId !== undefined &&
        targetId !== null &&
        ep.podcastId !== undefined &&
        ep.podcastId !== null
      ) {
        if (Number(ep.podcastId) === Number(targetId)) return true;
      }
      const epTitle =
        typeof ep?.podcastName === "string"
          ? ep.podcastName.trim().toLowerCase()
          : "";
      return epTitle === targetTitle;
    });
  }, [episodes, selectedPodcast, selectedPodcastId, selectedPodcastObj, lockPodcastName]);

  const totalDuration = filteredEpisodes.reduce(
    (acc, ep) => acc + (Number(ep.durationMinutes) || 0),
    0
  );
  const totalPlays = filteredEpisodes.reduce(
    (acc, ep) => acc + (Number(ep.playsCount) || 0),
    0
  );
  const explicitCount = filteredEpisodes.filter(
    (ep) => Boolean(ep.isExplicit)
  ).length;

  const isAdmin = Boolean(
    currentUser &&
      (currentUser.role === "admin" ||
        currentUser.role === "ADMIN" ||
        currentUser.isAdmin === true ||
        currentUser.email?.includes("admin"))
  );

  const defaultPodcastValue =
    selectedPodcast !== "all"
      ? selectedPodcastObj?.title || selectedPodcast
      : "";

  const formPodcastNames = podcastOptions.map((item) => item.title);

  return (
    <aside className="sidebar">
      {!hidePodcastSelect && (
        <div className="filter-group">
          <label className="input-label">Выберите подкаст:</label>
          <select
            value={defaultPodcastValue || "all"}
            onChange={(e) => onSelectPodcast && onSelectPodcast(e.target.value)}
            className="select-input highlight-select"
          >
            <option value="all">Все подкасты</option>
            {podcastOptions.map((item) => (
              <option key={item.id ?? item.title} value={item.title}>
                {item.title}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="stats-card">
        <h3>
          Статистика{" "}
          {selectedPodcast === "all"
            ? "каталога"
            : `«${defaultPodcastValue}»`}
          :
        </h3>
        <ul className="stats-list">
          <li>
            Всего выпусков: <strong>{filteredEpisodes.length}</strong>
          </li>
          <li>
            Общая длительность: <strong>{totalDuration} мин.</strong>
          </li>
          <li>
            Всего прослушиваний: <strong>{totalPlays}</strong>
          </li>
          <li>
            18+: <strong>{explicitCount}</strong>
          </li>
        </ul>
      </div>

      {/* Форма добавления отрисовывается ТОЛЬКО для администратора */}
      {!hideForm && isAdmin && (
        <EpisodeForm
          onAddEpisode={onAddEpisode}
          defaultPodcastName={defaultPodcastValue}
          lockPodcastName={lockPodcastName}
          podcastNames={formPodcastNames}
        />
      )}
    </aside>
  );
}