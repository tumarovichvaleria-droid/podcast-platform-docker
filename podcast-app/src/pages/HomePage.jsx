import React from "react";
import { Link } from "react-router-dom";
import heroImg from "../assets/hero-podcast.jpg";

export default function HomePage() {
  return (
    <div className="home-page">
      <div className="home-content">
        <span className="home-badge">
          🎙️ Аудиоплатформа нового поколения
        </span>

        <h1 className="home-title">
          СЛУШАЙТЕ ПОДКАСТЫ В ЛЮБОЕ ВРЕМЯ И В ЛЮБОМ МЕСТЕ
        </h1>

        <p className="home-description">
          Увлекательные истории, интервью с экспертами из мира технологий и свежие выпуски, которые вдохновляют, заставляют задуматься или просто поднимают настроение.
        </p>

        <div className="home-actions">
          <Link to="/catalog" className="home-cta">
            <span>Перейти в каталог</span>
            <span className="home-cta-arrow">→</span>
          </Link>
        </div>
      </div>

      <div className="home-media">
        <div className="home-image-frame">
          <img
            src={heroImg}
            alt="Stories Between Us Podcast"
            className="home-image"
          />
        </div>
      </div>
    </div>
  );
}