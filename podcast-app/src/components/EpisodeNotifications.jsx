import React, { useState, useEffect } from 'react';
import "../Overlays.css";
import { socket } from '../socket';

export default function EpisodeNotifications({ onPodcastClick }) {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    function handleNewEpisode(episode) {
      setTimeout(() => {
        setNotifications((prev) => [episode, ...prev]);
      }, 150);

      
      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== episode.id || n.time !== episode.time));
      }, 9000);
    }

    socket.on('newEpisodeNotification', handleNewEpisode);

    return () => {
      socket.off('newEpisodeNotification', handleNewEpisode);
    };
  }, []);

  if (notifications.length === 0) return null;

  return (
    <div className="episode-notifications-container">
      {notifications.map((note, index) => (
        <div 
          key={index} 
          className="episode-notification-card"
          onClick={() => {
            if (note.podcastId && onPodcastClick) {
              onPodcastClick(note.podcastId);
              setNotifications((prev) => prev.filter((n) => n.id !== note.id));
            }
          }}
        >
          <div className="episode-notification-header">
            <span className="episode-notification-badge">
              🎧 Новый эпизод! (Кликните, чтобы открыть)
            </span>
            <small className="episode-notification-time">{note.time}</small>
          </div>
          <p className="episode-notification-title">
            {note.title}
          </p>
          <p className="episode-notification-podcast">
            Подкаст: {note.podcastName}
          </p>
        </div>
      ))}
    </div>
  );
}