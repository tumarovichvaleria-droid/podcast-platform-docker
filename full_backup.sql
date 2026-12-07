--
-- PostgreSQL database dump
--

-- Dumped from database version 17.2
-- Dumped by pg_dump version 17.2

-- Started on 2026-11-03 21:58:24

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
-- SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 227 (class 1259 OID 41366)
-- Name: Episodes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Episodes" (
    id integer NOT NULL,
    title character varying(255),
    "podcastName" character varying(255),
    "durationMinutes" integer,
    "audioUrl" character varying(255),
    "playsCount" integer,
    description text,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL,
    "isExplicit" boolean DEFAULT false NOT NULL,
    "podcastId" integer
);


ALTER TABLE public."Episodes" OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 41365)
-- Name: Episodes_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Episodes_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Episodes_id_seq" OWNER TO postgres;

--
-- TOC entry 4958 (class 0 OID 0)
-- Dependencies: 226
-- Name: Episodes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Episodes_id_seq" OWNED BY public."Episodes".id;


--
-- TOC entry 235 (class 1259 OID 41502)
-- Name: Messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Messages" (
    id integer NOT NULL,
    "senderId" integer NOT NULL,
    "senderName" character varying(255) NOT NULL,
    "targetUserId" integer NOT NULL,
    text text NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


ALTER TABLE public."Messages" OWNER TO postgres;

--
-- TOC entry 234 (class 1259 OID 41501)
-- Name: Messages_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Messages_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Messages_id_seq" OWNER TO postgres;

--
-- TOC entry 4959 (class 0 OID 0)
-- Dependencies: 234
-- Name: Messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Messages_id_seq" OWNED BY public."Messages".id;


--
-- TOC entry 233 (class 1259 OID 41436)
-- Name: Podcasts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Podcasts" (
    id integer NOT NULL,
    title character varying(255),
    description text,
    author character varying(255),
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL,
    "coverUrl" character varying(255)
);


ALTER TABLE public."Podcasts" OWNER TO postgres;

--
-- TOC entry 232 (class 1259 OID 41435)
-- Name: Podcasts_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Podcasts_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Podcasts_id_seq" OWNER TO postgres;

--
-- TOC entry 4960 (class 0 OID 0)
-- Dependencies: 232
-- Name: Podcasts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Podcasts_id_seq" OWNED BY public."Podcasts".id;


--
-- TOC entry 225 (class 1259 OID 41360)
-- Name: SequelizeMeta; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."SequelizeMeta" (
    name character varying(255) NOT NULL
);


ALTER TABLE public."SequelizeMeta" OWNER TO postgres;

--
-- TOC entry 229 (class 1259 OID 41376)
-- Name: Subscriptions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Subscriptions" (
    id integer NOT NULL,
    "subscribedAt" timestamp with time zone,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL,
    "userId" integer,
    "podcastId" integer
);


ALTER TABLE public."Subscriptions" OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 41375)
-- Name: Subscriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Subscriptions_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Subscriptions_id_seq" OWNER TO postgres;

--
-- TOC entry 4961 (class 0 OID 0)
-- Dependencies: 228
-- Name: Subscriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Subscriptions_id_seq" OWNED BY public."Subscriptions".id;


--
-- TOC entry 231 (class 1259 OID 41383)
-- Name: Users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Users" (
    id integer NOT NULL,
    email character varying(255),
    "passwordHash" character varying(255),
    role character varying(255),
    "failedLoginAttempts" integer,
    "lockUntil" timestamp with time zone,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


ALTER TABLE public."Users" OWNER TO postgres;

--
-- TOC entry 230 (class 1259 OID 41382)
-- Name: Users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Users_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Users_id_seq" OWNER TO postgres;

--
-- TOC entry 4962 (class 0 OID 0)
-- Dependencies: 230
-- Name: Users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Users_id_seq" OWNED BY public."Users".id;


--
-- TOC entry 4774 (class 2604 OID 41369)
-- Name: Episodes id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Episodes" ALTER COLUMN id SET DEFAULT nextval('public."Episodes_id_seq"'::regclass);


--
-- TOC entry 4779 (class 2604 OID 41505)
-- Name: Messages id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Messages" ALTER COLUMN id SET DEFAULT nextval('public."Messages_id_seq"'::regclass);


--
-- TOC entry 4778 (class 2604 OID 41439)
-- Name: Podcasts id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Podcasts" ALTER COLUMN id SET DEFAULT nextval('public."Podcasts_id_seq"'::regclass);


--
-- TOC entry 4776 (class 2604 OID 41379)
-- Name: Subscriptions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Subscriptions" ALTER COLUMN id SET DEFAULT nextval('public."Subscriptions_id_seq"'::regclass);


--
-- TOC entry 4777 (class 2604 OID 41386)
-- Name: Users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Users" ALTER COLUMN id SET DEFAULT nextval('public."Users_id_seq"'::regclass);


--
-- TOC entry 4944 (class 0 OID 41366)
-- Dependencies: 227
-- Data for Name: Episodes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Episodes" (id, title, "podcastName", "durationMinutes", "audioUrl", "playsCount", description, "createdAt", "updatedAt", "isExplicit", "podcastId") FROM stdin;
6	Релиз OpenIDE 2026.2	IT Шум	60	https://example.com/audio.mp3	10	Первые новости о новой IDE.	2026-10-05 12:06:50.943548+02	2026-10-05 12:06:50.943548+02	f	1
10	Как прокачать английский за 2 месяца?	English Club	45	https://example.com/audio/eeng_1.com	0	Рабочие советы по улучшению английского.	2026-10-05 12:06:50.943548+02	2026-10-05 12:06:50.943548+02	f	5
24	Разработка на Go	Tech Podcast v2	55	https://example.com1/audio1.mp3	0	Введение в разработку	2026-11-03 11:03:13.612+01	2026-11-03 11:03:13.612+01	f	2
7	SAP BW	IT Global News	50	https://example.com/audio/ep-3.mp3	0	Основы SAP BW.	2026-10-05 12:06:50.943548+02	2026-10-06 11:45:26.695+02	f	3
25	Разработка на Go	Tech Podcast v2	55	https://example.com1/audio1.mp3	0	Введение в разработку	2026-11-03 11:05:39.846+01	2026-11-03 11:05:39.846+01	f	2
26	Свежие новости IT	Техно-утро	20	https://exampletest.com1/audio1.mp3	0	Свежие новости IT, которые надо знать всем	2026-11-03 11:25:12.291+01	2026-11-03 11:25:12.291+01	f	13
29	Разговор о веб-разработке	DevTalk	45	https://example.com/audiotest/updated.mp3	0	Создание веб-сайтов	2026-11-03 11:36:43.492+01	2026-11-03 11:37:59.311+01	f	14
9	SAP CAP	IT News	35	https://example.com/audio/ep1.mp3	3	Разработка облачных приложений.	2026-10-05 12:06:50.943548+02	2026-10-13 19:49:02.112+02	t	4
4	Пока не поздно	IT Шум	45	https://example.com/audio/test2.mp3	3	Новости в IT в этом месяце	2026-10-05 12:06:50.943548+02	2026-10-13 19:49:15.721+02	t	1
5	SAP News	IT Global News	45	https://example.com/audio/ep-1.mp3	5	Добавлено через REST API.	2026-10-05 12:06:50.943548+02	2026-10-14 14:40:26.955+02	f	3
2	Введение в UX/Ui	Tech Podcast v2	50	https://example.com/audio/test-updated.mp3	91	Введение в Ux/Ui	2026-10-05 12:06:50.943548+02	2026-10-30 18:07:56.92+01	f	2
11	Промпт-инжиниринг в разработке.	Tech Podcast v2	40	https://example.com/audio/test1.mp3	0	Как эффективно использовать нейросети для написания кода.	2026-10-05 21:28:21.132+02	2026-10-14 15:01:28.825+02	f	2
8	Выпуск 2: Основы Express	IT Шум	35	https://example.com/audio/ep1.mp3	10	Введение в Express.js.	2026-10-05 12:06:50.943548+02	2026-10-18 14:36:19.814+02	t	1
15	English	English Club	30	https://example.com/images1/devtalk-cover.jpg	0	Описание отсутствует.	2026-10-14 15:40:56.389+02	2026-10-18 14:50:11.859+02	f	5
32	Фронтенд на React	DevTalk	55	https://example.com/audioreact/updated.mp3	0	Описание отсутствует.	2026-11-03 11:50:44.589+01	2026-11-03 11:50:44.589+01	t	14
33	Тестовый подкаст сокета	Техно-утро	15	https://example.com/audio.mp3	0	Проверяем работу вебсокетов в реальном времени	2026-11-03 14:16:57.568+01	2026-11-03 14:16:57.568+01	f	13
1	Выпуск 1: Введение в Web-разработку	IT Шум	100	https://example.com1/audio/ep1.mp3	152	Обсуждаем JavaScript и серверную разработку	2026-10-05 12:06:50.943548+02	2026-10-30 18:31:45.925+01	t	1
21	Тестовый подкаст сокета	Техно-утро	15	https://example.com/audio.mp3	0	Проверяем работу вебсокетов в реальном времени	2026-11-01 14:12:04.419+01	2026-11-01 14:12:04.419+01	f	13
23	Новости IT на этой неделе	IT News	55	https://example.com1/audio1.mp3	0	Свежие новости	2026-11-01 15:50:41.882+01	2026-11-01 15:50:41.882+01	f	4
16	Английский для начинающих	English Club	1000	http:/www.englishforbeginners.com	0	Базовые правила английского.	2026-10-17 21:09:07.621+02	2026-11-01 15:55:29.963+01	f	5
\.


--
-- TOC entry 4952 (class 0 OID 41502)
-- Dependencies: 235
-- Data for Name: Messages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Messages" (id, "senderId", "senderName", "targetUserId", text, "createdAt", "updatedAt") FROM stdin;
1	1	listener@podcast.com	1	Здравтвуйте	2026-11-01 15:29:17.079+01	2026-11-01 15:29:17.079+01
2	4	admin2@podcast.com	1	Добрый день! Чем могу помочь?	2026-11-01 15:32:12.459+01	2026-11-01 15:32:12.459+01
3	1	listener@podcast.com	1	у меня проблема с подпиской на подкаст EnglishClub	2026-11-01 15:40:43.287+01	2026-11-01 15:40:43.287+01
4	4	admin2@podcast.com	1	Я сейчас свяжусь с тех поддержкой и отвечу вам в течение 5 минут	2026-11-01 15:41:42.505+01	2026-11-01 15:41:42.505+01
5	3	listener2@podcast.com	3	Здравствуйте! Хотела бы узнать, когда выйдут новые выпуски подкаста  IT News?	2026-11-01 15:42:54.992+01	2026-11-01 15:42:54.992+01
6	1	listener@podcast.com	1	Проблема с вашей подпиской решена, выпуски снова доступны	2026-11-03 11:09:41.876+01	2026-11-03 11:09:41.876+01
7	4	admin2@podcast.com	1	Спасибо. Хорошего дня	2026-11-03 11:10:08.721+01	2026-11-03 11:10:08.721+01
\.


--
-- TOC entry 4950 (class 0 OID 41436)
-- Dependencies: 233
-- Data for Name: Podcasts; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Podcasts" (id, title, description, author, "createdAt", "updatedAt", "coverUrl") FROM stdin;
1	IT Шум	\N	\N	2026-10-05 12:06:50.943548+02	2026-10-05 12:06:50.943548+02	\N
2	Tech Podcast v2	\N	\N	2026-10-05 12:06:50.943548+02	2026-10-05 12:06:50.943548+02	\N
3	IT Global News	\N	\N	2026-10-05 12:06:50.943548+02	2026-10-05 12:06:50.943548+02	\N
4	IT News	\N	\N	2026-10-05 12:06:50.943548+02	2026-10-05 12:06:50.943548+02	\N
5	English Club	\N	\N	2026-10-05 12:06:50.943548+02	2026-10-05 12:06:50.943548+02	\N
13	Техно-утро	Автоматически создан при добавлении эпизода	Неизвестен	2026-11-01 14:12:04.271+01	2026-11-01 14:12:04.271+01	\N
14	DevTalk	Автоматически создан при добавлении эпизода	Неизвестен	2026-11-03 11:36:43.393+01	2026-11-03 11:36:43.393+01	\N
\.


--
-- TOC entry 4942 (class 0 OID 41360)
-- Dependencies: 225
-- Data for Name: SequelizeMeta; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."SequelizeMeta" (name) FROM stdin;
20260910144454-create-episode.js
20260910144654-add-isExplicit-to-episodes.js
20260911073220-create-subscription.js
20260916144936-create-user.js
20261005093546-create-podcast.js
20261005094007-add-podcastId-to-episodes.js
20261005095327-populate-podcast-ids.js
20261005102143-add-coverUrl-to-podcasts.js
20261101140409-create-messages-table.js
\.


--
-- TOC entry 4946 (class 0 OID 41376)
-- Dependencies: 229
-- Data for Name: Subscriptions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Subscriptions" (id, "subscribedAt", "createdAt", "updatedAt", "userId", "podcastId") FROM stdin;
7	2026-10-18 14:56:41.881+02	2026-10-18 14:56:41.881+02	2026-10-18 14:56:41.881+02	1	4
5	2026-10-18 14:40:53.898+02	2026-10-18 14:40:53.899+02	2026-10-29 14:53:56.582+01	1	3
9	2026-11-03 11:10:37.274+01	2026-11-03 11:10:37.274+01	2026-11-03 11:10:37.274+01	1	13
\.


--
-- TOC entry 4948 (class 0 OID 41383)
-- Dependencies: 231
-- Data for Name: Users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Users" (id, email, "passwordHash", role, "failedLoginAttempts", "lockUntil", "createdAt", "updatedAt") FROM stdin;
17	new_admin@podcast.com	$2b$10$3zR0V9p7q9X3v5s4T0mZfuK1w0P2Q7z7V9s0T5m3s1v0p2Q7z7V9s	admin	4	\N	2026-10-30 11:46:46.243903+01	2026-11-01 15:31:26.346+01
3	listener2@podcast.com	$2b$10$M8EgcbSrp5sqCh3AwWLidettvTYQFB33zvNsXKNPIabg/3xV9GPBK	user	0	\N	2026-09-21 22:05:33.549+02	2026-09-21 22:05:33.549+02
4	admin2@podcast.com	$2b$10$cnjRhQqVC11eBdsbJPc7/ur64gbBP6bwmUb099NwDQAkf2V11nTTi	admin	0	\N	2026-09-21 22:05:44.885+02	2026-09-21 22:05:44.885+02
1	listener@podcast.com	$2b$10$nktwpX3zIakoV0LwqIUwPO7wENrdeZ6dt.KyJ8yRPCECzfFBwOw2C	user	0	\N	2026-09-17 17:04:16.87+02	2026-09-30 09:29:43.935+02
5	listener3@podcast.com	$2b$10$eFSpA.vN7vE1mlsPtPZ3fuMnnYhPQlK87Okxscv94gt7F3/K6Wdiu	user	0	\N	2026-09-30 14:37:42.989+02	2026-09-30 14:37:42.989+02
6	listener4@podcast.com	$2b$10$tOTfxvyeINtUsxymo2/ZQuwwt5UH4DeB1GUV8WMBAAyBpJ26zWU52	user	0	\N	2026-09-30 14:56:29.737+02	2026-09-30 14:57:04.319+02
7	listener5@podcast.com	$2b$10$dSZu1PStpCD6gxoZlN.xo.vs/EDhtD33UTcG0ubA5BCXhkVRtuFN6	user	0	\N	2026-09-30 15:03:21.11+02	2026-09-30 15:03:21.11+02
11	listenernew@podcast.com	$2b$10$VWWkDKV0mcyRd42zZCdhbuj0xZDH7fB0jf2SSWM40sL.3YkINqunC	user	0	\N	2026-10-08 09:48:37.689+02	2026-10-08 09:48:37.689+02
12	admin_new@podcast.com	$2b$10$Ud4XKYIFaHuEsEi6KPEnuO.7Y3LNBd9cEjPmcUbJhy8Fw7dbcCIQi	user	0	\N	2026-10-25 15:03:49.045+01	2026-10-25 15:03:49.045+01
13	admin_new@podcat.com	$2b$10$0fa88DhTiMxhV653ZYxk5OAGXDFH6kXaAU03lNgl54tXXkrm4UCpq	user	0	\N	2026-10-25 15:05:03.935+01	2026-10-25 15:05:03.935+01
14	listener_podcast@podcast.com	$2b$10$12.aEejwFm9MIpSzhBEyJe3ySqg77e0crtbH7kaldkCIgg2q/dbVO	user	0	\N	2026-10-25 15:07:55.573+01	2026-10-25 15:07:55.573+01
15	listener1_podcast@podcast.com	$2b$10$3MxPYMzj0RgAUxJh2Huae.ipEFxUyaB.E.iver306x14RsJD9OsUK	user	0	\N	2026-10-25 15:16:46.767+01	2026-10-25 15:16:46.767+01
16	admin_test@podcast.com	$2b$10$eeOOSbsjKvBxj6EvhJhIl.kpc6FUjbnrhztrz0omkwfEKT7Xx5C1W	user	0	\N	2026-10-26 15:03:45.244+01	2026-10-26 15:03:45.244+01
\.


--
-- TOC entry 4963 (class 0 OID 0)
-- Dependencies: 226
-- Name: Episodes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Episodes_id_seq"', 33, true);


--
-- TOC entry 4964 (class 0 OID 0)
-- Dependencies: 234
-- Name: Messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Messages_id_seq"', 7, true);


--
-- TOC entry 4965 (class 0 OID 0)
-- Dependencies: 232
-- Name: Podcasts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Podcasts_id_seq"', 14, true);


--
-- TOC entry 4966 (class 0 OID 0)
-- Dependencies: 228
-- Name: Subscriptions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Subscriptions_id_seq"', 9, true);


--
-- TOC entry 4967 (class 0 OID 0)
-- Dependencies: 230
-- Name: Users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Users_id_seq"', 17, true);


--
-- TOC entry 4783 (class 2606 OID 41373)
-- Name: Episodes Episodes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Episodes"
    ADD CONSTRAINT "Episodes_pkey" PRIMARY KEY (id);


--
-- TOC entry 4793 (class 2606 OID 41509)
-- Name: Messages Messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Messages"
    ADD CONSTRAINT "Messages_pkey" PRIMARY KEY (id);


--
-- TOC entry 4789 (class 2606 OID 41443)
-- Name: Podcasts Podcasts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Podcasts"
    ADD CONSTRAINT "Podcasts_pkey" PRIMARY KEY (id);


--
-- TOC entry 4781 (class 2606 OID 41364)
-- Name: SequelizeMeta SequelizeMeta_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SequelizeMeta"
    ADD CONSTRAINT "SequelizeMeta_pkey" PRIMARY KEY (name);


--
-- TOC entry 4785 (class 2606 OID 41381)
-- Name: Subscriptions Subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Subscriptions"
    ADD CONSTRAINT "Subscriptions_pkey" PRIMARY KEY (id);


--
-- TOC entry 4787 (class 2606 OID 41390)
-- Name: Users Users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Users"
    ADD CONSTRAINT "Users_pkey" PRIMARY KEY (id);


--
-- TOC entry 4791 (class 2606 OID 41473)
-- Name: Podcasts podcasts_title_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Podcasts"
    ADD CONSTRAINT podcasts_title_unique UNIQUE (title);


--
-- TOC entry 4794 (class 2606 OID 41444)
-- Name: Episodes Episodes_podcastId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Episodes"
    ADD CONSTRAINT "Episodes_podcastId_fkey" FOREIGN KEY ("podcastId") REFERENCES public."Podcasts"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- TOC entry 4795 (class 2606 OID 41479)
-- Name: Subscriptions fk_subscriptions_podcast; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Subscriptions"
    ADD CONSTRAINT fk_subscriptions_podcast FOREIGN KEY ("podcastId") REFERENCES public."Podcasts"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4796 (class 2606 OID 41474)
-- Name: Subscriptions fk_subscriptions_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Subscriptions"
    ADD CONSTRAINT fk_subscriptions_user FOREIGN KEY ("userId") REFERENCES public."Users"(id) ON UPDATE CASCADE ON DELETE CASCADE;


-- Completed on 2026-11-03 21:58:28

--
-- PostgreSQL database dump complete
--

