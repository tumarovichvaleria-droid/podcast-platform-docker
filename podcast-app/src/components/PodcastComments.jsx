import React, { useState, useEffect, useCallback } from "react";
import {
  fetchPodcastComments,
  createPodcastComment,
  updatePodcastComment,
  deletePodcastComment,
  toggleCommentLike,
} from "../api";

const formatCommentDate = (dateValue) => {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const extractCommentsArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.comments)) return payload.comments;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const normalizeComment = (comment) => {
  const likesCount =
    typeof comment?.likesCount === "number"
      ? comment.likesCount
      : Array.isArray(comment?.likes)
      ? comment.likes.length
      : Number(comment?.likesCount) || 0;

  return {
    ...comment,
    likesCount,
    likedByMe: Boolean(comment?.likedByMe),
  };
};

export function PodcastComments({
  podcastId,
  currentUser,
  onOpenAuth,
  onNotify,
}) {
  const [comments, setComments] = useState([]);
  const [sortBy, setSortBy] = useState("newest"); // "newest" | "popular"
  const [newText, setNewText] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");

  const commentItems = Array.isArray(comments) ? comments : [];

  const isAdmin = Boolean(
    currentUser &&
      (currentUser.role === "admin" ||
        currentUser.role === "ADMIN" ||
        currentUser.isAdmin === true ||
        currentUser.email?.toLowerCase().includes("admin"))
  );

  const loadComments = useCallback(async () => {
    if (!podcastId) {
      setComments([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetchPodcastComments(podcastId, sortBy);
      setComments(extractCommentsArray(res?.data).map(normalizeComment));
    } catch (err) {
      console.error("Ошибка загрузки комментариев:", err);
      setComments([]);
    } finally {
      setIsLoading(false);
    }
  }, [podcastId, sortBy]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const sortedComments = [...commentItems].sort((a, b) => {
    if (sortBy === "popular") {
      const diffLikes = (Number(b.likesCount) || 0) - (Number(a.likesCount) || 0);
      if (diffLikes !== 0) return diffLikes;
    }
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    if (timeB !== timeA) return timeB - timeA;
    return Number(b.id) - Number(a.id);
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      if (onOpenAuth) onOpenAuth();
      return;
    }

    const trimmed = newText.trim();
    if (!trimmed) return;

    setIsSubmitting(true);
    try {
      const res = await createPodcastComment({
        podcastId: Number(podcastId),
        text: trimmed,
      });
      const created = res?.data?.comment || res?.data;
      if (created && typeof created === "object") {
        setComments((prev) => [
          normalizeComment(created),
          ...(Array.isArray(prev) ? prev : []),
        ]);
      } else {
        await loadComments();
      }
      setNewText("");
    } catch (err) {
      alert(
        "Не удалось добавить комментарий: " +
          (err.response?.data?.error || err.message)
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEditing = (comment) => {
    setEditingId(comment.id);
    setEditingText(comment.text || "");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingText("");
  };

  const handleSaveEdit = async (commentId) => {
    const trimmed = editingText.trim();
    if (!trimmed) return;

    setIsSubmitting(true);
    try {
      const res = await updatePodcastComment(commentId, { text: trimmed });
      const updated = res?.data?.comment || res?.data;
      setComments((prev) =>
        (Array.isArray(prev) ? prev : []).map((item) =>
          item.id === commentId
            ? updated && typeof updated === "object"
              ? normalizeComment({ ...item, ...updated })
              : { ...item, text: trimmed }
            : item
        )
      );
      setEditingId(null);
      setEditingText("");
    } catch (err) {
      alert(
        "Не удалось обновить комментарий: " +
          (err.response?.data?.error || err.message)
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    if (!isAdmin) return;
    if (!window.confirm("Удалить этот комментарий?")) return;

    try {
      await deletePodcastComment(commentId);
      setComments((prev) =>
        (Array.isArray(prev) ? prev : []).filter((item) => item.id !== commentId)
      );
    } catch (err) {
      alert(
        "Не удалось удалить комментарий: " +
          (err.response?.data?.error || err.message)
      );
    }
  };

  const handleToggleLike = async (commentId) => {
    if (!currentUser) {
      if (onNotify) {
        onNotify(
          "Авторизуйтесь, чтобы ставить лайки комментариям.",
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
      return;
    }

    try {
      const res = await toggleCommentLike(commentId);
      const { liked, likesCount } = res?.data || {};
      setComments((prev) =>
        (Array.isArray(prev) ? prev : []).map((item) => {
          if (Number(item.id) !== Number(commentId)) return item;
          const nextLiked = Boolean(liked);
          const nextCount =
            typeof likesCount === "number"
              ? likesCount
              : Math.max(0, (Number(item.likesCount) || 0) + (nextLiked ? 1 : -1));
          return {
            ...item,
            likedByMe: nextLiked,
            likesCount: nextCount,
          };
        })
      );
    } catch (err) {
      alert(
        "Не удалось обновить лайк: " +
          (err.response?.data?.error || err.message)
      );
    }
  };

  const canEditComment = (comment) => {
    if (!currentUser) return false;
    if (isAdmin) return true;
    return Number(comment.userId) === Number(currentUser.id);
  };

  return (
    <section className="podcast-comments-section">
      <div className="podcast-comments-header">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <h3 className="podcast-comments-title">Комментарии</h3>
          <span className="podcast-comments-count">{commentItems.length}</span>
        </div>

        <div className="comments-sort-group">
          <button
            type="button"
            className={`comments-sort-btn ${
              sortBy === "newest" ? "is-active" : ""
            }`}
            onClick={() => setSortBy("newest")}
          >
            Сначала новые
          </button>
          <button
            type="button"
            className={`comments-sort-btn ${
              sortBy === "popular" ? "is-active" : ""
            }`}
            onClick={() => setSortBy("popular")}
          >
            По популярности
          </button>
        </div>
      </div>

      {currentUser ? (
        <form onSubmit={handleCreate} className="podcast-comment-form">
          <textarea
            rows={3}
            placeholder="Напишите комментарий к подкасту..."
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            className="podcast-comment-textarea"
            disabled={isSubmitting}
          />
          <div className="podcast-comment-form-actions">
            <button
              type="submit"
              className="podcast-comment-btn-primary"
              disabled={isSubmitting || !newText.trim()}
            >
              {isSubmitting ? "Отправка..." : "Оставить комментарий"}
            </button>
          </div>
        </form>
      ) : (
        <div className="podcast-comment-guest-box">
          <span>
            Войдите в аккаунт, чтобы оставлять, редактировать и оценивать комментарии.
          </span>
          {onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="podcast-comment-btn-primary"
            >
              Войти
            </button>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="podcast-comments-empty">Загрузка комментариев...</div>
      ) : sortedComments.length === 0 ? (
        <div className="podcast-comments-empty">
          Пока комментариев нет. Будьте первым!
        </div>
      ) : (
        <div className="podcast-comments-list">
          {sortedComments.map((comment) => {
            const authorEmail =
              comment.User?.email || `Пользователь #${comment.userId}`;
            const isAuthorAdmin =
              comment.User?.role === "admin" ||
              authorEmail.toLowerCase().includes("admin");
            const isEditing = editingId === comment.id;
            const formattedDate = formatCommentDate(comment.createdAt);
            const isEdited =
              Boolean(comment.updatedAt && comment.createdAt) &&
              new Date(comment.updatedAt).getTime() !==
                new Date(comment.createdAt).getTime();

            return (
              <div key={comment.id} className="podcast-comment-card">
                <div className="podcast-comment-top">
                  <div className="podcast-comment-author-group">
                    <span className="podcast-comment-avatar">
                      {authorEmail[0]?.toUpperCase() || "U"}
                    </span>
                    <div>
                      <div className="podcast-comment-meta-line">
                        <span className="podcast-comment-author">
                          {authorEmail}
                        </span>
                        {isAuthorAdmin && (
                          <span className="podcast-comment-role-tag">
                            Администратор
                          </span>
                        )}
                        {formattedDate && (
                          <span className="podcast-comment-date">
                            {formattedDate}
                            {isEdited && (
                              <span className="podcast-comment-edited">
                                {" "}
                                (изм.)
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="podcast-comment-actions">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(comment.id)}
                      className={`comment-like-btn ${
                        comment.likedByMe ? "is-liked" : ""
                      }`}
                      title="Нравится"
                    >
                      {comment.likedByMe ? "♥" : "♡"} {comment.likesCount || 0}
                    </button>

                    {canEditComment(comment) && !isEditing && (
                      <button
                        type="button"
                        onClick={() => startEditing(comment)}
                        className="podcast-comment-btn-secondary"
                      >
                        Редактировать
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDelete(comment.id)}
                        className="podcast-comment-btn-delete"
                      >
                        Удалить
                      </button>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="podcast-comment-edit-box">
                    <textarea
                      rows={3}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="podcast-comment-textarea"
                      disabled={isSubmitting}
                    />
                    <div className="podcast-comment-form-actions">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(comment.id)}
                        className="podcast-comment-btn-primary"
                        disabled={isSubmitting || !editingText.trim()}
                      >
                        Сохранить
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="podcast-comment-btn-secondary"
                        disabled={isSubmitting}
                      >
                        Отмена
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="podcast-comment-text">{comment.text}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}