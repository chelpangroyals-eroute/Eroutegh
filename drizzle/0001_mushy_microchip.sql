CREATE TABLE `cedicoinLedger` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`amount` int NOT NULL,
	`reason` enum('approved_mapping','corroborated_report','completed_ride','admin_adjustment') NOT NULL,
	`referenceId` int,
	`note` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `cedicoinLedger_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `evidence` (
	`id` int AUTO_INCREMENT NOT NULL,
	`signalId` int NOT NULL,
	`uploaderId` int NOT NULL,
	`fileKey` varchar(255) NOT NULL,
	`fileUrl` text NOT NULL,
	`mimeType` varchar(120) NOT NULL,
	`visibility` enum('private','review_only','community_after_review') NOT NULL DEFAULT 'review_only',
	`consentConfirmed` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `evidence_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rideOffers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`requestId` int NOT NULL,
	`seatsAvailable` int NOT NULL DEFAULT 1,
	`status` enum('offered','accepted','declined','completed') NOT NULL DEFAULT 'offered',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `rideOffers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rideRequests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`passengerId` int NOT NULL,
	`origin` varchar(160) NOT NULL,
	`destination` varchar(160) NOT NULL,
	`departureWindow` varchar(80) NOT NULL,
	`etaMinutes` int,
	`status` enum('open','matched','cancelled','completed') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `rideRequests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `routeSignals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`reporterId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`category` enum('traffic','danger_area','road_condition','checkpoint_concern','route_tip') NOT NULL,
	`latitude` varchar(32) NOT NULL,
	`longitude` varchar(32) NOT NULL,
	`routeName` varchar(160),
	`description` text,
	`consentToLocation` boolean NOT NULL DEFAULT false,
	`visibility` enum('private','review_only','community_after_review') NOT NULL DEFAULT 'review_only',
	`reviewStatus` enum('pending','corroborating','verified','rejected','restricted') NOT NULL DEFAULT 'pending',
	`corroborationCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `routeSignals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `verificationStatus` enum('unverified','pending','verified') DEFAULT 'unverified' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `contributionLevel` int DEFAULT 0 NOT NULL;