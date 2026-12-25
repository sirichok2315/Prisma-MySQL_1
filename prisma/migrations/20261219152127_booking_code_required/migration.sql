/*
  Warnings:

  - Made the column `bookingCode` on table `bookings` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE `bookings` MODIFY `bookingCode` VARCHAR(20) NOT NULL;
