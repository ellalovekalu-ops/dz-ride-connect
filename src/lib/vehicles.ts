import type { VehicleType } from "./fare";

/** Largest vehicle photo an owner can upload (5 MB). */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Upper-case, trimmed, single-spaced — so "lsd 123  ab" and "LSD 123 AB" are the same plate. */
export function normalizePlate(plate: string): string {
  return plate.trim().toUpperCase().replace(/\s+/g, " ");
}

export interface VehicleInput {
  type: VehicleType;
  make: string;
  model: string;
  year: string;
  color: string;
  plate: string;
  description: string;
}

/** Returns a plain-language problem with the form, or null when it can be saved. */
export function validateVehicle(input: VehicleInput, thisYear = new Date().getFullYear()): string | null {
  if (!input.make.trim()) return "Please enter the make, e.g. Toyota or Bajaj";
  if (!input.model.trim()) return "Please enter the model, e.g. Camry or RE";
  const plateChars = normalizePlate(input.plate).replace(/[^A-Z0-9]/g, "");
  if (plateChars.length < 5 || plateChars.length > 10) return "Please enter a valid plate number, e.g. LSD 123 AB";
  if (input.year.trim()) {
    const y = Number(input.year);
    if (!Number.isInteger(y) || y < 1970 || y > thisYear + 1) return `Year must be between 1970 and ${thisYear + 1}`;
  }
  return null;
}

/** Returns a plain-language problem with the chosen photo, or null when it can be uploaded. */
export function photoError(file: { size: number; type: string }): string | null {
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) return "Please choose a JPG, PNG or WebP photo";
  if (file.size > MAX_PHOTO_BYTES) return "Photo is too large — the limit is 5 MB";
  return null;
}

/** Storage path inside the owner's own folder (storage rules only allow writes there). */
export function photoPath(ownerId: string, vehicleId: string, mimeType: string, stamp = Date.now()): string {
  const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  return `${ownerId}/${vehicleId}-${stamp}.${ext}`;
}
