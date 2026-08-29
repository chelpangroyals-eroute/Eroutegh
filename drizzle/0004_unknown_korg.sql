CREATE TABLE `reportBookmarks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`signalId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reportBookmarks_id` PRIMARY KEY(`id`),
	CONSTRAINT `reportBookmarks_userId_signalId_unique` UNIQUE(`userId`,`signalId`)
);
