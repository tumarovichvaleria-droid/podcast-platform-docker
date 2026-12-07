import React, { useState, useEffect, useRef } from "react";
import "../EpisodeCard.css";
import { updateEpisode, listenEpisode } from "../api";

const PLAYBACK_RATES = [1, 1.25, 1.5, 2];
const ENGLISH_AUDIO_PATH = "/audio/english.mp3";
const ENGLISH_PODCASTS = ["english club", "english"];

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const totalSec = Math.floor(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const getPositionStorageKey = (userId, episodeId) =>
  `podcast_player_pos_u${userId}_e${episodeId}`;

const resolveEpisodeAudioUrl = (episode) => {
  const podcastName = (episode?.podcastName || "").trim().toLowerCase();
  const combinedText = `${podcastName} ${episode?.title || ""} ${
    episode?.description || ""
  }`.toLowerCase();

  const isEnglish =
    ENGLISH_PODCASTS.includes(podcastName) ||
    combinedText.includes("english") ||
    combinedText.includes("англ");

  if (isEnglish) {
    return ENGLISH_AUDIO_PATH;
  }

  return (episode?.audioUrl || "").trim();
};

export function EpisodeCard({
  episode,
  onDelete,
  onUpdate,
  onRemoveFromList,
  onNotify,
  onOpenAuth,
  currentUser,
  isSavedToWatchlist = false,
  onToggleWatchlist,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // Вариант 1: выпуск изменён другим админом (409)
  const [conflictData, setConflictData] = useState(null);
  // Вариант 2: выпуск удалён другим админом (404 / ENTITY_DELETED)
  const [deletedConflict, setDeletedConflict] = useState(false);

  const [baseUpdatedAt, setBaseUpdatedAt] = useState(episode.updatedAt || null);
  const [editFormData, setEditFormData] = useState({ ...episode });

  // Состояние встроенного аудиоплеера
  const audioRef = useRef(null);
  const hasCountedPlayRef = useRef(false);
  const hasRestoredPosRef = useRef(false);
  const shouldAutoPlayRef = useRef(false);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(
    (Number(episode.durationMinutes) || 0) * 60
  );
  const [playbackRate, setPlaybackRate] = useState(1);

  const userId = currentUser?.id ?? null;
  const effectiveAudioUrl = resolveEpisodeAudioUrl(episode);

  useEffect(() => {
    if (!isEditing) {
      setEditFormData({ ...episode });
      setBaseUpdatedAt(episode.updatedAt || null);
    }
  }, [episode, isEditing]);

  useEffect(() => {
    hasCountedPlayRef.current = false;
    hasRestoredPosRef.current = false;
    shouldAutoPlayRef.current = false;
    setIsPlaying(false);
    setDuration((Number(episode.durationMinutes) || 0) * 60);

    if (userId && episode.id) {
      const saved = Number(
        localStorage.getItem(getPositionStorageKey(userId, episode.id))
      );
      setCurrentTime(Number.isFinite(saved) && saved > 0 ? saved : 0);
    } else {
      setCurrentTime(0);
    }
  }, [episode.id, episode.durationMinutes, userId]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, isPlayerOpen]);

  useEffect(() => {
    if (!isPlayerOpen || !shouldAutoPlayRef.current || !audioRef.current) return;
    shouldAutoPlayRef.current = false;
    const el = audioRef.current;
    el.playbackRate = playbackRate;
    el.play().catch(() => {
      setIsPlaying(false);
    });
  }, [isPlayerOpen, playbackRate]);

  const isAdmin = Boolean(
    currentUser &&
      (currentUser.role === "admin" ||
        currentUser.role === "ADMIN" ||
        currentUser.isAdmin === true ||
        currentUser.email?.includes("admin"))
  );

  const notifyAuthRequired = (
    message = "Авторизуйтесь, чтобы прослушивать выпуски подкастов."
  ) => {
    if (onNotify) {
      onNotify(
        message,
        "warning",
        onOpenAuth
          ? {
              label: "Войти",
              onClick: onOpenAuth,
            }
          : null
      );
    } else if (onOpenAuth) {
      onOpenAuth();
    }
  };

  const handleWatchlistClick = () => {
    if (!currentUser) {
      notifyAuthRequired(
        "Авторизуйтесь, чтобы добавлять выпуски в список «Послушать позже»."
      );
      return;
    }
    if (onToggleWatchlist) {
      onToggleWatchlist(episode);
    }
  };

  const handleStartEdit = () => {
    setEditFormData({
      ...episode,
      isExplicit: Boolean(episode.isExplicit),
      playsCount: episode.playsCount ?? 0,
      audioUrl: episode.audioUrl || "",
      description: episode.description || "",
    });
    setBaseUpdatedAt(episode.updatedAt || null);
    setConflictData(null);
    setDeletedConflict(false);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setConflictData(null);
    setDeletedConflict(false);
    setIsEditing(false);
  };

  const handleSaveEdit = async (e, forceOverwrite = false) => {
    if (e) e.preventDefault();

    const title = editFormData.title?.trim();
    const podcastName = editFormData.podcastName?.trim();
    const durationMinutes = Number(editFormData.durationMinutes);

    if (!title || !podcastName || !durationMinutes) return;

    const payload = {
      ...editFormData,
      id: episode.id ?? editFormData.id,
      title,
      podcastName,
      durationMinutes,
      audioUrl: (editFormData.audioUrl || "").trim(),
      playsCount: Number(editFormData.playsCount) || 0,
      description:
        (editFormData.description || "").trim() || "Описание отсутствует.",
      isExplicit: Boolean(editFormData.isExplicit),
      clientUpdatedAt: baseUpdatedAt || episode.updatedAt,
      forceOverwrite,
    };

    setIsSaving(true);
    try {
      const res = await updateEpisode(payload.id, payload);
      const savedEpisode = res?.data || payload;
      setConflictData(null);
      setDeletedConflict(false);
      setIsEditing(false);
      if (onUpdate) {
        onUpdate(savedEpisode);
      }
    } catch (err) {
      const status = err.response?.status;
      const code = err.response?.data?.code;

      // Вариант 1: параллельное изменение (409 Conflict)
      if (status === 409 && err.response?.data?.currentData) {
        setDeletedConflict(false);
        setConflictData(err.response.data.currentData);
        if (onNotify) {
          onNotify(
            "Этот выпуск уже был изменён другим администратором. Выберите вариант разрешения конфликта.",
            "warning"
          );
        }
        return;
      }

      // Вариант 2: выпуск был удалён другим администратором (404 / ENTITY_DELETED)
      if (status === 404 || code === "ENTITY_DELETED") {
        setConflictData(null);
        setDeletedConflict(true);
        if (onNotify) {
          onNotify(
            "Пока вы редактировали, другой администратор удалил этот выпуск.",
            "warning"
          );
        }
        return;
      }

      alert("Ошибка обновления: " + (err.response?.data?.error || err.message));
    } finally {
      setIsSaving(false);
    }
  };

  const registerPlayOnce = async () => {
    if (!currentUser || hasCountedPlayRef.current) return;
    hasCountedPlayRef.current = true;
    try {
      const res = await listenEpisode(episode.id);
      if (onUpdate && res?.data) {
        onUpdate(res.data);
      }
    } catch (err) {
      console.error("Ошибка обновления счётчика прослушиваний:", err);
    }
  };

  const handleTogglePlay = async () => {
    if (!currentUser) {
      notifyAuthRequired();
      return;
    }

    if (!effectiveAudioUrl) {
      return;
    }

    if (!isPlayerOpen) {
      shouldAutoPlayRef.current = true;
      setIsPlayerOpen(true);
      await registerPlayOnce();
      return;
    }

    const el = audioRef.current;
    if (!el) return;

    if (el.paused) {
      await registerPlayOnce();
      el.playbackRate = playbackRate;
      el.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      el.pause();
    }
  };

  const handleSeekBySeconds = (delta) => {
    if (!currentUser) {
      notifyAuthRequired();
      return;
    }
    const el = audioRef.current;
    if (!el) return;
    const maxTime =
      Number.isFinite(el.duration) && el.duration > 0 ? el.duration : duration;
    const nextTime = Math.min(Math.max(0, el.currentTime + delta), maxTime);
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
    if (userId) {
      localStorage.setItem(
        getPositionStorageKey(userId, episode.id),
        String(nextTime)
      );
    }
  };

  const handleSeekBarChange = (e) => {
    if (!currentUser) {
      notifyAuthRequired();
      return;
    }
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (audioRef.current) {
      audioRef.current.currentTime = nextTime;
    }
    if (userId) {
      localStorage.setItem(
        getPositionStorageKey(userId, episode.id),
        String(nextTime)
      );
    }
  };

  const handleTimeUpdate = () => {
    const el = audioRef.current;
    if (!el) return;
    setCurrentTime(el.currentTime);
    if (userId && !el.paused) {
      localStorage.setItem(
        getPositionStorageKey(userId, episode.id),
        String(el.currentTime)
      );
    }
  };

  const handleLoadedMetadata = () => {
    const el = audioRef.current;
    if (!el) return;
    if (Number.isFinite(el.duration) && el.duration > 0) {
      setDuration(el.duration);
    }
    if (userId && !hasRestoredPosRef.current) {
      hasRestoredPosRef.current = true;
      const saved = Number(
        localStorage.getItem(getPositionStorageKey(userId, episode.id))
      );
      if (Number.isFinite(saved) && saved > 0) {
        const safePos =
          Number.isFinite(el.duration) && el.duration > 0
            ? Math.min(saved, Math.max(0, el.duration - 1))
            : saved;
        el.currentTime = safePos;
        setCurrentTime(safePos);
      }
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    hasRestoredPosRef.current = false;
    if (userId) {
      localStorage.removeItem(getPositionStorageKey(userId, episode.id));
    }
  };

  const handleAudioError = () => {
    setIsPlaying(false);
  };

  if (isEditing && isAdmin) {
    return (
      <form onSubmit={handleSaveEdit} className="episode-card edit-card-form">
        <h3 className="edit-form-title">Редактирование выпуска</h3>

        <div className="form-group">
          <label className="form-label">Название выпуска*</label>
          <input
            type="text"
            value={editFormData.title || ""}
            onChange={(e) =>
              setEditFormData({ ...editFormData, title: e.target.value })
            }
            maxLength={50}
            className="form-input"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Название подкаста*</label>
          <input
            type="text"
            value={editFormData.podcastName || ""}
            onChange={(e) =>
              setEditFormData({ ...editFormData, podcastName: e.target.value })
            }
            maxLength={50}
            className="form-input"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Длительность (в минутах)*</label>
          <input
            type="number"
            value={editFormData.durationMinutes || ""}
            onChange={(e) =>
              setEditFormData({
                ...editFormData,
                durationMinutes: e.target.value,
              })
            }
            onKeyDown={(e) =>
              ["-", "+", "e", "E"].includes(e.key) && e.preventDefault()
            }
            min="1"
            className="form-input"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Количество прослушиваний</label>
          <input
            type="number"
            value={editFormData.playsCount ?? 0}
            onChange={(e) =>
              setEditFormData({ ...editFormData, playsCount: e.target.value })
            }
            onKeyDown={(e) =>
              ["-", "+", "e", "E"].includes(e.key) && e.preventDefault()
            }
            min="0"
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Ссылка на аудиофайл</label>
          <input
            type="url"
            value={editFormData.audioUrl || ""}
            onChange={(e) =>
              setEditFormData({ ...editFormData, audioUrl: e.target.value })
            }
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Описание выпуска</label>
          <textarea
            value={editFormData.description || ""}
            onChange={(e) =>
              setEditFormData({ ...editFormData, description: e.target.value })
            }
            rows="3"
            maxLength={50}
            className="form-textarea"
          />
        </div>

        <div className="checkbox-group">
          <input
            type="checkbox"
            id={`explicit-${episode.id}`}
            checked={Boolean(editFormData.isExplicit)}
            onChange={(e) =>
              setEditFormData({ ...editFormData, isExplicit: e.target.checked })
            }
            className="form-checkbox"
          />
          <label htmlFor={`explicit-${episode.id}`} className="checkbox-label">
            18+
          </label>
        </div>

        {conflictData && (
          <div className="edit-conflict-box">
            <p className="edit-conflict-title">
              ⚠️ Конфликт редактирования: пока вы редактировали, другой
              администратор уже обновил этот выпуск. Ваши изменения сохранены в
              форме — выберите действие:
            </p>
            <div className="edit-conflict-diff">
              <strong>Актуально в базе сейчас:</strong>
              <p>Название: {conflictData.title}</p>
              <p>Длительность: {conflictData.durationMinutes} мин.</p>
              <p>Прослушиваний: {conflictData.playsCount ?? 0}</p>
              <p>Описание: {conflictData.description || "—"}</p>
            </div>
            <div className="edit-conflict-actions">
              <button
                type="button"
                className="btn-save"
                disabled={isSaving}
                onClick={() => handleSaveEdit(null, true)}
              >
                Перезаписать своими данными
              </button>
              <button
                type="button"
                className="btn-cancel"
                onClick={() => {
                  setEditFormData({
                    ...conflictData,
                    isExplicit: Boolean(conflictData.isExplicit),
                    playsCount: conflictData.playsCount ?? 0,
                    audioUrl: conflictData.audioUrl || "",
                    description: conflictData.description || "",
                  });
                  setBaseUpdatedAt(conflictData.updatedAt || null);
                  setConflictData(null);
                  if (onUpdate) {
                    onUpdate(conflictData);
                  }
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
              администратор удалил этот выпуск.
            </p>
            <p className="edit-deleted-text">
              Сохранение невозможно, так как выпуск больше не существует. При
              необходимости скопируйте текст из полей выше перед удалением
              карточки из списка.
            </p>
            <div className="edit-conflict-actions">
              <button
                type="button"
                className="btn-cancel"
                onClick={() => {
                  if (onRemoveFromList) {
                    onRemoveFromList(episode.id);
                  }
                }}
              >
                Убрать из списка
              </button>
            </div>
          </div>
        )}

        <div className="edit-form-actions">
          {!deletedConflict && (
            <button type="submit" disabled={isSaving} className="btn-save">
              {isSaving ? "Сохранение..." : "Сохранить"}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (deletedConflict && onRemoveFromList) {
                onRemoveFromList(episode.id);
                return;
              }
              handleCancelEdit();
            }}
            className="btn-cancel"
          >
            {deletedConflict ? "Закрыть" : "Отмена"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="episode-card">
      <div className="episode-header">
        <div>
          <span className="podcast-tag">{episode.podcastName}</span>
          <h2 className="episode-title">{episode.title}</h2>
        </div>
        {Boolean(episode.isExplicit) && (
          <span className="badge-explicit">18+</span>
        )}
      </div>

      <p className="episode-description">{episode.description}</p>

      <div className="episode-meta">
        <span>⏱️ {episode.durationMinutes} мин.</span>
        <span>🎧 {episode.playsCount || 0} прослушиваний</span>
        {effectiveAudioUrl && (
          <button
            type="button"
            onClick={handleTogglePlay}
            className="audio-play-trigger"
          >
            {currentUser && isPlayerOpen && isPlaying
              ? "⏸ Пауза"
              : "▶ Слушать"}
          </button>
        )}
        <button
          type="button"
          onClick={handleWatchlistClick}
          className={`watchlist-toggle-btn ${
            isSavedToWatchlist ? "is-saved" : ""
          }`}
        >
          {isSavedToWatchlist ? "✓ В списке «Послушать позже»" : "+ Послушать позже"}
        </button>
      </div>

      {currentUser && isPlayerOpen && effectiveAudioUrl && (
        <div className="episode-audio-player">
          <audio
            ref={audioRef}
            src={effectiveAudioUrl}
            preload="metadata"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleEnded}
            onError={handleAudioError}
          />

          <div className="episode-player-controls">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="player-btn-main"
            >
              {isPlaying ? "⏸ Пауза" : "▶ Играть"}
            </button>

            <button
              type="button"
              onClick={() => handleSeekBySeconds(-10)}
              className="player-btn-seek"
              title="Назад на 10 секунд"
            >
              -10с
            </button>

            <button
              type="button"
              onClick={() => handleSeekBySeconds(10)}
              className="player-btn-seek"
              title="Вперёд на 10 секунд"
            >
              +10с
            </button>

            <span className="player-time-label">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            <div className="player-rate-group">
              {PLAYBACK_RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setPlaybackRate(rate)}
                  className={`player-rate-btn ${
                    playbackRate === rate ? "is-active" : ""
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={duration > 0 ? duration : 100}
            step={0.5}
            value={Math.min(currentTime, duration > 0 ? duration : 100)}
            onChange={handleSeekBarChange}
            className="player-progress-bar"
            aria-label="Перемотка выпуска"
          />
        </div>
      )}

      {isAdmin && (
        <div className="card-actions">
          <button onClick={handleStartEdit} className="btn-edit">
            Редактировать
          </button>
          <button onClick={() => onDelete(episode.id)} className="btn-delete">
            Удалить
          </button>
        </div>
      )}
    </div>
  );
}