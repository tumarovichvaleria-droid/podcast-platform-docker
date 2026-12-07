import React from 'react';
import "../PodcastCard.css";
import { resolvePodcastCover } from "../utils/podcastCovers";
export function PodcastCard({ 
  podcast, 
  onSelect, 
  isSubscribed, 
  onToggleSubscribe, 
  currentUser 
}) {
  const defaultCover = 'https://via.placeholder.com/150?text=Podcast';

  // Вычисляем количество выпусков независимо от того, как бэкенд передал данные
  const episodesList = podcast.Episodes || podcast.episodes || [];
  const episodesCount = podcast.episodesCount !== undefined ? podcast.episodesCount : episodesList.length;

  return (
    <div className="podcast-card-custom">
      <img
        src={resolvePodcastCover(podcast)}
        alt={podcast.title}
        className="podcast-card-cover"
        onError={(e) => {
          e.currentTarget.src = "/covers/tech0-podcast.jpg";
        }}
      />

      <div className="podcast-card-info">
        <div className="podcast-card-header">
          <div className="podcast-card-title-group">
            <h3 className="podcast-card-title">{podcast.title}</h3>
            {podcast.author && (
              <span className="podcast-card-author">Автор: {podcast.author}</span>
            )}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleSubscribe(podcast.id);
            }}
            className={`btn-soft-rounded ${isSubscribed ? 'is-subscribed' : ''}`}
          >
            {isSubscribed ? '✓ Вы подписаны' : '+ Подписаться'}
          </button>
        </div>

        <p className="podcast-card-description">
          {podcast.description || 'Описание отсутствует.'}
        </p>

        <div className="podcast-card-footer">
          <span className="podcast-card-badge">
            🎙️ Выпусков: {episodesCount}
          </span>

          <button 
            className="btn-soft-rounded"
            onClick={() => onSelect(podcast)}
          >
            Смотреть выпуски →
          </button>
        </div>
      </div>
    </div>
  );
}