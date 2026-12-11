export class ActiveProjectLimitError extends Error {
  constructor(message = 'Maximum 2 active projects allowed. Pause or complete one first.') {
    super(message);
    this.name = 'ActiveProjectLimitError';
  }
}

export class IdeaLockedError extends Error {
  constructor(message = 'This idea is still within its 7-day lock period.') {
    super(message);
    this.name = 'IdeaLockedError';
  }
}

export class FocusReadOnlyError extends Error {
  constructor(message = 'Past daily focus entries are read-only.') {
    super(message);
    this.name = 'FocusReadOnlyError';
  }
}

export class WeeklyReviewLimitError extends Error {
  constructor(message = 'A review has already been generated for this week.') {
    super(message);
    this.name = 'WeeklyReviewLimitError';
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
