-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Dec 05, 2025 at 02:10 AM
-- Server version: 8.4.3
-- PHP Version: 8.3.26

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `handtalk_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `accessibility_settings`
--

CREATE TABLE `accessibility_settings` (
  `id` int NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `font_size` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'medium',
  `theme` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'light',
  `high_contrast` tinyint(1) DEFAULT '0',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `accessibility_settings`
--

INSERT INTO `accessibility_settings` (`id`, `username`, `font_size`, `theme`, `high_contrast`, `updated_at`) VALUES
(3, 'usuario8', 'medium', 'light', 0, '2025-12-02 03:04:56'),
(4, 'admin', 'medium', 'light', 0, '2025-12-03 20:41:54'),
(5, 'oscar', 'medium', 'light', 0, '2025-12-05 01:19:57');

-- --------------------------------------------------------

--
-- Table structure for table `activity_history`
--

CREATE TABLE `activity_history` (
  `id` int NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `activity_date` date NOT NULL,
  `module_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lessons` int DEFAULT '0',
  `time_minutes` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `activity_history`
--

INSERT INTO `activity_history` (`id`, `username`, `activity_date`, `module_name`, `lessons`, `time_minutes`, `created_at`) VALUES
(1, 'admin', '2025-12-04', 'letras', 1, 2, '2025-12-04 01:24:10'),
(2, 'admin', '2025-12-04', 'numeros', 1, 2, '2025-12-04 01:24:55'),
(3, 'admin', '2025-12-04', 'dias', 1, 2, '2025-12-04 01:25:45'),
(4, 'admin', '2025-12-04', 'traductor', 1, 1, '2025-12-04 01:26:06'),
(5, 'usuario8', '2025-12-05', 'letras', 1, 2, '2025-12-05 01:35:48'),
(6, 'usuario8', '2025-12-05', 'numeros', 1, 2, '2025-12-05 01:35:56'),
(7, 'usuario8', '2025-12-05', 'numeros', 1, 2, '2025-12-05 01:35:58'),
(8, 'usuario8', '2025-12-05', 'numeros', 1, 2, '2025-12-05 01:36:03'),
(9, 'usuario8', '2025-12-05', 'numeros', 1, 2, '2025-12-05 01:36:44'),
(10, 'usuario8', '2025-12-05', 'dias', 1, 2, '2025-12-05 01:37:30'),
(11, 'usuario8', '2025-12-05', 'dias', 1, 2, '2025-12-05 01:37:34'),
(12, 'usuario8', '2025-12-05', 'dias', 1, 2, '2025-12-05 01:37:38'),
(13, 'usuario8', '2025-12-05', 'dias', 1, 2, '2025-12-05 01:38:17');

-- --------------------------------------------------------

--
-- Table structure for table `help_requests`
--

CREATE TABLE `help_requests` (
  `id` int NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `request_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('pending','in_progress','resolved') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `module_progress`
--

CREATE TABLE `module_progress` (
  `id` int NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `progress` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `module_progress`
--

INSERT INTO `module_progress` (`id`, `username`, `module_name`, `progress`, `created_at`, `updated_at`) VALUES
(1, 'admin', 'letras', 1, '2025-12-04 01:24:10', '2025-12-04 01:24:10'),
(2, 'admin', 'numeros', 1, '2025-12-04 01:24:55', '2025-12-04 01:24:55'),
(3, 'admin', 'dias', 1, '2025-12-04 01:25:45', '2025-12-04 01:25:45'),
(4, 'admin', 'traductor', 1, '2025-12-04 01:26:06', '2025-12-04 01:26:06'),
(5, 'usuario8', 'letras', 1, '2025-12-05 01:35:48', '2025-12-05 01:35:48'),
(6, 'usuario8', 'numeros', 4, '2025-12-05 01:35:56', '2025-12-05 01:36:44'),
(10, 'usuario8', 'dias', 4, '2025-12-05 01:37:30', '2025-12-05 01:38:17');

-- --------------------------------------------------------

--
-- Table structure for table `multimedia`
--

CREATE TABLE `multimedia` (
  `id` int NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `type` enum('image','video') COLLATE utf8mb4_unicode_ci NOT NULL,
  `content_data` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `page_location` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tags` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('user','admin') COLLATE utf8mb4_unicode_ci DEFAULT 'user',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `username`, `email`, `password`, `role`, `created_at`, `updated_at`) VALUES
(4, 'admin2', 'admin@admin.com', 'admin123', 'admin', '2025-12-01 03:29:27', '2025-12-01 03:29:27'),
(8, 'usuario8', 'viwogic425@bdnets.com', '$2y$10$SmS0oT7yOW4CQK4IRMWp6uVX7XeJUpQoH3aYCB6D.XwJXpW33L2J2', 'user', '2025-12-02 03:04:56', '2025-12-02 03:04:56'),
(9, 'admin', 'admin@handtalk.com', '$2y$10$hPQgrqbBidfy3P5b3.8cuOV8OgjN5uViqqXEfTeDjmufBVtARLG6a', 'admin', '2025-12-03 20:41:54', '2025-12-03 20:41:54'),
(10, 'oscar', 'meyifo8203@ametitas.com', '$2b$12$pRQjkViPheltlS.igTRRS.mlthDr2u1CA2q7kQScVtXlItyDoppw2', 'user', '2025-12-05 01:19:57', '2025-12-05 01:19:57');

-- --------------------------------------------------------

--
-- Table structure for table `user_notifications`
--

CREATE TABLE `user_notifications` (
  `id` int NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email_notifications` tinyint(1) DEFAULT '1',
  `push_notifications` tinyint(1) DEFAULT '1',
  `lessons_notifications` tinyint(1) DEFAULT '1',
  `achievements_notifications` tinyint(1) DEFAULT '1',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_notifications`
--

INSERT INTO `user_notifications` (`id`, `username`, `email_notifications`, `push_notifications`, `lessons_notifications`, `achievements_notifications`, `updated_at`) VALUES
(3, 'usuario8', 1, 1, 1, 1, '2025-12-02 03:04:56'),
(4, 'admin', 1, 1, 1, 1, '2025-12-03 20:41:54'),
(5, 'oscar', 1, 1, 1, 1, '2025-12-05 01:19:57');

-- --------------------------------------------------------

--
-- Table structure for table `user_profiles`
--

CREATE TABLE `user_profiles` (
  `id` int NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `educational_level` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'basico',
  `learning_preferences` json DEFAULT NULL,
  `profile_photo` text COLLATE utf8mb4_unicode_ci,
  `language` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT 'es',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_profiles`
--

INSERT INTO `user_profiles` (`id`, `username`, `email`, `full_name`, `educational_level`, `learning_preferences`, `profile_photo`, `language`, `created_at`, `updated_at`) VALUES
(3, 'usuario8', 'viwogic425@bdnets.com', 'usuario8', 'basico', '[]', NULL, 'es', '2025-12-02 03:04:56', '2025-12-02 03:05:14'),
(4, 'admin', 'admin@handtalk.com', NULL, 'basico', NULL, NULL, 'es', '2025-12-03 20:41:54', '2025-12-03 20:41:54'),
(5, 'oscar', 'meyifo8203@ametitas.com', NULL, 'basico', NULL, NULL, 'es', '2025-12-05 01:19:57', '2025-12-05 01:19:57');

-- --------------------------------------------------------

--
-- Table structure for table `user_statistics`
--

CREATE TABLE `user_statistics` (
  `id` int NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lessons_completed` int DEFAULT '0',
  `total_time_minutes` int DEFAULT '0',
  `achievements` json DEFAULT NULL,
  `last_activity` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_statistics`
--

INSERT INTO `user_statistics` (`id`, `username`, `lessons_completed`, `total_time_minutes`, `achievements`, `last_activity`, `created_at`, `updated_at`) VALUES
(3, 'usuario8', 9, 18, '[\"master_days\"]', '2025-12-05 01:38:17', '2025-12-02 03:04:56', '2025-12-05 01:38:17'),
(4, 'admin', 4, 7, NULL, '2025-12-04 01:26:06', '2025-12-03 20:41:54', '2025-12-04 01:26:06'),
(5, 'oscar', 0, 0, NULL, '2025-12-05 01:19:57', '2025-12-05 01:19:57', '2025-12-05 01:19:57');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `accessibility_settings`
--
ALTER TABLE `accessibility_settings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD KEY `idx_username` (`username`);

--
-- Indexes for table `activity_history`
--
ALTER TABLE `activity_history`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_username` (`username`),
  ADD KEY `idx_date` (`activity_date`),
  ADD KEY `idx_username_date` (`username`,`activity_date`);

--
-- Indexes for table `help_requests`
--
ALTER TABLE `help_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `idx_created_at` (`created_at`);

--
-- Indexes for table `module_progress`
--
ALTER TABLE `module_progress`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_user_module` (`username`,`module_name`),
  ADD KEY `idx_username` (`username`),
  ADD KEY `idx_module` (`module_name`);

--
-- Indexes for table `multimedia`
--
ALTER TABLE `multimedia`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_type` (`type`),
  ADD KEY `idx_page_location` (`page_location`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_username` (`username`),
  ADD KEY `idx_email` (`email`);

--
-- Indexes for table `user_notifications`
--
ALTER TABLE `user_notifications`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD KEY `idx_username` (`username`);

--
-- Indexes for table `user_profiles`
--
ALTER TABLE `user_profiles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD KEY `idx_username` (`username`);

--
-- Indexes for table `user_statistics`
--
ALTER TABLE `user_statistics`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD KEY `idx_username` (`username`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `accessibility_settings`
--
ALTER TABLE `accessibility_settings`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `activity_history`
--
ALTER TABLE `activity_history`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `help_requests`
--
ALTER TABLE `help_requests`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `module_progress`
--
ALTER TABLE `module_progress`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `multimedia`
--
ALTER TABLE `multimedia`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `user_notifications`
--
ALTER TABLE `user_notifications`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `user_profiles`
--
ALTER TABLE `user_profiles`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `user_statistics`
--
ALTER TABLE `user_statistics`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `accessibility_settings`
--
ALTER TABLE `accessibility_settings`
  ADD CONSTRAINT `accessibility_settings_ibfk_1` FOREIGN KEY (`username`) REFERENCES `users` (`username`) ON DELETE CASCADE;

--
-- Constraints for table `activity_history`
--
ALTER TABLE `activity_history`
  ADD CONSTRAINT `activity_history_ibfk_1` FOREIGN KEY (`username`) REFERENCES `users` (`username`) ON DELETE CASCADE;

--
-- Constraints for table `module_progress`
--
ALTER TABLE `module_progress`
  ADD CONSTRAINT `module_progress_ibfk_1` FOREIGN KEY (`username`) REFERENCES `users` (`username`) ON DELETE CASCADE;

--
-- Constraints for table `user_notifications`
--
ALTER TABLE `user_notifications`
  ADD CONSTRAINT `user_notifications_ibfk_1` FOREIGN KEY (`username`) REFERENCES `users` (`username`) ON DELETE CASCADE;

--
-- Constraints for table `user_profiles`
--
ALTER TABLE `user_profiles`
  ADD CONSTRAINT `user_profiles_ibfk_1` FOREIGN KEY (`username`) REFERENCES `users` (`username`) ON DELETE CASCADE;

--
-- Constraints for table `user_statistics`
--
ALTER TABLE `user_statistics`
  ADD CONSTRAINT `user_statistics_ibfk_1` FOREIGN KEY (`username`) REFERENCES `users` (`username`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
