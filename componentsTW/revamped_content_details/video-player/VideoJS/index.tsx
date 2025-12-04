"use client";
import {
  generateCourseUrl,
  liveStatus,
} from "@/componentsTW/revamped_content_details/utils/common-utils";
import useQueryParams from "@/hooks/useQueryParams";
import moment from "moment";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import videojs from "video.js";
import "video.js/dist/video-js.css";
import "videojs-contrib-quality-levels";
import "videojs-hls-quality-selector";
import "videojs-hotkeys";
import "videojs-seek-buttons";
import "videojs-seek-buttons/dist/videojs-seek-buttons.css";
import "./video.css";
import NextPreviousContainer from "../../common/NextPreviousContainer";
import { getPreview } from "@/componentsTW/revamped_content_details/helpers/video-helpers";
import courseModuleServices from "@/services/course-module-services";
import ContentContext from "../../../content-context";
import useEventLogger from "@/hooks/useEventLogger";
import { EVENTS } from "@/utils/events";
import type Player from "video.js/dist/types/player";
import type { RootState } from "@/store";

interface VideoJSProps {
  options: {
    autoplay?: boolean;
    controls?: boolean;
    responsive?: boolean;
    fluid?: boolean;
    sources?: Array<{
      src: string;
      type: string;
    }>;
    controlBar?: Record<string, unknown>;
    playbackRates?: number[];
  };
  onReady?: (player: Player) => void;
  liveClassStatus?: string;
  startDateTime?: string;
  backgroundPoster?: string;
  isPreview?: boolean;
  previewLimit?: number;
  dataCourseModuleData?: {
    data?: {
      detailedResult?: unknown;
    };
  };
  contentData?: {
    title?: string;
    _id?: string;
    tenantId?: string;
    institute?: {
      name?: string;
    };
    course?: unknown;
    curriculumId?: string;
    courseId?: string;
    liveSessionDetails?: {
      url?: string;
    };
    url?: string;
  };
}

const VideoJS = (props: VideoJSProps) => {
  const {
    options,
    onReady,
    liveClassStatus,
    startDateTime,
    backgroundPoster,
    isPreview,
    previewLimit,
    dataCourseModuleData,
    contentData,
  } = props;
  const logEvent = useEventLogger();

  const videoRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<Player | null>(null);
  const hasPreviewEndedRef = useRef(false);
  const hparams = useQueryParams();

  const isPreviewParam = hparams?.isPreview === "true";
  const { appHeaderData: user } = useSelector(
    (state: RootState) => state.appHeader
  );
  const router = useRouter();

  const setupPlayer = () => {
    const videoElement = document.createElement("video-js");
    videoElement.classList.add("vjs-big-play-centered");
    videoRef.current?.appendChild(videoElement);

    const setupBeforeRequestHook = (url: string) => {
      const originalUrl = new URL(url);

      // @ts-expect-error - videojs.Hls is added by videojs-contrib-quality-levels
      videojs.Hls.xhr.beforeRequest = function (options: { uri: string }) {
        const requestUrl = new URL(options.uri);

        for (const [key, value] of originalUrl.searchParams.entries()) {
          requestUrl.searchParams.set(key, value);
        }

        options.uri = requestUrl.toString();
        return options;
      };
    };

    const initPlayer = () => {
      const player = videojs(
        videoElement,
        {
          ...options,
          // Disable fluid/responsive to maintain fixed 16:9 aspect ratio
          fluid: false,
          responsive: false,
          fill: true,
          controlBar: {
            ...((options && options.controlBar) || {}),
            children: [
              "playToggle",
              "volumePanel",
              "currentTimeDisplay",
              "timeDivider",
              "durationDisplay",
              "progressControl",
              "playbackRateMenuButton",
              "chaptersButton",
              "descriptionsButton",
              "subsCapsButton",
              "audioTrackButton",
              "fullscreenToggle",
            ],
          },
          playbackRates: options.playbackRates || [
            0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2,
          ],
        },
        () => {
          if (onReady) onReady(player);
        }
      );

      playerRef.current = player;

      const logVideoEvent = (eventType: string) => {
        logEvent(EVENTS.VIDEO_VIEWED, {
          name: contentData?.title,
          contentId: contentData?._id,
          durationInSec: moment
            .duration(player.currentTime(), "seconds")
            .seconds(),
          tenantId: contentData?.tenantId,
          institute: contentData?.institute,
          instituteName: contentData?.institute?.name,
          course: contentData?.course,
          user: {
            userId: user._id || user.uId || "",
            email: user?.email || user?.emailId || "",
            name: user?.name || "",
            role: user?.role || "",
            phone: user.phoneNumber || "",
            profileUrl: user.imageUrl || "",
            tenantId: user.tenantId || "",
          },
        });
      };

      player.on("pause", () => logVideoEvent("pause"));
      player.on("play", () => logVideoEvent("play"));
      player.on("ended", () => logVideoEvent("ended"));

      configurePlayer(player, videoElement);
    };

    const urlParams = contentData?.liveSessionDetails?.url || contentData?.url;
    // Wait for the video URL to become available if it's not ready yet
    if (urlParams) {
      setupBeforeRequestHook(urlParams);
      initPlayer();
    } else {
      const checkInterval = setInterval(() => {
        if (urlParams) {
          clearInterval(checkInterval);
          // setupBeforeRequestHook(urlParams);
          initPlayer();
        }
      }, 500);
    }
  };

  const configurePlayer = (
    player: Player,
    videoElement: HTMLVideoElement | Element
  ) => {
    setVideoJsLanguage(player);
    setupWatermark(player, videoElement);
    setupPreviewHandler(player);
    setupLiveClassCountdown(player);
  };

  const setVideoJsLanguage = (player: Player) => {
    videojs.addLanguage("en", {
      "No compatible source was found for this media.":
        liveClassStatus === liveStatus.scheduled
          ? " "
          : "No Recorded Video Found",
      "The media could not be loaded, either because the server or network failed or because the format is not supported.":
        "Could not load the video.",
    });
  };

  const emailIdTrimmed = user?.email?.split("@")[0];

  const setupWatermark = (
    player: Player,
    videoElement: HTMLVideoElement | Element
  ) => {
    player.on("play", () => {
      if (document.querySelector(".video-watermark")) return;

      const watermarkDiv = document.createElement("div");
      watermarkDiv.className = "video-watermark";

      const updateWatermarkText = () => {
        const userDetails = JSON.parse(
          localStorage.getItem("userDetails") || "{}"
        );
        const phone = userDetails?.phoneNumber;

        if (phone) {
          watermarkDiv.innerText = phone;
        } else if (emailIdTrimmed) {
          watermarkDiv.innerText = emailIdTrimmed;
        } else {
          watermarkDiv.innerText = ""; // fallback if nothing is present
        }
      };

      updateWatermarkText(); // Initial value
      const textUpdateInterval = setInterval(updateWatermarkText, 5000); // Update every 5s

      const positions = [
        { top: "2%", left: "2%", right: "", bottom: "" },
        { top: "2%", right: "2%", left: "", bottom: "" },
        { bottom: "10%", left: "2%", top: "", right: "" },
        { bottom: "10%", right: "2%", left: "", top: "" },
      ];
      let positionIndex = 0;

      const moveWatermark = () => {
        // Reset all positions before applying new
        watermarkDiv.style.top = "";
        watermarkDiv.style.right = "";
        watermarkDiv.style.bottom = "";
        watermarkDiv.style.left = "";

        Object.assign(watermarkDiv.style, positions[positionIndex]);
        positionIndex = (positionIndex + 1) % positions.length;
        setTimeout(moveWatermark, 4000); // Move every 4s
      };

      videoElement.appendChild(watermarkDiv);
      moveWatermark();

      // Cleanup interval on pause or end
      const cleanup = () => clearInterval(textUpdateInterval);
      player.on("pause", cleanup);
      player.on("ended", cleanup);
    });
  };

  const toggleTitleBannerHover = (isActive: boolean) => {
    const nextPreviousContainerRevamped = document.querySelector(
      "#nextPreviousContainerRevamped"
    );

    nextPreviousContainerRevamped?.classList[isActive ? "add" : "remove"](
      "nextPreviousContainerRevamped"
    );
  };

  const setupPreviewHandler = (player: Player) => {
    player.on("timeupdate", () => {
      if (hasPreviewEndedRef.current) return;

      const elapsedMinutes = moment
        .duration(player.currentTime(), "seconds")
        .minutes();
      if (
        isPreview &&
        isPreviewParam &&
        previewLimit &&
        elapsedMinutes >= previewLimit
      ) {
        hasPreviewEndedRef.current = true;
        player.pause();
        toast.error("Your Preview has ended, Redirecting...");
        redirectToCourse();
      }
    });
    player.on("useractive", () => toggleTitleBannerHover(true));
    player.on("userinactive", () => toggleTitleBannerHover(false));
    player.on("loadedmetadata", () => {
      toggleTitleBannerHover(true);
    });
  };

  const setupLiveClassCountdown = (player: Player) => {
    if (liveClassStatus !== liveStatus.scheduled || !startDateTime) return;

    const countdownElement = player.$(".vjs-error .vjs-modal-dialog-content");
    if (countdownElement) {
      (
        countdownElement as HTMLElement
      ).style.background = `url('${backgroundPoster}') center / contain no-repeat`;
    }

    const intervalId = setInterval(() => {
      const now = Date.now();
      const countdownTime = new Date(startDateTime).getTime();
      const distance = countdownTime - now;

      if (distance <= 0) {
        clearInterval(intervalId);
        redirectToLiveClass();
        return;
      }

      const hours = Math.floor(
        (distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      if (countdownElement) {
        countdownElement.innerHTML = `<span style="background-color:#000; opacity:0.7; padding:10px;">
          Live in ${hours} hours ${minutes} minutes ${seconds} seconds
        </span>`;
      }
    }, 1000);

    return () => clearInterval(intervalId);
  };

  const redirectToCourse = async () => {
    if (contentData?.curriculumId && contentData?._id) {
      await courseModuleServices.postPreviewHook(
        contentData.curriculumId,
        contentData._id
      );
    }
    router.push(
      `${generateCourseUrl(
        dataCourseModuleData?.data?.detailedResult
      )}?branchId=${hparams?.branchId}`
    );
  };

  const redirectToLiveClass = () => {
    const pathParts = window.location.pathname.split("/");
    pathParts[9] = "ongoing";
    window.location.href = pathParts.join("/");
  };

  useEffect(() => {
    if (!playerRef.current) setupPlayer();
    return () => {
      if (playerRef.current) {
        playerRef.current.dispose();
        playerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const courseId = contentData?.courseId;
  const contentId = contentData?._id;

  console.log("isPreviewParam", isPreviewParam);

  useEffect(() => {
    if (isPreviewParam && courseId && contentId) {
      getPreview(courseId, contentId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      data-vjs-player
      className="video-player-container relative flex items-center justify-center"
    >
      <NextPreviousContainer className="z-[2] !h-0 opacity-0 [visibility:hidden]" />
      <div ref={videoRef} className="h-full w-full"></div>
    </div>
  );
};

export default VideoJS;
