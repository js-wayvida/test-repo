import courseModuleServices from "@/services/course-module-services";

/**
 * Get preview data for a course content
 * @param courseId - The course ID
 * @param contentId - The content ID
 * @returns Preview data or null
 */
export const getPreview = async (
  courseId: string,
  contentId: string
): Promise<unknown | null> => {
  try {
    const response = await courseModuleServices.getPreviewData(
      courseId,
      contentId
    );
    return response;
  } catch (error) {
    console.error("Error fetching preview data:", error);
    return null;
  }
};

/**
 * Calculate video progress percentage
 * @param currentTime - Current playback time in seconds
 * @param duration - Total duration in seconds
 * @returns Progress percentage (0-100)
 */
export const calculateProgress = (
  currentTime: number,
  duration: number
): number => {
  if (!duration || duration === 0) return 0;
  return Math.min((currentTime / duration) * 100, 100);
};

/**
 * Format time for display (e.g., 1:23:45 or 3:45)
 * @param seconds - Time in seconds
 * @returns Formatted time string
 */
export const formatTime = (seconds: number): string => {
  if (isNaN(seconds) || seconds < 0) return "0:00";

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
 * Get video quality label from height
 * @param height - Video height in pixels
 * @returns Quality label (e.g., "1080p", "720p")
 */
export const getQualityLabel = (height: number): string => {
  if (height >= 2160) return "4K";
  if (height >= 1440) return "1440p";
  if (height >= 1080) return "1080p";
  if (height >= 720) return "720p";
  if (height >= 480) return "480p";
  if (height >= 360) return "360p";
  return "Auto";
};

/**
 * Check if the video source is HLS
 * @param url - Video URL
 * @returns Boolean indicating if it's an HLS source
 */
export const isHlsSource = (url: string): boolean => {
  return url.includes(".m3u8");
};

/**
 * Get video MIME type from URL
 * @param url - Video URL
 * @returns MIME type string
 */
export const getVideoMimeType = (url: string): string => {
  if (url.includes(".m3u8")) return "application/x-mpegURL";
  if (url.includes(".mp4")) return "video/mp4";
  if (url.includes(".webm")) return "video/webm";
  if (url.includes(".ogg")) return "video/ogg";
  return "video/mp4";
};
