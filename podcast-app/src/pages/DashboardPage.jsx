import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  fetchPodcasts,
  fetchSubscriptions,
  fetchAllSubscriptions,
  fetchAllComments,
  deleteSubscription,
  fetchWatchlist,
  toggleWatchlistEpisode,
} from "../api";
import { downloadAdminAnalyticsDocx } from "../utils/exportAnalyticsDocx";
import { resolvePodcastCover } from "../utils/podcastCovers";

const getMonthKey = (dateValue) => {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

export default function DashboardPage({ currentUser, onNotify }) {
  const [subscribedPodcasts, setSubscribedPodcasts] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [watchlistItems, setWatchlistItems] = useState([]);
  const [allSubscriptions, setAllSubscriptions] = useState([]);
  const [allComments, setAllComments] = useState([]);
  const [catalogPodcasts, setCatalogPodcasts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const [popularityMetric, setPopularityMetric] = useState("subscriptions"); // 'subscriptions' | 'plays' | 'comments'
  const [selectedMonth, setSelectedMonth] = useState(() => getMonthKey(new Date()));
  const [adminSearch, setAdminSearch] = useState("");
  const [selectedPodcastFilter, setSelectedPodcastFilter] = useState("all");

  const navigate = useNavigate();

  const isAdmin = Boolean(
    currentUser &&
      (currentUser.role === "admin" ||
        currentUser.role === "ADMIN" ||
        currentUser.isAdmin === true ||
        currentUser.email?.toLowerCase().includes("admin"))
  );

  const loadDashboardData = useCallback(async () => {
    if (!currentUser) {
      setWatchlistItems([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const podRes = await fetchPodcasts();
      const allPodcasts = podRes.data || [];
      setCatalogPodcasts(allPodcasts);

      if (isAdmin) {
        setWatchlistItems([]);
        const allSubRes = await fetchAllSubscriptions();
        setAllSubscriptions(allSubRes.data || []);

        try {
          const commentsRes = await fetchAllComments();
          const rawComments = commentsRes?.data;
          const list = Array.isArray(rawComments)
            ? rawComments
            : Array.isArray(rawComments?.comments)
            ? rawComments.comments
            : Array.isArray(rawComments?.data)
            ? rawComments.data
            : [];
          setAllComments(list);
        } catch (commentErr) {
          console.warn("Не удалось загрузить все комментарии для аналитики:", commentErr);
          setAllComments([]);
        }
      } else {
        const [subRes, watchRes] = await Promise.all([
          fetchSubscriptions(),
          fetchWatchlist().catch((watchErr) => {
            console.warn("Не удалось загрузить список «Послушать позже»:", watchErr);
            return { data: [] };
          }),
        ]);

        const userSubs = subRes.data || [];
        setSubscriptions(userSubs);
        setWatchlistItems(Array.isArray(watchRes?.data) ? watchRes.data : []);

        const matched = allPodcasts.filter((pod) =>
          userSubs.some((sub) => Number(sub.podcastId) === Number(pod.id))
        );
        setSubscribedPodcasts(matched);
      }
    } catch (err) {
      console.error("Ошибка загрузки данных кабинета:", err);
      if (onNotify) {
        onNotify(
          err.response?.data?.error || "Не удалось загрузить данные подписок",
          "warning"
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, isAdmin, onNotify]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleUnsubscribe = async (podcastId) => {
    const subRecord = subscriptions.find(
      (s) => Number(s.podcastId) === Number(podcastId)
    );
    if (!subRecord) return;

    try {
      await deleteSubscription(subRecord.id);
      setSubscriptions((prev) => prev.filter((s) => s.id !== subRecord.id));
      setSubscribedPodcasts((prev) =>
        prev.filter((p) => Number(p.id) !== Number(podcastId))
      );
      if (onNotify) onNotify("Подписка отменена", "info");
    } catch (err) {
      alert(
        "Не удалось отписаться: " + (err.response?.data?.error || err.message)
      );
    }
  };

  const handleRemoveFromWatchlist = async (episodeId) => {
    try {
      await toggleWatchlistEpisode(episodeId);
      setWatchlistItems((prev) =>
        prev.filter(
          (item) => Number(item.episodeId ?? item.id) !== Number(episodeId)
        )
      );
      if (onNotify) {
        onNotify("Удалено из «Послушать позже»", "info");
      }
    } catch (err) {
      alert(
        "Не удалось удалить выпуск из списка: " +
          (err.response?.data?.error || err.message)
      );
    }
  };

  const handleAdminDeleteSubscription = async (subscriptionId) => {
    if (!window.confirm("Удалить эту подписку пользователя?")) return;

    try {
      await deleteSubscription(subscriptionId);
      setAllSubscriptions((prev) => prev.filter((s) => s.id !== subscriptionId));
      if (onNotify) onNotify("Подписка удалена администратором", "info");
    } catch (err) {
      alert(
        "Не удалось удалить подписку: " +
          (err.response?.data?.error || err.message)
      );
    }
  };

  const userInitial = (currentUser?.email?.[0] || "U").toUpperCase();

  // Только ОДИН самый свежий выпуск из одного последнего подписанного подкаста
  const latestSubscribedEpisode = (() => {
    const episodesFromSubs = subscribedPodcasts.flatMap((pod) =>
      (pod.episodes || pod.Episodes || []).map((ep) => ({
        ...ep,
        podcastTitle: pod.title,
        podcastId: pod.id,
      }))
    );

    if (episodesFromSubs.length === 0) return null;

    return episodesFromSubs.sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeB !== timeA) return timeB - timeA;
      return Number(b.id) - Number(a.id);
    })[0];
  })();

  const totalEpisodesInSubs = subscribedPodcasts.reduce(
    (sum, p) => sum + (p.episodes || p.Episodes || []).length,
    0
  );
  const totalMinutesInSubs = subscribedPodcasts.reduce(
    (sum, p) =>
      sum +
      (p.episodes || p.Episodes || []).reduce(
        (epSum, ep) => epSum + (Number(ep.durationMinutes) || 0),
        0
      ),
    0
  );

  // Агрегация метрик по каждому подкасту: подписки, прослушивания, комментарии
  const podcastAnalyticsList = (() => {
    const map = new Map();

    for (const pod of catalogPodcasts) {
      const pid = Number(pod.id);
      const eps = pod.episodes || pod.Episodes || [];
      const playsSum = eps.reduce(
        (sum, ep) => sum + (Number(ep.playsCount) || 0),
        0
      );
      map.set(pid, {
        podcastId: pid,
        title: pod.title,
        subscribersCount: 0,
        playsCount: playsSum,
        commentsCount: 0,
      });
    }

    for (const sub of allSubscriptions) {
      const pid = Number(sub.podcastId);
      const item = map.get(pid) || {
        podcastId: pid,
        title: sub.Podcast?.title || `Подкаст #${pid}`,
        subscribersCount: 0,
        playsCount: 0,
        commentsCount: 0,
      };
      item.subscribersCount += 1;
      map.set(pid, item);
    }

    for (const comment of allComments) {
      const pid = Number(comment.podcastId);
      if (!map.has(pid)) continue;
      map.get(pid).commentsCount += 1;
    }

    const list = Array.from(map.values());

    return list.sort((a, b) => {
      if (popularityMetric === "plays") {
        return b.playsCount - a.playsCount || b.subscribersCount - a.subscribersCount;
      }
      if (popularityMetric === "comments") {
        return b.commentsCount - a.commentsCount || b.subscribersCount - a.subscribersCount;
      }
      return b.subscribersCount - a.subscribersCount || b.playsCount - a.playsCount;
    });
  })();

  // Топ выпусков по прослушиваниям
  const topEpisodesByPlays = (() => {
    const allEps = catalogPodcasts.flatMap((pod) =>
      (pod.episodes || pod.Episodes || []).map((ep) => ({
        ...ep,
        podcastName: ep.podcastName || pod.title,
        playsCount: Number(ep.playsCount) || 0,
      }))
    );

    return allEps
      .sort((a, b) => b.playsCount - a.playsCount)
      .slice(0, 5);
  })();

  // Метрики за выбранный месяц
  const periodSubscriptionsCount = allSubscriptions.filter(
    (s) => !selectedMonth || getMonthKey(s.createdAt) === selectedMonth
  ).length;

  const periodComments = allComments.filter(
    (c) => !selectedMonth || getMonthKey(c.createdAt) === selectedMonth
  );

  // Активность комментаторов за выбранный месяц
  const topCommenters = (() => {
    const map = new Map();

    for (const c of allComments) {
      const uid = c.User?.id ?? c.userId ?? "unknown";
      const email = c.User?.email || `Пользователь #${uid}`;
      const isInPeriod = !selectedMonth || getMonthKey(c.createdAt) === selectedMonth;

      const entry = map.get(uid) || {
        userId: uid,
        email,
        periodCount: 0,
        totalCount: 0,
      };
      entry.totalCount += 1;
      if (isInPeriod) {
        entry.periodCount += 1;
      }
      map.set(uid, entry);
    }

    return Array.from(map.values())
      .filter((u) => u.periodCount > 0)
      .sort((a, b) => b.periodCount - a.periodCount || b.totalCount - a.totalCount)
      .slice(0, 5);
  })();

  const totalEpisodesCount = catalogPodcasts.reduce(
    (sum, p) => sum + (p.episodes || p.Episodes || []).length,
    0
  );
  const totalPlaysCount = catalogPodcasts.reduce(
    (sum, p) =>
      sum +
      (p.episodes || p.Episodes || []).reduce(
        (epSum, ep) => epSum + (Number(ep.playsCount) || 0),
        0
      ),
    0
  );

  const filterPodcastOptions = (() => {
    const map = new Map();
    for (const pod of catalogPodcasts) {
      map.set(Number(pod.id), { id: Number(pod.id), title: pod.title });
    }
    for (const sub of allSubscriptions) {
      const pid = Number(sub.podcastId);
      if (!map.has(pid)) {
        map.set(pid, {
          id: pid,
          title: sub.Podcast?.title || `Подкаст #${pid}`,
        });
      }
    }
    return Array.from(map.values());
  })();

  const filteredSubscriptions = allSubscriptions.filter((sub) => {
    const pid = Number(sub.podcastId);
    const matchesPodcast =
      selectedPodcastFilter === "all" ||
      pid === Number(selectedPodcastFilter);

    const q = adminSearch.trim().toLowerCase();
    if (!q) return matchesPodcast;

    const userEmail = (sub.User?.email || "").toLowerCase();
    const userIdStr = String(sub.User?.id ?? sub.userId ?? "");
    const podcastTitle = (
      sub.Podcast?.title ||
      catalogPodcasts.find((p) => Number(p.id) === pid)?.title ||
      ""
    ).toLowerCase();

    const matchesSearch =
      userEmail.includes(q) ||
      userIdStr.includes(q) ||
      podcastTitle.includes(q);

    return matchesPodcast && matchesSearch;
  });

  const groupedByUser = filteredSubscriptions.reduce((acc, sub) => {
    const uid = sub.User?.id ?? sub.userId ?? "unknown";
    const email = sub.User?.email || `Пользователь #${uid}`;
    if (!acc[uid]) {
      acc[uid] = {
        userId: uid,
        email,
        role: sub.User?.role || "user",
        items: [],
      };
    }
    acc[uid].items.push(sub);
    return acc;
  }, {});

  const usersWithSubscriptions = Object.values(groupedByUser);

  const selectedPodcastSubscribersCount =
    selectedPodcastFilter === "all"
      ? allSubscriptions.length
      : allSubscriptions.filter(
          (s) => Number(s.podcastId) === Number(selectedPodcastFilter)
        ).length;

  const handleExportWordReport = async () => {
    setIsExporting(true);
    try {
      await downloadAdminAnalyticsDocx({
        periodLabel: selectedMonth || "Весь период",
        summary: {
          totalPodcasts: catalogPodcasts.length,
          totalEpisodes: totalEpisodesCount,
          totalSubscriptions: allSubscriptions.length,
          periodSubscriptions: periodSubscriptionsCount,
          totalComments: allComments.length,
          periodComments: periodComments.length,
          totalPlays: totalPlaysCount,
        },
        podcastsRanking: podcastAnalyticsList,
        topEpisodes: topEpisodesByPlays,
        topCommenters,
      });
      if (onNotify) {
        onNotify("Аналитический отчёт в формате Word сформирован", "info");
      }
    } catch (err) {
      console.error("Ошибка формирования отчёта:", err);
      alert("Не удалось сформировать Word-отчёт: " + err.message);
    } finally {
      setIsExporting(false);
    }
  };

  const getMetricBadgeText = (item) => {
    if (popularityMetric === "plays") {
      return `Прослушиваний: ${item.playsCount}`;
    }
    if (popularityMetric === "comments") {
      return `Комментариев: ${item.commentsCount}`;
    }
    return `Подписчиков: ${item.subscribersCount}`;
  };

  const getMetricTitleText = () => {
    if (popularityMetric === "plays") {
      return "Популярность подкастов по прослушиваниям";
    }
    if (popularityMetric === "comments") {
      return "Популярность подкастов по комментариям";
    }
    return "Популярность подкастов по подпискам";
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-profile-card">
        <div className="dashboard-user-info">
          <div className="dashboard-avatar">{userInitial}</div>
          <div>
            <div className="dashboard-user-header">
              <h2 className="dashboard-user-email">{currentUser?.email}</h2>
              <span
                className={`dashboard-role-badge ${
                  isAdmin
                    ? "dashboard-role-badge--admin"
                    : "dashboard-role-badge--listener"
                }`}
              >
                {isAdmin ? "Администратор" : "Слушатель"}
              </span>
            </div>
            <p className="dashboard-user-subtitle">
              {isAdmin
                ? "Управление подписками пользователей и аналитика популярности"
                : "Персональная медиатека и управление подписками"}
            </p>
          </div>
        </div>

        <div className="dashboard-metrics">
          {isAdmin ? (
            <>
              <div className="dashboard-metric">
                <div className="dashboard-metric-value">
                  {usersWithSubscriptions.length}
                </div>
                <div className="dashboard-metric-label">Пользователей</div>
              </div>
              <div className="dashboard-metric-divider" />
              <div className="dashboard-metric">
                <div className="dashboard-metric-value">
                  {allSubscriptions.length}
                </div>
                <div className="dashboard-metric-label">Всего подписок</div>
              </div>
              <div className="dashboard-metric-divider" />
              <div className="dashboard-metric">
                <div className="dashboard-metric-value">
                  {catalogPodcasts.length}
                </div>
                <div className="dashboard-metric-label">Активных подкастов</div>
              </div>
            </>
          ) : (
            <>
              <div className="dashboard-metric">
                <div className="dashboard-metric-value">
                  {subscribedPodcasts.length}
                </div>
                <div className="dashboard-metric-label">Подписок</div>
              </div>
              <div className="dashboard-metric-divider" />
              <div className="dashboard-metric">
                <div className="dashboard-metric-value">{totalEpisodesInSubs}</div>
                <div className="dashboard-metric-label">Выпусков</div>
              </div>
              <div className="dashboard-metric-divider" />
              <div className="dashboard-metric">
                <div className="dashboard-metric-value">
                  {totalMinutesInSubs} мин.
                </div>
                <div className="dashboard-metric-label">Контента</div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="dashboard-section-header">
        <h3 className="dashboard-section-title">
          {isAdmin
            ? "Аналитика и подписки"
            : `Мои подписки (${subscribedPodcasts.length})`}
        </h3>

        <div className="dashboard-header-actions">
          {isAdmin && (
            <>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="dashboard-month-input"
                title="Период отчёта (месяц)"
              />
              <button
                type="button"
                onClick={handleExportWordReport}
                disabled={isExporting}
                className="btn-report-docx"
              >
                {isExporting ? "Формирование..." : "Сформировать отчёт"}
              </button>
            </>
          )}
          <Link to="/catalog" className="dashboard-add-link">
            Перейти в каталог →
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="dashboard-loading">Загрузка данных...</div>
      ) : isAdmin ? (
        <>
          <div className="analytics-filter-tabs">
            <button
              type="button"
              className={`analytics-tab ${
                popularityMetric === "subscriptions" ? "is-active" : ""
              }`}
              onClick={() => setPopularityMetric("subscriptions")}
            >
              По подпискам
            </button>
            <button
              type="button"
              className={`analytics-tab ${
                popularityMetric === "plays" ? "is-active" : ""
              }`}
              onClick={() => setPopularityMetric("plays")}
            >
              По прослушиваниям
            </button>
            <button
              type="button"
              className={`analytics-tab ${
                popularityMetric === "comments" ? "is-active" : ""
              }`}
              onClick={() => setPopularityMetric("comments")}
            >
              По комментариям
            </button>
          </div>

          {podcastAnalyticsList.length > 0 && (
            <div className="dashboard-popularity-section">
              <h4 className="dashboard-subsection-title">
                {getMetricTitleText()}
              </h4>
              <div className="dashboard-popularity-grid">
                {podcastAnalyticsList.map((item, idx) => (
                  <div key={item.podcastId} className="dashboard-popularity-card">
                    <div className="dashboard-popularity-top">
                      <span className="dashboard-popularity-rank">#{idx + 1}</span>
                      <span className="dashboard-card-badge">
                        {getMetricBadgeText(item)}
                      </span>
                    </div>
                    <div className="dashboard-popularity-title">{item.title}</div>
                    <div className="dashboard-popularity-footer">
                      <button
                        type="button"
                        onClick={() => navigate(`/catalog/${item.podcastId}`)}
                        className="dashboard-btn-primary dashboard-btn-open"
                      >
                        Открыть
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="dashboard-popularity-section">
            <h4 className="dashboard-subsection-title">
              Сводка за период ({selectedMonth || "все время"})
            </h4>
            <div className="dashboard-popularity-grid">
              <div className="dashboard-popularity-card">
                <div className="dashboard-popularity-top">
                  <span className="dashboard-popularity-rank">Подписки</span>
                  <span className="dashboard-card-badge">
                    Всего: {allSubscriptions.length}
                  </span>
                </div>
                <div className="dashboard-popularity-title">
                  +{periodSubscriptionsCount} за месяц
                </div>
              </div>

              <div className="dashboard-popularity-card">
                <div className="dashboard-popularity-top">
                  <span className="dashboard-popularity-rank">Прослушивания</span>
                  <span className="dashboard-card-badge">
                    Выпусков: {totalEpisodesCount}
                  </span>
                </div>
                <div className="dashboard-popularity-title">
                  {totalPlaysCount} всего
                </div>
              </div>

              <div className="dashboard-popularity-card">
                <div className="dashboard-popularity-top">
                  <span className="dashboard-popularity-rank">Комментарии</span>
                  <span className="dashboard-card-badge">
                    Всего: {allComments.length}
                  </span>
                </div>
                <div className="dashboard-popularity-title">
                  +{periodComments.length} за месяц
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-popularity-section">
            <h4 className="dashboard-subsection-title">
              Топ выпусков по прослушиваниям и активность комментаторов
            </h4>
            <div className="dashboard-popularity-grid">
              <div className="dashboard-popularity-card">
                <div className="dashboard-popularity-top">
                  <span className="dashboard-popularity-rank">Топ выпусков</span>
                </div>
                {topEpisodesByPlays.length === 0 ? (
                  <p className="dashboard-card-desc">Выпусков пока нет.</p>
                ) : (
                  <ul className="dashboard-admin-sub-list">
                    {topEpisodesByPlays.map((ep, idx) => (
                      <li key={ep.id} className="dashboard-admin-sub-item">
                        <span>
                          #{idx + 1} {ep.title} ({ep.podcastName})
                        </span>
                        <strong>{ep.playsCount}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="dashboard-popularity-card">
                <div className="dashboard-popularity-top">
                  <span className="dashboard-popularity-rank">
                    Комментаторы ({selectedMonth})
                  </span>
                </div>
                {topCommenters.length === 0 ? (
                  <p className="dashboard-card-desc">
                    За выбранный месяц комментариев нет.
                  </p>
                ) : (
                  <ul className="dashboard-admin-sub-list">
                    {topCommenters.map((u, idx) => (
                      <li key={u.userId} className="dashboard-admin-sub-item">
                        <span>
                          #{idx + 1} {u.email}
                        </span>
                        <strong>{u.periodCount}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <div className="dashboard-admin-filters">
            <input
              type="text"
              placeholder="🔍 Поиск по email пользователя или названию подкаста..."
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              className="dashboard-filter-input"
            />

            <select
              value={selectedPodcastFilter}
              onChange={(e) => setSelectedPodcastFilter(e.target.value)}
              className="dashboard-filter-select"
            >
              <option value="all">Все подкасты</option>
              {filterPodcastOptions.map((pod) => (
                <option key={pod.id} value={pod.id}>
                  {pod.title}
                </option>
              ))}
            </select>

            <span className="dashboard-filter-summary">
              Подписчиков у выбранного варианта:{" "}
              <strong>{selectedPodcastSubscribersCount}</strong>
            </span>
          </div>

          {usersWithSubscriptions.length === 0 ? (
            <div className="dashboard-empty">
              <div className="dashboard-empty-icon">🔍</div>
              <h4 className="dashboard-empty-title">Совпадений не найдено</h4>
              <p className="dashboard-empty-text">
                Измените поисковый запрос или фильтр по подкасту, либо перейдите в
                каталог.
              </p>
              <Link to="/catalog" className="dashboard-primary-btn">
                Перейти в каталог
              </Link>
            </div>
          ) : (
            <div className="dashboard-admin-users">
              {usersWithSubscriptions.map((group) => (
                <div key={group.userId} className="dashboard-admin-user-card">
                  <div className="dashboard-admin-user-header">
                    <strong>👤 {group.email}</strong>
                    <span>Подписок: {group.items.length}</span>
                  </div>

                  <ul className="dashboard-admin-sub-list">
                    {group.items.map((sub) => (
                      <li key={sub.id} className="dashboard-admin-sub-item">
                        <span>
                          🎧 {sub.Podcast?.title || `Подкаст #${sub.podcastId}`}
                        </span>
                        <div className="dashboard-card-actions">
                          <button
                            type="button"
                            onClick={() => navigate(`/catalog/${sub.podcastId}`)}
                            className="dashboard-btn-primary dashboard-btn-open"
                          >
                            Открыть
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdminDeleteSubscription(sub.id)}
                            className="dashboard-btn-secondary dashboard-btn-delete"
                          >
                            Удалить подписку
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {subscribedPodcasts.length === 0 ? (
            <div className="dashboard-empty">
              <div className="dashboard-empty-icon">🎧</div>
              <h4 className="dashboard-empty-title">
                У вас пока нет активных подписок
              </h4>
              <p className="dashboard-empty-text">
                Откройте каталог и нажмите «+ Подписаться» на понравившийся подкаст,
                чтобы он появился здесь.
              </p>
              <Link to="/catalog" className="dashboard-primary-btn">
                Перейти в каталог
              </Link>
            </div>
          ) : (
            <>
              <div className="dashboard-grid">
                {subscribedPodcasts.map((podcast) => {
                  const epCount = (podcast.episodes || podcast.Episodes || []).length;
                  return (
                    <div key={podcast.id} className="dashboard-card">
                      <div className="dashboard-card-top">
                        <img
                          src={resolvePodcastCover(podcast)}
                          alt={podcast.title}
                          className="dashboard-card-cover"
                          onError={(e) => {
                            e.currentTarget.src = "/covers/tech0-podcast.jpg";
                          }}
                        />
                        <div>
                          <h4 className="dashboard-card-title">{podcast.title}</h4>
                          {podcast.author && (
                            <div className="dashboard-card-author">
                              {podcast.author}
                            </div>
                          )}
                          <span className="dashboard-card-badge">
                            Выпусков: {epCount}
                          </span>
                        </div>
                      </div>

                      <p className="dashboard-card-desc">
                        {podcast.description || "Описание отсутствует."}
                      </p>

                      <div className="dashboard-card-actions">
                        <button
                          onClick={() => navigate(`/catalog/${podcast.id}`)}
                          className="dashboard-btn-primary"
                        >
                          Смотреть выпуски →
                        </button>
                        <button
                          onClick={() => handleUnsubscribe(podcast.id)}
                          className="dashboard-btn-secondary"
                        >
                          Отписаться
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {latestSubscribedEpisode && (
                <div className="dashboard-recent-section">
                  <h3 className="dashboard-section-title">
                    Свежие выпуски по подпискам
                  </h3>
                  <div className="dashboard-recent-list">
                    <div className="dashboard-recent-item">
                      <div>
                        <span className="dashboard-card-badge">
                          {latestSubscribedEpisode.podcastTitle}
                        </span>
                        <h4 className="dashboard-card-title">
                          {latestSubscribedEpisode.title}
                        </h4>
                        <small>
                          ⏱️ {latestSubscribedEpisode.durationMinutes} мин.
                        </small>
                      </div>
                      <div className="dashboard-card-actions">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/catalog/${latestSubscribedEpisode.podcastId}`
                            )
                          }
                          className="dashboard-btn-primary"
                        >
                          К подкасту →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <section className="watchlist-section">
            <div className="watchlist-section-header">
              <div>
                <h3 className="watchlist-section-title">Послушать позже</h3>
                <p className="watchlist-section-subtitle">
                  Отложенные выпуски для быстрого доступа
                </p>
              </div>
              <span className="watchlist-count-badge">{watchlistItems.length}</span>
            </div>

            {watchlistItems.length === 0 ? (
              <div className="watchlist-empty-card">
                Пока нет отложенных выпусков. Нажмите «+ Послушать позже» на
                любом выпуске в каталоге.
              </div>
            ) : (
              <div className="watchlist-list">
                {watchlistItems.map((ep) => {
                  const epId = ep.episodeId ?? ep.id;
                  return (
                    <div key={epId} className="watchlist-item-card">
                      <div className="watchlist-item-main">
                        {ep.podcastName && (
                          <span className="dashboard-card-badge">
                            {ep.podcastName}
                          </span>
                        )}
                        <h4 className="watchlist-item-title">{ep.title}</h4>
                        {ep.description && (
                          <p className="watchlist-item-description">
                            {ep.description}
                          </p>
                        )}
                        <div className="watchlist-item-meta">
                          <span>⏱️ {ep.durationMinutes} мин.</span>
                          <span>🎧 {ep.playsCount || 0} прослушиваний</span>
                        </div>
                      </div>

                      <div className="watchlist-item-actions">
                        {ep.podcastId && (
                          <button
                            type="button"
                            onClick={() => navigate(`/catalog/${ep.podcastId}`)}
                            className="dashboard-btn-primary"
                          >
                            К подкасту →
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveFromWatchlist(epId)}
                          className="watchlist-remove-btn"
                        >
                          Убрать
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}