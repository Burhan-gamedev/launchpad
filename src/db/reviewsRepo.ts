import { isValidDateString } from '../logic/index.ts';
import type { Review } from '../logic/types.ts';
import { db, generateId } from './database.ts';
import { ValidationError, WeeklyReviewLimitError } from './errors.ts';

export async function listReviews(): Promise<Review[]> {
  const all = await db.reviews.toArray();
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getReviewByWeek(weekStart: string): Promise<Review | undefined> {
  return db.reviews.where('weekStart').equals(weekStart).first();
}

export async function createReview(weekStart: string, content: string): Promise<Review> {
  if (!isValidDateString(weekStart)) {
    throw new ValidationError('Invalid weekStart date.');
  }
  const trimmed = content.trim();
  if (!trimmed) {
    throw new ValidationError('Review content cannot be empty.');
  }

  const now = Date.now();
  return db.transaction('rw', db.reviews, async () => {
    const existing = await db.reviews.where('weekStart').equals(weekStart).first();
    if (existing) {
      throw new WeeklyReviewLimitError(
        `A weekly review already exists for the week of ${weekStart}.`
      );
    }

    const review: Review = {
      id: generateId(),
      weekStart,
      content: trimmed,
      createdAt: now,
      updatedAt: now,
    };
    await db.reviews.add(review);
    return review;
  });
}
