"use client";

import { createContext, useContext, ReactNode, useState } from "react";

interface ContentData {
  _id?: string;
  title?: string;
  description?: string;
  url?: string;
  thumbnailUrl?: string;
  duration?: number;
  type?: string;
  courseId?: string;
  curriculumId?: string;
  tenantId?: string;
  institute?: {
    _id?: string;
    name?: string;
  };
  course?: {
    _id?: string;
    name?: string;
  };
  liveSessionDetails?: {
    url?: string;
    startDateTime?: string;
    endDateTime?: string;
  };
}

interface ContentContextType {
  contentData: ContentData | null;
  setContentData: (data: ContentData | null) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

const ContentContext = createContext<ContentContextType | undefined>(undefined);

export const ContentProvider = ({ children }: { children: ReactNode }) => {
  const [contentData, setContentData] = useState<ContentData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  return (
    <ContentContext.Provider
      value={{
        contentData,
        setContentData,
        isLoading,
        setIsLoading,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
};

export const useContent = () => {
  const context = useContext(ContentContext);
  if (context === undefined) {
    throw new Error("useContent must be used within a ContentProvider");
  }
  return context;
};

export default ContentContext;
