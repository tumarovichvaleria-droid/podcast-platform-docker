import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});


api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});


const EPISODES_CACHE_KEY = 'episodes_cache';
const CACHE_TTL = 5 * 60 * 1000; 


export const invalidateCache = () => {
  localStorage.removeItem(EPISODES_CACHE_KEY);
  console.log(' Кэш сброшен (инвалидирован)');
};


export const fetchEpisodes = async (signal) => {
  const cachedData = localStorage.getItem(EPISODES_CACHE_KEY);
  const now = Date.now();

  if (cachedData) {
    try {
      const { timestamp, data } = JSON.parse(cachedData);

      
      if (now - timestamp < CACHE_TTL) {
        console.log(' Данные взяты из localStorage (кэш)');
       
        return { data };
      } else {
        console.log(' Кэш устарел (инвалидирован), выполняем новый запрос...');
      }
    } catch (e) {
      console.error('Ошибка парсинга кэша из localStorage', e);
      localStorage.removeItem(EPISODES_CACHE_KEY);
    }
  }

  
  const response = await api.get('/episodes', { signal });

  
  localStorage.setItem(
    EPISODES_CACHE_KEY,
    JSON.stringify({
      timestamp: now,
      data: response.data,
    })
  );

  return response;
};


export const fetchEpisodeById = (id) => api.get(`/episodes/${id}`);


export const addEpisode = async (episodeData) => {
  const response = await api.post('/episodes', episodeData);
  invalidateCache(); 
  return response;
};


export const updateEpisode = async (id, episodeData) => {
  const response = await api.put(`/episodes/${id}`, episodeData);
  invalidateCache(); 
  return response;
};


export const deleteEpisode = async (id) => {
  const response = await api.delete(`/episodes/${id}`);
  invalidateCache(); 
  return response;
};


export const listenEpisode = (id) => api.post(`/episodes/${id}/listen`);

export const fetchPodcasts = (signal) => api.get('/podcasts', { signal });
export const fetchPodcastById = (id, signal) => {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return Promise.reject(new Error(`Invalid podcastId: ${id}`));
  }
  return api.get(`/podcasts/${numId}`, { signal });
};
export const addPodcast = (podcastData) => api.post('/podcasts', podcastData);
export const updatePodcast = (id, podcastData) => api.put(`/podcasts/${id}`, podcastData);
export const deletePodcast = (id) => api.delete(`/podcasts/${id}`);


// Подписки
export const fetchAllSubscriptions = () => api.get("/subscriptions/all");
export const fetchSubscriptions = () => api.get('/subscriptions');
export const addSubscription = (podcastId) => api.post('/subscriptions', { podcastId });
export const deleteSubscription = (id) => api.delete(`/subscriptions/${id}`);

export const fetchAllComments = () => api.get("/comments");
export const fetchPodcastComments = (podcastId, sort = "newest") =>
  api.get(`/comments/podcast/${podcastId}`, { params: { sort } });

export const createPodcastComment = (data) =>
  api.post("/comments", data);

export const updatePodcastComment = (id, data) =>
  api.put(`/comments/${id}`, data);

export const deletePodcastComment = (id) =>
  api.delete(`/comments/${id}`);



export const toggleCommentLike = (commentId) =>
  api.post(`/comments/${commentId}/like`);

export const fetchWatchlist = () => api.get("/watchlist");
export const toggleWatchlistEpisode = (episodeId) =>
  api.post(`/watchlist/toggle/${episodeId}`);

export default api;