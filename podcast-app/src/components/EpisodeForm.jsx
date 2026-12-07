import React, { useState, useEffect, useMemo } from "react";

const NEW_PODCAST_OPTION = "__NEW_PODCAST__";

export function EpisodeForm({
  onAddEpisode,
  defaultPodcastName = "",
  lockPodcastName = false,
  podcastNames = [],
}) {
  const [newTitle, setNewTitle] = useState("");
  const [selectedOption, setSelectedOption] = useState(defaultPodcastName || "");
  const [customPodcastName, setCustomPodcastName] = useState("");
  const [newDuration, setNewDuration] = useState("");
  const [newAudioUrl, setNewAudioUrl] = useState("");
  const [newPlaysCount, setNewPlaysCount] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newIsExplicit, setNewIsExplicit] = useState(false);

const uniquePodcastNames = useMemo(() => {
  return Array.from(
    new Set(
      [...(podcastNames || []), defaultPodcastName]
        .map((name) => (typeof name === "string" ? name.trim() : ""))
        .filter(Boolean)
    )
  );
}, [podcastNames, defaultPodcastName]);

  useEffect(() => {
    if (lockPodcastName) {
      setSelectedOption(defaultPodcastName || "");
      return;
    }

    if (defaultPodcastName && defaultPodcastName !== "all") {
      setSelectedOption(defaultPodcastName);
    } else if (
      selectedOption !== NEW_PODCAST_OPTION &&
      !uniquePodcastNames.includes(selectedOption)
    ) {
      setSelectedOption(uniquePodcastNames[0] || NEW_PODCAST_OPTION);
    }
  }, [defaultPodcastName, lockPodcastName, uniquePodcastNames, selectedOption]);

  const isCreatingNewPodcast =
    !lockPodcastName && selectedOption === NEW_PODCAST_OPTION;

  const resolvedPodcastName = lockPodcastName
    ? defaultPodcastName
    : isCreatingNewPodcast
    ? customPodcastName
    : selectedOption;

  const handleSubmit = (e) => {
    e.preventDefault();

    const title = newTitle.trim();
    const podcastName = (resolvedPodcastName || "").trim();
    const durationMinutes = Number(newDuration);
    const playsCount = Number(newPlaysCount) || 0;
    const description = newDescription.trim();
    const audioUrl = newAudioUrl.trim();

    if (!title || !podcastName) {
      alert(
        "Укажите название выпуска и выберите или введите название подкаста!"
      );
      return;
    }

    if (isNaN(durationMinutes) || durationMinutes <= 0) {
      alert("Длительность должна быть положительным числом больше 0!");
      return;
    }

    if (isNaN(playsCount) || playsCount < 0) {
      alert("Количество прослушиваний не может быть отрицательным!");
      return;
    }

    const newEpisode = {
      id: Date.now(),
      title,
      podcastName,
      durationMinutes,
      audioUrl: audioUrl || "https://example.com/audio-default.mp3",
      playsCount,
      description: description || "Описание отсутствует.",
      isExplicit: Boolean(newIsExplicit),
    };

    onAddEpisode(newEpisode);

    setNewTitle("");
    setNewDuration("");
    setNewAudioUrl("");
    setNewPlaysCount("");
    setNewDescription("");
    setNewIsExplicit(false);

    if (!lockPodcastName) {
      setCustomPodcastName("");
      setSelectedOption(podcastName);
    }
  };

  const handleNumberKeyDown = (e) => {
    if (["-", "+", "e", "E"].includes(e.key)) {
      e.preventDefault();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="add-form">
      <h3>Добавить новый выпуск</h3>

      <input
        type="text"
        placeholder="Название выпуска*"
        value={newTitle}
        onChange={(e) => setNewTitle(e.target.value)}
        maxLength={50}
        required
      />

      {lockPodcastName ? (
        <input
          type="text"
          placeholder="Название подкаста*"
          value={defaultPodcastName}
          readOnly
          aria-readonly="true"
          title="Название подкаста задано текущей страницей"
          className="locked-podcast-input"
          maxLength={50}
          required
        />
      ) : (
        <div className="podcast-select-group">
          <select
            value={selectedOption}
            onChange={(e) => setSelectedOption(e.target.value)}
            className={!selectedOption ? "is-placeholder" : undefined}
            required
          >
            <option value="" disabled>
              Выберите подкаст*
            </option>
            {uniquePodcastNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
            <option value={NEW_PODCAST_OPTION} className="new-podcast-option">
              + Новый подкаст...
            </option>
          </select>

          {isCreatingNewPodcast && (
            <input
              type="text"
              placeholder="Название нового подкаста*"
              value={customPodcastName}
              onChange={(e) => setCustomPodcastName(e.target.value)}
              maxLength={50}
              required
            />
          )}
        </div>
      )}

      <div className="form-row">
        <input
          type="number"
          placeholder="Мин*"
          value={newDuration}
          onChange={(e) => setNewDuration(e.target.value)}
          onKeyDown={handleNumberKeyDown}
          min="1"
          required
        />
        <input
          type="number"
          placeholder="Прослушивания"
          value={newPlaysCount}
          onChange={(e) => setNewPlaysCount(e.target.value)}
          onKeyDown={handleNumberKeyDown}
          min="0"
        />
      </div>

      <input
        type="url"
        placeholder="Ссылка на аудио (audioUrl)"
        value={newAudioUrl}
        onChange={(e) => setNewAudioUrl(e.target.value)}
        maxLength={50}
      />

      <textarea
        placeholder="Описание выпуска"
        value={newDescription}
        onChange={(e) => setNewDescription(e.target.value)}
        rows="2"
        maxLength={100}
      />

      <div className="checkbox-subtle">
        <label>
          <input
            type="checkbox"
            checked={newIsExplicit}
            onChange={(e) => setNewIsExplicit(e.target.checked)}
          />
          <span>18+</span>
        </label>
      </div>

      <button type="submit" className="btn-submit">
        Сохранить выпуск
      </button>
    </form>
  );
}