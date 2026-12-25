-- This is an empty migration.
UPDATE `bookings`
SET `bookingCode` = CONCAT('BK-', LPAD(`id`, 4, '0'))
WHERE `bookingCode` IS NULL;