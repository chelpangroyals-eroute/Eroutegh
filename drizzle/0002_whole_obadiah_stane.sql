CREATE TABLE `signalCorroborations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`signalId` int NOT NULL,
	`userId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `signalCorroborations_id` PRIMARY KEY(`id`)
);
