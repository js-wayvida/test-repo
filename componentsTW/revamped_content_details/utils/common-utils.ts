/**
 * Live class status constants
 */
export const liveStatus = {
  scheduled: "scheduled",
  ongoing: "ongoing",
  completed: "completed",
} as const;

export type LiveStatus = (typeof liveStatus)[keyof typeof liveStatus];

/**
 * Generate course URL from detailed result data
 * @param detailedResult - The detailed result object containing course information
 * @returns The generated course URL
 */
export const generateCourseUrl = (
  detailedResult: {
    slug?: string;
    _id?: string;
    instituteSlug?: string;
    branchId?: string;
  } | null | undefined
): string => {
  if (!detailedResult) {
    return "/courses";
  }

  const { slug, _id, instituteSlug } = detailedResult;

  if (instituteSlug && slug) {
    return `/institute/${instituteSlug}/course/${slug}`;
  }

  if (slug) {
    return `/course/${slug}`;
  }

  if (_id) {
    return `/course/${_id}`;
  }

  return "/courses";
};

/**
 * Format duration from seconds to human-readable format
 * @param seconds - Duration in seconds
 * @returns Formatted duration string
 */
export const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  }

  return `${minutes}:${secs.toString().padStart(2, "0")}`;
};

/**
 * Check if a date is in the past
 * @param date - Date to check
 * @returns Boolean indicating if the date is in the past
 */
export const isPastDate = (date: string | Date): boolean => {
  return new Date(date).getTime() < Date.now();
};

/**
 * Check if a date is in the future
 * @param date - Date to check
 * @returns Boolean indicating if the date is in the future
 */
export const isFutureDate = (date: string | Date): boolean => {
  return new Date(date).getTime() > Date.now();
};

/**
 * Get live class status based on start and end times
 * @param startDateTime - Start date/time of the live class
 * @param endDateTime - End date/time of the live class
 * @returns The current status of the live class
 */
export const getLiveClassStatus = (
  startDateTime: string | Date,
  endDateTime?: string | Date
): LiveStatus => {
  const now = Date.now();
  const startTime = new Date(startDateTime).getTime();

  if (now < startTime) {
    return liveStatus.scheduled;
  }

  if (endDateTime) {
    const endTime = new Date(endDateTime).getTime();
    if (now > endTime) {
      return liveStatus.completed;
    }
  }

  return liveStatus.ongoing;
};
