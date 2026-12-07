import type { CrewMember, Creator, CastMember } from "@/types/media";
import { useTranslation } from "react-i18next";
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  User,
  Film,
  Check,
  Trophy,
  BarChart3,
  Sparkles,
  Star,
  TrendingUp,
  Eye,
  EyeOff,
  Award,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useUserLists } from "@/contexts/UserListsContext";
import { useAuth } from "@/contexts/AuthContext";
import { profileService, type UserProfile } from "@/services/profile";
import { profileUpdateRateLimiter } from "@/lib/reviewRateLimiter";
import { supabase } from "@/integrations/supabase/client";
import { Image } from "@/components/ui/Image";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TooltipProvider,
} from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import SEO from "@/components/SEO";
import { StickySaveBar } from "@/components/StickySaveBar";
import { ProfileIdentityHero } from "@/components/profile/ProfileIdentityHero";
import { PrivateProfileSkeleton } from "@/components/profile/ProfilePageSkeletons";
import { ProfileTasteBreakdown } from "@/components/profile/ProfileTasteBreakdown";
import { ProfileOverviewStats } from "@/components/profile/ProfileOverviewStats";
import { ProfileFavoriteRemovalDialog } from "@/components/profile/ProfileFavoriteRemovalDialog";
import { ProfileFavoritesPickerDialog } from "@/components/profile/ProfileFavoritesPickerDialog";
import { ProfileDetailsSection } from "@/components/profile/ProfileDetailsSection";
import { ProfileTopPicks } from "@/components/profile/ProfileTopPicks";
import { ProfileRecentActivity } from "@/components/profile/ProfileRecentActivity";
import { ProfileFavoritesCarousel } from "@/components/profile/ProfileFavoritesCarousel";
import {
  DEFAULT_CAROUSEL_STATE,
  getCarouselState,
  type CarouselState,
} from "@/components/profile/profileCarousel";
import type {
  PendingFavoriteRemoval,
  PinnedFavoriteRef,
  ProfileMediaPreview,
} from "@/components/profile/profileTypes";
import { useCountUp } from "@/hooks/useCountUp";
import { humanizeUiText } from "@/lib/humanize-ui-text";
import { useTheme } from "@/contexts/ThemeContext";
import { usePinnedFavorites } from "@/hooks/usePinnedFavorites";
import { normalizePinnedFavoriteKeys } from "@/utils/pinnedFavorites";
import { absoluteSiteUrl } from "@/lib/siteUrl";
import {
  getBackdropUrl,
  getMovieDetails,
  getTVDetails,
  searchMovies,
  searchTV,
} from "@/services/tmdb";

const ActorMatchesSection = lazy(
  () => import("@/components/profile/ActorMatchesSection"),
);

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" as const },
  },
};

type LocalProfileDraft = {
  dob: string;
  displayName: string;
  bio: string;
  favoriteGenres: number[];
};

export default function Profile() {
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
  const { watched, watchlist } = useUserLists();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();
  const isLightTheme = theme === "light";

  const profileKey = useMemo(
    () => `cinetrekker_profile_${user?.id || "guest"}`,
    [user?.id],
  );
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [dateOfBirth, setDateOfBirth] = useState<string>("");
  const [ageInput, setAgeInput] = useState<string>("");
  const [displayName, setDisplayName] = useState<string>("");
  const [bio, setBio] = useState<string>("");
  const [isPublic, setIsPublic] = useState(false);
  const [dobError, setDobError] = useState<string>("");
  const [favoriteGenres, setFavoriteGenres] = useState<number[]>([]);
  const [isEmailRevealed, setIsEmailRevealed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isAvatarDragActive, setIsAvatarDragActive] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [isFavoritesPickerOpen, setIsFavoritesPickerOpen] = useState(false);
  const [pendingFavoriteRemoval, setPendingFavoriteRemoval] = useState<PendingFavoriteRemoval | null>(null);
  const [activeProfileTab, setActiveProfileTab] = useState<
    "overview" | "favorites" | "taste" | "edit"
  >("overview");
  const [favoriteSearchQuery, setFavoriteSearchQuery] = useState("");
  const favoriteMoviesCarouselRef = useRef<HTMLDivElement>(null);
  const favoriteSeriesCarouselRef = useRef<HTMLDivElement>(null);
  const [favoriteMoviesCarouselState, setFavoriteMoviesCarouselState] =
    useState<CarouselState>(DEFAULT_CAROUSEL_STATE);
  const [favoriteSeriesCarouselState, setFavoriteSeriesCarouselState] =
    useState<CarouselState>(DEFAULT_CAROUSEL_STATE);
  const [favoriteSearchType, setFavoriteSearchType] = useState<
    "all" | "movie" | "tv"
  >("all");
  const profilePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const {
    pinnedFavoriteKeys,
    pinnedFavoritesStorageKey,
    persistPinnedFavorites,
    setPinnedFavoriteKeys,
  } = usePinnedFavorites({
    userId: user?.id,
    onSyncError: (error) => {
      console.error("Error syncing favorites:", error);
      toast({
        title: t("profile.favoritesSyncDelayed", "Favorites sync delayed"),
        description: t(
          "profile.favoritesSyncDelayedDesc",
          "Saved locally. Will retry on your next update.",
        ),
        variant: "destructive",
      });
    },
  });

  const text = useCallback(
    (key: string, fallback: string) => humanizeUiText(String(t(key, fallback))),
    [t],
  );

  const parseLocalDate = useCallback((value: string): Date | null => {
    const [year, month, day] = value.split("-").map(Number);
    if (!year || !month || !day) return null;
    const parsed = new Date(year, month - 1, day, 12, 0, 0);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, []);

  const persistGuestProfile = useCallback(
    (draft: LocalProfileDraft) => {
      if (typeof window === "undefined") return;
      if (user?.id) return;

      const currentRaw = localStorage.getItem(profileKey);
      const currentParsed = currentRaw
        ? (JSON.parse(currentRaw) as Record<string, unknown>)
        : {};
      const merged = {
        ...currentParsed,
        ...draft,
      };

      localStorage.setItem(profileKey, JSON.stringify(merged));
    },
    [profileKey, user?.id],
  );

  const maskEmail = useCallback((email: string): string => {
    const atIndex = email.indexOf("@");
    if (atIndex <= 0) return text("common.hidden", "Hidden");
    const localPart = email.slice(0, atIndex);
    const domain = email.slice(atIndex + 1);
    if (!domain) return text("common.hidden", "Hidden");

    if (localPart.length <= 2) {
      return `${localPart[0] ?? "*"}****@${domain}`;
    }

    return `${localPart[0]}****${localPart[localPart.length - 1]}@${domain}`;
  }, [text]);

  const visibleEmail = useMemo(() => {
    if (!user?.email) return "";
    return isEmailRevealed ? user.email : maskEmail(user.email);
  }, [isEmailRevealed, maskEmail, user?.email]);

  useEffect(() => {
    if (!shareCopied) return;
    const timer = window.setTimeout(() => setShareCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [shareCopied]);

  useEffect(() => {
    if (isEditMode) {
      setActiveProfileTab("edit");
    } else if (activeProfileTab === "edit") {
      setActiveProfileTab("overview");
    }
  }, [activeProfileTab, isEditMode]);

  const optimisticGenresMutation = useMutation({
    mutationFn: async (nextGenres: number[]) => {
      if (!user?.id) return;
      await profileService.saveProfile(user.id, {
        favorite_genres: nextGenres,
      });
    },
    onSuccess: (_, nextGenres) => {
      initialStateRef.current = {
        ...initialStateRef.current,
        favoriteGenres: [...nextGenres],
      };
      void queryClient.invalidateQueries({ queryKey: ["profile", user?.id] });
    },
    onError: () => {
      toast({
        title: t("profile.syncFailed", "Sync failed"),
        description: t(
          "profile.syncGenreChangesFailed",
          "Could not sync genre changes. Please try again.",
        ),
        variant: "destructive",
      });
    },
  });

  // Store initial state for change detection
  const initialStateRef = useRef({
    profilePhoto: "",
    dateOfBirth: "",
    displayName: "",
    bio: "",
    favoriteGenres: [] as number[],
    isPublic: false,
  });
  const initialSnapshotReadyRef = useRef(false);

  // Helper function to detect actual changes
  const hasChanges = useCallback(() => {
    const initial = initialStateRef.current;
    const current = {
      profilePhoto: profilePhoto || "",
      dateOfBirth: dateOfBirth || "",
      displayName: displayName || "",
      bio: bio || "",
      favoriteGenres: favoriteGenres,
      isPublic,
    };

    return (
      initial.profilePhoto !== current.profilePhoto ||
      initial.dateOfBirth !== current.dateOfBirth ||
      initial.displayName !== current.displayName ||
      initial.bio !== current.bio ||
      JSON.stringify(initial.favoriteGenres) !==
        JSON.stringify(current.favoriteGenres) ||
      initial.isPublic !== current.isPublic
    );
  }, [profilePhoto, dateOfBirth, displayName, bio, favoriteGenres, isPublic]);

  // Load profile from Supabase (with localStorage fallback)
  useEffect(() => {
    let subscription: { unsubscribe: () => Promise<unknown> | void } | null =
      null;
    let isMounted = true;

    const loadProfile = async () => {
      if (!isMounted) return;

      setIsLoadingProfile(true);

      try {
        if (user?.id) {
          // Add timeout to prevent infinite loading
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Profile load timeout")), 10000),
          );

          const loadPromise = profileService.getProfile(user.id);
          const profile = (await Promise.race([
            loadPromise,
            timeoutPromise,
          ])) as UserProfile | null;

          if (!isMounted) return;

          if (profile) {
            setProfilePhoto(
              profile.avatar_url || profile.profile_photo || null,
            );
            setDateOfBirth(profile.date_of_birth || "");
            setDisplayName(profile.display_name || "");
            setBio(profile.bio || "");
            setIsPublic(profile.is_public ?? false);
            setFavoriteGenres(profile.favorite_genres || []);
            const normalizedFavorites = normalizePinnedFavoriteKeys(
              Array.isArray(profile.favorite_titles)
                ? profile.favorite_titles
                : [],
            );
            setPinnedFavoriteKeys(normalizedFavorites);
            localStorage.setItem(
              pinnedFavoritesStorageKey,
              JSON.stringify(normalizedFavorites),
            );
          } else {
            // Fallback to localStorage if not in Supabase yet
            const stored = localStorage.getItem(profileKey);
            if (stored) {
              const parsed = JSON.parse(stored) as {
                dob?: string;
                displayName?: string;
                bio?: string;
                favoriteGenres?: number[];
              };
              setDateOfBirth(parsed.dob || "");
              setDisplayName(parsed.displayName || "");
              setBio(parsed.bio || "");
              setFavoriteGenres(parsed.favoriteGenres || []);
            }
          }

          // Realtime updates are intentionally initialized after the first render path.
          // A slow channel handshake must never keep the profile page in its loading state.
          if (isMounted) {
            void profileService
              .subscribeToProfile(user.id, (updatedProfile) => {
                if (!isMounted) return;
                setProfilePhoto(
                  updatedProfile.avatar_url ||
                    updatedProfile.profile_photo ||
                    null,
                );
                setDateOfBirth(updatedProfile.date_of_birth || "");
                setDisplayName(updatedProfile.display_name || "");
                setBio(updatedProfile.bio || "");
                setIsPublic(updatedProfile.is_public ?? false);
                setFavoriteGenres(updatedProfile.favorite_genres || []);
                setPinnedFavoriteKeys(
                  normalizePinnedFavoriteKeys(
                    Array.isArray(updatedProfile.favorite_titles)
                      ? updatedProfile.favorite_titles
                      : [],
                  ),
                );
              })
              .then((nextSubscription) => {
                if (isMounted) {
                  subscription = nextSubscription;
                } else {
                  void nextSubscription.unsubscribe();
                }
              })
              .catch((subscriptionError) => {
                console.warn("Profile realtime updates unavailable", subscriptionError);
              });
          }
        } else {
          // Guest user - load from localStorage only
          const stored = localStorage.getItem(profileKey);
          if (!stored) {
            setInitialLoadComplete(true);
            setIsLoadingProfile(false);
            return;
          }
          const parsed = JSON.parse(stored) as {
            dob?: string;
            displayName?: string;
            bio?: string;
            favoriteGenres?: number[];
          };
          setDateOfBirth(parsed.dob || "");
          setDisplayName(parsed.displayName || "");
          setBio(parsed.bio || "");
          setFavoriteGenres(parsed.favoriteGenres || []);
        }
      } catch (error) {
        console.error("Error loading profile:", error);

        // Show user-friendly error
        if (isMounted) {
          toast({
            title: t("profile.loadingErrorTitle", "Profile Loading Error"),
            description: t(
              "profile.loadingErrorDesc",
              "Failed to load profile from server. Using cached data.",
            ),
            variant: "destructive",
          });
        }

        // Fallback to localStorage
        const stored = localStorage.getItem(profileKey);
        if (stored && isMounted) {
          try {
            const parsed = JSON.parse(stored) as {
              dob?: string;
              displayName?: string;
              bio?: string;
              favoriteGenres?: number[];
            };
            setDateOfBirth(parsed.dob || "");
            setDisplayName(parsed.displayName || "");
            setBio(parsed.bio || "");
            setFavoriteGenres(parsed.favoriteGenres || []);
          } catch (parseError) {
            console.error("Failed to parse localStorage profile:", parseError);
          }
        }
      } finally {
        if (isMounted) {
          setInitialLoadComplete(true);
          setIsLoadingProfile(false);
        }
      }
    };

    loadProfile();

    // Cleanup function
    return () => {
      isMounted = false;
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [user?.id, profileKey, pinnedFavoritesStorageKey, setPinnedFavoriteKeys, t, toast]);

  // Capture the loaded profile as the baseline once.
  useEffect(() => {
    if (initialLoadComplete && !initialSnapshotReadyRef.current) {
      initialStateRef.current = {
        profilePhoto: profilePhoto || "",
        dateOfBirth: dateOfBirth || "",
        displayName: displayName || "",
        bio: bio || "",
        favoriteGenres: [...favoriteGenres],
        isPublic,
      };
      initialSnapshotReadyRef.current = true;
      setHasUnsavedChanges(false);
    }
  }, [
    initialLoadComplete,
    profilePhoto,
    dateOfBirth,
    displayName,
    bio,
    favoriteGenres,
    isPublic,
    hasChanges,
  ]);

  // Detect unsaved changes against the captured baseline.
  useEffect(() => {
    if (initialSnapshotReadyRef.current) {
      setHasUnsavedChanges(hasChanges());
    }
  }, [profilePhoto, dateOfBirth, displayName, bio, favoriteGenres, isPublic, hasChanges]);

  const handleSaveProfile = async (): Promise<void> => {
    setIsSaving(true);
    try {
      // Rate limiting check
      if (user?.id) {
        const rateLimitCheck = profileUpdateRateLimiter.canUpdateProfile(
          user.id,
        );
        if (!rateLimitCheck.allowed) {
          toast({
            title: t("profile.tooManyUpdates", "Too many updates"),
            description: t(
              "profile.waitBeforeUpdatingAgain",
              "Please wait {{seconds}} seconds before updating again.",
              { seconds: rateLimitCheck.retryAfter },
            ),
            variant: "destructive",
          });
          setIsSaving(false);
          return;
        }
      }

      // Validate and sanitize inputs before saving
      const { validateDisplayName, sanitizeBio } = await import("@/lib/validation");
      const validatedDisplayName = validateDisplayName(displayName);
      const sanitizedBio = sanitizeBio(bio);

      // Update state with validated values
      if (validatedDisplayName !== displayName) {
        setDisplayName(validatedDisplayName || "");
      }
      if (sanitizedBio !== bio) {
        setBio(sanitizedBio || "");
      }

      // Save guest draft locally (avoid duplicating authenticated profile PII in localStorage)
      persistGuestProfile({
        dob: dateOfBirth,
        displayName: validatedDisplayName || "",
        bio: sanitizedBio || "",
        favoriteGenres,
      });

      // Save to Supabase if user is authenticated
      if (user?.id) {
        await profileService.saveProfile(user.id, {
          display_name: validatedDisplayName || null,
          bio: sanitizedBio || null,
          date_of_birth: dateOfBirth || null,
          profile_photo: null,
          avatar_url: profilePhoto || null,
          favorite_genres: favoriteGenres,
          is_public: isPublic,
          show_age: false,
        });
      }

      setHasUnsavedChanges(false);

      // Update initial state to current state
      initialStateRef.current = {
        profilePhoto: profilePhoto || "",
        dateOfBirth: dateOfBirth || "",
        displayName: validatedDisplayName || "",
        bio: sanitizedBio || "",
        favoriteGenres: [...favoriteGenres],
        isPublic,
      };

      // Dispatch custom event to notify other components
      window.dispatchEvent(new CustomEvent("profileUpdated"));

      toast({
        title: t("profile.updatedSuccessfully", "Profile updated successfully"),
        description: t(
          "profile.latestChangesLive",
          "Your latest profile changes are now live.",
        ),
        className:
          "border border-border/60 bg-card/95 text-foreground rounded-xl shadow-md",
      });
      setIsEditMode(false);
    } catch (error) {
      console.error("Error saving profile:", error);
      toast({
        title: t("profile.errorSavingProfile", "Error saving profile"),
        description: t(
          "profile.savedLocallySyncFailed",
          "Profile saved locally, but syncing to server failed. Changes will sync when connection is restored.",
        ),
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelChanges = (): void => {
    setProfilePhoto(initialStateRef.current.profilePhoto || null);
    setDateOfBirth(initialStateRef.current.dateOfBirth || "");
    setDisplayName(initialStateRef.current.displayName || "");
    setBio(initialStateRef.current.bio || "");
    setFavoriteGenres([...initialStateRef.current.favoriteGenres]);
    setIsPublic(initialStateRef.current.isPublic);
    setHasUnsavedChanges(false);
    setIsEditMode(false);
  };

  const handlePhotoFile = useCallback(
    async (file: File) => {
      if (!file) return;

      if (!user?.id) {
        toast({
          title: t("profile.signInRequired", "Sign in required"),
          description: t(
            "profile.mustBeSignedInToUploadPhoto",
            "You must be signed in to upload a profile photo.",
          ),
          variant: "destructive",
        });
        return;
      }

      const ALLOWED_TYPES = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/jpg",
      ];
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast({
          title: t("profile.invalidFileType", "Invalid file type"),
          description: t(
            "profile.allowedImageTypes",
            "Only JPEG, PNG, and WebP images are allowed.",
          ),
          variant: "destructive",
        });
        return;
      }

      if (file.size > 2 * 1024 * 1024) {
        toast({
          title: t("profile.imageTooLarge", "Image too large"),
          description: t(
            "profile.selectImageSmallerThan2Mb",
            "Please select an image smaller than 2MB.",
          ),
          variant: "destructive",
        });
        return;
      }

      try {
        const filePath = `${user.id}/avatar.jpg`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(filePath, file, {
            upsert: true,
            contentType: file.type,
          });

        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from("avatars").getPublicUrl(filePath);

        const urlWithCacheBust = `${publicUrl}?t=${Date.now()}`;
        setProfilePhoto(urlWithCacheBust);
        setHasUnsavedChanges(true);

        toast({
          title: t("profile.photoUploaded", "Photo uploaded"),
          description: t(
            "profile.clickSaveChangesToFinalize",
            "Click 'Save Changes' to finalize your profile.",
          ),
        });
      } catch (error) {
        console.error("Avatar upload error:", error);
        toast({
          title: t("profile.uploadFailed", "Upload failed"),
          description: t(
            "profile.couldNotUploadPhoto",
            "Could not upload photo. Please try again.",
          ),
          variant: "destructive",
        });
      }
    },
    [t, toast, user?.id],
  );

  const handlePhotoChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    await handlePhotoFile(file);
    event.target.value = "";
  };

  const handlePhotoRemove = () => {
    setProfilePhoto(null);
    setHasUnsavedChanges(true);
  };

  const handleDobChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setDateOfBirth(value);

    if (!value) {
      setDobError("");
      return;
    }

    const date = parseLocalDate(value);
    if (!date) {
      setDobError(t("profile.enterValidDate", "Please enter a valid date"));
      return;
    }

    const today = new Date();
    let age = today.getFullYear() - date.getFullYear();
    const monthDiff = today.getMonth() - date.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < date.getDate())
    ) {
      age -= 1;
    }

    if (age < 13) {
      setDobError(
        t("profile.mustBeAtLeast13YearsOld", "You must be at least 13 years old"),
      );
    } else if (age > 120) {
      setDobError(t("profile.enterValidDate", "Please enter a valid date"));
    } else {
      setDobError("");
      setAgeInput(String(age));
    }
  };

  const formatLocalDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const handleAgeInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setAgeInput(raw);

    if (!raw) {
      setDateOfBirth("");
      setDobError("");
      return;
    }

    const age = Number(raw);
    if (!Number.isInteger(age) || age < 0) {
      setDobError(t("profile.enterValidAge", "Please enter a valid age"));
      return;
    }

    if (age < 13) {
      setDobError(
        t("profile.mustBeAtLeast13YearsOld", "You must be at least 13 years old"),
      );
      return;
    }

    if (age > 120) {
      setDobError(t("profile.enterValidAge", "Please enter a valid age"));
      return;
    }

    const today = new Date();
    const dob = new Date(
      today.getFullYear() - age,
      today.getMonth(),
      today.getDate(),
      12,
      0,
      0,
    );
    setDateOfBirth(formatLocalDate(dob));
    setDobError("");
  };

  const genres: Array<{ id: number; name: string }> = [
    { id: 28, name: "Action" },
    { id: 12, name: "Adventure" },
    { id: 16, name: "Animation" },
    { id: 35, name: "Comedy" },
    { id: 80, name: "Crime" },
    { id: 99, name: "Documentary" },
    { id: 18, name: "Drama" },
    { id: 10751, name: "Family" },
    { id: 14, name: "Fantasy" },
    { id: 36, name: "History" },
    { id: 27, name: "Horror" },
    { id: 10402, name: "Music" },
    { id: 9648, name: "Mystery" },
    { id: 10749, name: "Romance" },
    { id: 878, name: "Sci-Fi" },
    { id: 10770, name: "TV Movie" },
    { id: 53, name: "Thriller" },
    { id: 10752, name: "War" },
    { id: 37, name: "Western" },
  ];

  const toggleGenre = (genreId: number) => {
    setFavoriteGenres((previousGenres) => {
      const nextGenres = previousGenres.includes(genreId)
        ? previousGenres.filter((id) => id !== genreId)
        : [...previousGenres, genreId];

      if (user?.id) {
        optimisticGenresMutation.mutate(nextGenres, {
          onError: () => {
            setFavoriteGenres(previousGenres);
          },
        });
      } else {
        persistGuestProfile({
          dob: dateOfBirth,
          displayName,
          bio,
          favoriteGenres: nextGenres,
        });
      }

      return nextGenres;
    });
  };

  const profileCompletion = useMemo(() => {
    let completed = 0;
    const total = 5;
    if (profilePhoto) completed++;
    if (displayName) completed++;
    if (dateOfBirth && !dobError) completed++;
    if (bio) completed++;
    if (favoriteGenres.length > 0) completed++;
    return (completed / total) * 100;
  }, [profilePhoto, displayName, dateOfBirth, dobError, bio, favoriteGenres]);

  const parsedDob = useMemo(() => {
    if (!dateOfBirth) return null;
    // Parse as local date string (YYYY-MM-DD) to avoid timezone issues
    const [year, month, day] = dateOfBirth.split("-").map(Number);
    if (!year || !month || !day) return null;
    const date = new Date(year, month - 1, day, 12, 0, 0); // Use noon to avoid DST issues
    return Number.isNaN(date.getTime()) ? null : date;
  }, [dateOfBirth]);

  const userAge = useMemo(() => {
    if (!parsedDob) return null;
    const today = new Date();
    let age = today.getFullYear() - parsedDob.getFullYear();
    const m = today.getMonth() - parsedDob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < parsedDob.getDate())) {
      age -= 1;
    }
    return age;
  }, [parsedDob]);

  useEffect(() => {
    if (userAge !== null && !dobError) {
      setAgeInput(String(userAge));
      return;
    }
    if (!dateOfBirth) {
      setAgeInput("");
    }
  }, [userAge, dateOfBirth, dobError]);

  const pinnedFavoriteBase = useMemo(() => {
    if (pinnedFavoriteKeys.length === 0) return [];
    return pinnedFavoriteKeys
      .map((key) => {
        const [mediaType, idPart] = key.split("-");
        const mediaId = Number(idPart);

        if (
          (mediaType === "movie" || mediaType === "tv") &&
          Number.isFinite(mediaId) &&
          mediaId > 0
        ) {
          return { mediaType, mediaId } as PinnedFavoriteRef;
        }

        return null;
      })
      .filter((item): item is PinnedFavoriteRef => Boolean(item));
  }, [pinnedFavoriteKeys]);

  const uniqueWatchedEntries = useMemo(() => {
    const map = new Map<string, (typeof watched)[number]>();

    watched.forEach((item) => {
      const key = `${item.mediaType}-${item.mediaId}`;
      const existing = map.get(key);

      if (!existing) {
        map.set(key, item);
        return;
      }

      const existingTime = new Date(
        existing.watchedAt || existing.addedAt || 0,
      ).getTime();
      const currentTime = new Date(
        item.watchedAt || item.addedAt || 0,
      ).getTime();

      if (currentTime >= existingTime) {
        map.set(key, item);
      }
    });

    return Array.from(map.values());
  }, [watched]);

  const sortedWatchedEntries = useMemo(
    () =>
      [...uniqueWatchedEntries].sort(
        (a, b) =>
          new Date(b.watchedAt || b.addedAt || 0).getTime() -
          new Date(a.watchedAt || a.addedAt || 0).getTime(),
      ),
    [uniqueWatchedEntries],
  );

  const recentlyWatched = useMemo(
    () => sortedWatchedEntries.slice(0, 10),
    [sortedWatchedEntries],
  );

  const previewLookupItems = useMemo(() => {
    const merged: PinnedFavoriteRef[] = [
      ...pinnedFavoriteBase,
      ...recentlyWatched.map((item) => ({
        mediaType: item.mediaType,
        mediaId: item.mediaId,
      })),
    ];
    const unique = new Map<string, PinnedFavoriteRef>();

    merged.forEach((item) => {
      unique.set(`${item.mediaType}-${item.mediaId}`, item);
    });

    return Array.from(unique.values());
  }, [pinnedFavoriteBase, recentlyWatched]);

  const { data: previewMap = {}, isLoading: isLoadingPreviews } = useQuery({
    queryKey: [
      "profile-preview-media",
      previewLookupItems.map((item) => `${item.mediaType}-${item.mediaId}`),
      i18n.language,
    ],
    enabled: previewLookupItems.length > 0,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const entries = await Promise.all(
        previewLookupItems.map(async (item) => {
          try {
            const details =
              item.mediaType === "movie"
                ? await getMovieDetails(item.mediaId, i18n.language)
                : await getTVDetails(item.mediaId, i18n.language);

            const preview: ProfileMediaPreview = {
              mediaId: item.mediaId,
              mediaType: item.mediaType,
              title: details.title || details.name || t("common.untitled", "Untitled"),
              posterPath: details.poster_path || null,
              backdropPath: details.backdrop_path || null,
              runtimeMinutes:
                item.mediaType === "movie"
                  ? details.runtime || 0
                  : details.episode_run_time?.[0] || 0,
              genreIds: (details.genres || []).map((genre) => genre.id),
            };

            return [`${item.mediaType}-${item.mediaId}`, preview] as const;
          } catch {
            const fallback: ProfileMediaPreview = {
              mediaId: item.mediaId,
              mediaType: item.mediaType,
              title: `${
                item.mediaType === "movie"
                  ? t("watchHistory.mediaTypeMovie", "Movie")
                  : t("profile.series", "Series")
              } #${item.mediaId}`,
              posterPath: null,
              backdropPath: null,
              runtimeMinutes: 0,
              genreIds: [],
            };

            return [`${item.mediaType}-${item.mediaId}`, fallback] as const;
          }
        }),
      );

      return Object.fromEntries(entries) as Record<string, ProfileMediaPreview>;
    },
  });

  const { data: watchedInsights = [] } = useQuery({
    queryKey: [
      "profile-watched-insights",
      sortedWatchedEntries.map((item) => `${item.mediaType}-${item.mediaId}`),
      i18n.language,
    ],
    enabled: sortedWatchedEntries.length > 0,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const capped = sortedWatchedEntries.slice(0, 120);
      return Promise.all(
        capped.map(async (item) => {
          try {
            const details =
              item.mediaType === "movie"
                ? await getMovieDetails(item.mediaId, i18n.language)
                : await getTVDetails(item.mediaId, i18n.language);

            const directors = item.mediaType === "movie"
              ? (details.credits?.crew || [])
                  .filter((member: CrewMember) => member.job === "Director")
                  .map((member: CrewMember) => member.name)
              : (details.created_by || []).map((creator: Creator) => creator.name);

            const cast = (details.credits?.cast || [])
              .slice(0, 5)
              .map((member: CastMember) => member.name);

            const releaseDate = details.release_date || details.first_air_date;
            const releaseYear = releaseDate ? new Date(releaseDate).getFullYear() : null;

            return {
              key: `${item.mediaType}-${item.mediaId}`,
              title: details.title || details.name || t("common.untitled", "Untitled"),
              posterPath: details.poster_path || null,
              runtimeMinutes:
                item.mediaType === "movie"
                  ? details.runtime || 0
                  : details.episode_run_time?.[0] || 0,
              genreIds: (details.genres || []).map((genre) => genre.id),
              directors: directors || [],
              cast: cast || [],
              releaseYear: releaseYear || null,
            };
          } catch {
            return {
              key: `${item.mediaType}-${item.mediaId}`,
              title: t("common.untitled", "Untitled"),
              posterPath: null,
              runtimeMinutes: 0,
              genreIds: [] as number[],
              directors: [] as string[],
              cast: [] as string[],
              releaseYear: null as number | null,
            };
          }
        }),
      );
    },
  });

  const moviesWatched = uniqueWatchedEntries.filter(
    (item) => item.mediaType === "movie",
  ).length;
  const ratingsCount = uniqueWatchedEntries.filter(
    (item) => typeof item.rating === "number",
  ).length;

  const isProfileInactive =
    uniqueWatchedEntries.length === 0 &&
    watchlist.length === 0 &&
    pinnedFavoriteKeys.length === 0;

  const viewingState = useMemo(() => {
    const current = uniqueWatchedEntries.filter(
      (item) => item.status === "watching",
    ).length;
    const completed = uniqueWatchedEntries.filter(
      (item) =>
        item.status !== "watching" &&
        item.status !== "dropped" &&
        item.status !== "plan_to_watch",
    ).length;
    const pausedOrDropped = uniqueWatchedEntries.filter(
      (item) => item.status === "dropped",
    ).length;
    const plannedKeys = new Set([
      ...watchlist.map((item) => `${item.mediaType}-${item.mediaId}`),
      ...uniqueWatchedEntries
        .filter((item) => item.status === "plan_to_watch")
        .map((item) => `${item.mediaType}-${item.mediaId}`),
    ]);

    return {
      current,
      completed,
      pausedOrDropped,
      planned: plannedKeys.size,
    };
  }, [uniqueWatchedEntries, watchlist]);

  const achievementMilestones = useMemo(
    () => [
      { label: text("profile.milestoneExplorer", "Explorer"), target: 10 },
      { label: text("profile.milestoneCollector", "Collector"), target: 50 },
      { label: text("profile.milestoneCinephile", "Cinephile"), target: 150 },
    ],
    [text],
  );
  const nextAchievementMilestone = achievementMilestones.find(
    (milestone) => moviesWatched < milestone.target,
  );

  const totalWatchHours = useMemo(() => {
    const runtimeMinutes = watchedInsights.reduce(
      (total, item) => total + item.runtimeMinutes,
      0,
    );

    return Math.round(runtimeMinutes / 60);
  }, [watchedInsights]);

  const averageMovieHours = moviesWatched
    ? (totalWatchHours / moviesWatched).toFixed(1)
    : "0.0";

  const genreWatchCounts = useMemo(() => {
    const map = new Map<number, number>();
    watchedInsights.forEach((item) => {
      item.genreIds.forEach((genreId) => {
        map.set(genreId, (map.get(genreId) || 0) + 1);
      });
    });
    return map;
  }, [watchedInsights]);

  const favoriteMovies = useMemo(
    () =>
      pinnedFavoriteBase
        .filter((item) => item.mediaType === "movie")
        .map((item) => ({
          item,
          preview: previewMap[`${item.mediaType}-${item.mediaId}`],
        }))
        .filter((entry) => Boolean(entry.preview)),
    [pinnedFavoriteBase, previewMap],
  );

  const favoriteSeries = useMemo(
    () =>
      pinnedFavoriteBase
        .filter((item) => item.mediaType === "tv")
        .map((item) => ({
          item,
          preview: previewMap[`${item.mediaType}-${item.mediaId}`],
        }))
        .filter((entry) => Boolean(entry.preview)),
    [pinnedFavoriteBase, previewMap],
  );

  const topPicks = useMemo(
    () => [...favoriteMovies, ...favoriteSeries].slice(0, 4),
    [favoriteMovies, favoriteSeries],
  );

  const profileCoverBackdrop = useMemo(() => {
    const firstMovieFav = favoriteMovies[0]?.preview?.backdropPath;
    if (firstMovieFav) return firstMovieFav;

    const firstSeriesFav = favoriteSeries[0]?.preview?.backdropPath;
    if (firstSeriesFav) return firstSeriesFav;

    return null;
  }, [favoriteMovies, favoriteSeries]);

  const levelProgress = useMemo(() => {
    if (moviesWatched <= 50) return (moviesWatched / 50) * 100;
    if (moviesWatched <= 150) return ((moviesWatched - 50) / 100) * 100;
    if (moviesWatched <= 300) return ((moviesWatched - 150) / 150) * 100;
    return 100;
  }, [moviesWatched]);

  const nextLevelRequirement = useMemo(() => {
    if (moviesWatched <= 50) return { name: text("profile.levelMovieBuff", "Movie Buff"), count: 50 };
    if (moviesWatched <= 150) return { name: text("profile.levelCinephile", "Cinephile"), count: 150 };
    if (moviesWatched <= 300) return { name: text("profile.levelFilmHistorian", "Film Historian"), count: 300 };
    return null;
  }, [moviesWatched, text]);

  const totalWatchDaysHoursMinutes = useMemo(() => {
    const runtimeMinutes = watchedInsights.reduce(
      (total, item) => total + item.runtimeMinutes,
      0,
    );

    const days = Math.floor(runtimeMinutes / (24 * 60));
    const hours = Math.floor((runtimeMinutes % (24 * 60)) / 60);
    const minutes = runtimeMinutes % 60;

    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0 || days > 0) parts.push(`${hours}h`);
    parts.push(`${minutes}m`);

    return parts.length > 0 ? parts.join(" ") : "0m";
  }, [watchedInsights]);

  const cinephilePersona = useMemo(() => {
    if (watchedInsights.length === 0) {
      return {
        title: text("profile.personaCurator", "Eclectic Curator"),
        description: text(
          "profile.personaCuratorDesc",
          "You are beginning your cinematic trek. Start logging and rating films to discover your true taste archetype!"
        ),
        icon: <Sparkles className="h-7 w-7 text-muted-foreground" />,
        badge: "Curator",
      };
    }

    const sortedGenres = Array.from(genreWatchCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id);

    const primaryGenre = sortedGenres[0];
    const secondaryGenre = sortedGenres[1];

    if (primaryGenre === 28 || primaryGenre === 12 || primaryGenre === 53) {
      if (secondaryGenre === 878 || secondaryGenre === 14) {
        return {
          title: "Cosmic Adventurer",
          description: "You thrive on massive scales, interstellar voyages, and fantastical journeys that push the boundaries of space and time.",
          icon: <Sparkles className="h-7 w-7 text-muted-foreground" />,
          badge: "Sci-Fi & Action",
        };
      }
      return {
        title: "Adrenaline Junkie",
        description: "You seek high-octane sequences, edge-of-your-seat suspense, and high-stakes narratives that get your heart racing.",
        icon: <TrendingUp className="h-7 w-7 text-muted-foreground" />,
        badge: "Action & Thriller",
      };
    }

    if (primaryGenre === 878 || primaryGenre === 14) {
      return {
        title: "Dream Weaver",
        description: "You explore alternate realities, futuristic tech, and magical realms, valuing infinite imagination and cerebral concepts.",
        icon: <Sparkles className="h-7 w-7 text-muted-foreground" />,
        badge: "Sci-Fi & Fantasy",
      };
    }

    if (primaryGenre === 18) {
      if (secondaryGenre === 10749) {
        return {
          title: "Romantic Realist",
          description: "You appreciate the tender nuances of human intimacy, heartfelt connections, and the emotional rollercoasters of love.",
          icon: <Star className="h-7 w-7 text-muted-foreground" />,
          badge: "Romance & Drama",
        };
      }
      return {
        title: "Drama Connoisseur",
        description: "You value deep character studies, complex moral dilemmas, and powerful performances that reflect the truths of life.",
        icon: <Award className="h-7 w-7 text-muted-foreground" />,
        badge: "Drama Specialist",
      };
    }

    if (primaryGenre === 35) {
      return {
        title: "Joyous Spectator",
        description: "You believe cinema is a source of joy, appreciating clever banter, visual comedy, and stories that leave you with a smile.",
        icon: <Sparkles className="h-7 w-7 text-muted-foreground" />,
        badge: "Comedy Enthusiast",
      };
    }

    if (primaryGenre === 80 || primaryGenre === 9648) {
      return {
        title: "Noir Sleuth",
        description: "You love unraveling dark criminal conspiracies, tracking down clues with detectives, and solving intricate mysteries.",
        icon: <Eye className="h-8 w-8 text-zinc-400" />,
        badge: "Crime & Mystery",
      };
    }

    if (primaryGenre === 27) {
      return {
        title: "Terror Scholar",
        description: "You appreciate the craft of fear, studying psychological dread, cinematic monsters, and the thrill of the macabre.",
        icon: <EyeOff className="h-8 w-8 text-orange-500" />,
        badge: "Horror Devotee",
      };
    }

    return {
      title: "Eclectic Cinephile",
      description: "Your taste knows no bounds. You display a balanced, versatile appreciation for diverse genres and cinematic storytelling styles.",
      icon: <Trophy className="h-7 w-7 text-muted-foreground" />,
      badge: "Multifaceted",
    };
  }, [genreWatchCounts, watchedInsights.length, text]);

  const decadeDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    watchedInsights.forEach((item) => {
      if (typeof item.releaseYear === "number") {
        const decadeStart = Math.floor(item.releaseYear / 10) * 10;
        const key = `${decadeStart}s`;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    });

    return Array.from(counts.entries())
      .sort((a, b) => b[0].localeCompare(a[0])) // Sort newest to oldest
      .map(([decade, count]) => ({
        decade,
        count,
      }));
  }, [watchedInsights]);

  const topDecade = useMemo(
    () =>
      [...decadeDistribution].sort((first, second) => second.count - first.count)[0] ??
      null,
    [decadeDistribution],
  );

  const topDirectors = useMemo(() => {
    const counts = new Map<string, number>();
    watchedInsights.forEach((item) => {
      (item.directors || []).forEach((director: string) => {
        counts.set(director, (counts.get(director) || 0) + 1);
      });
    });

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));
  }, [watchedInsights]);

  const topCast = useMemo(() => {
    const counts = new Map<string, number>();
    watchedInsights.forEach((item) => {
      (item.cast || []).forEach((actor: string) => {
        counts.set(actor, (counts.get(actor) || 0) + 1);
      });
    });

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));
  }, [watchedInsights]);

  const syncFavoriteMoviesCarousel = useCallback(() => {
    setFavoriteMoviesCarouselState(
      getCarouselState(favoriteMoviesCarouselRef.current),
    );
  }, []);

  const syncFavoriteSeriesCarousel = useCallback(() => {
    setFavoriteSeriesCarouselState(
      getCarouselState(favoriteSeriesCarouselRef.current),
    );
  }, []);

  const scrollFavoriteCarousel = useCallback(
    (
      ref: { current: HTMLDivElement | null },
      direction: "left" | "right",
    ) => {
      const container = ref.current;
      if (!container) return;
      const scrollDistance = 400;
      container.scrollTo({
        left:
          container.scrollLeft +
          (direction === "left" ? -scrollDistance : scrollDistance),
        behavior: "smooth",
      });
    },
    [],
  );

  const pinnedMovieCount = useMemo(
    () => pinnedFavoriteKeys.filter((key) => key.startsWith("movie-")).length,
    [pinnedFavoriteKeys],
  );

  const pinnedSeriesCount = useMemo(
    () => pinnedFavoriteKeys.filter((key) => key.startsWith("tv-")).length,
    [pinnedFavoriteKeys],
  );

  useEffect(() => {
    syncFavoriteMoviesCarousel();
    const container = favoriteMoviesCarouselRef.current;
    if (!container) return;

    const handleScroll = () => syncFavoriteMoviesCarousel();
    const handleResize = () => syncFavoriteMoviesCarousel();
    const resizeObserver = new ResizeObserver(() =>
      syncFavoriteMoviesCarousel(),
    );

    container.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    resizeObserver.observe(container);

    return () => {
      container.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
    };
    // Le carrousel n'est monté que sur l'onglet Favoris : on se réabonne quand l'onglet change.
  }, [activeProfileTab, favoriteMovies.length, syncFavoriteMoviesCarousel]);

  useEffect(() => {
    syncFavoriteSeriesCarousel();
    const container = favoriteSeriesCarouselRef.current;
    if (!container) return;

    const handleScroll = () => syncFavoriteSeriesCarousel();
    const handleResize = () => syncFavoriteSeriesCarousel();
    const resizeObserver = new ResizeObserver(() =>
      syncFavoriteSeriesCarousel(),
    );

    container.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    resizeObserver.observe(container);

    return () => {
      container.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
    };
    // Même logique pour le carrousel des séries.
  }, [activeProfileTab, favoriteSeries.length, syncFavoriteSeriesCarousel]);

  const favoriteSearchTerm = favoriteSearchQuery.trim();

  const { data: favoriteSearchResults = [], isFetching: isSearchingFavorites } =
    useQuery({
      queryKey: [
        "profile-favorite-search",
        favoriteSearchTerm,
        favoriteSearchType,
        i18n.language,
      ],
      enabled: isFavoritesPickerOpen && favoriteSearchTerm.length >= 2,
      staleTime: 60 * 1000,
      queryFn: async () => {
        const mapResults = (
          items: Array<{
            id: number;
            title?: string;
            name?: string;
            poster_path?: string | null;
            release_date?: string;
            first_air_date?: string;
          }>,
          mediaType: "movie" | "tv",
        ) =>
          items
            .filter(
              (item) => Boolean(item.id) && Boolean(item.title || item.name),
            )
            .map((item) => ({
              id: item.id,
              mediaType,
              title: item.title || item.name || t("common.untitled", "Untitled"),
              posterPath: item.poster_path || null,
              year: (item.release_date || item.first_air_date || "").slice(
                0,
                4,
              ),
            }));

        if (favoriteSearchType === "movie") {
          const movieResults = await searchMovies(
            favoriteSearchTerm,
            1,
            i18n.language,
          );
          return mapResults(movieResults.results || [], "movie").slice(0, 12);
        }

        if (favoriteSearchType === "tv") {
          const tvResults = await searchTV(
            favoriteSearchTerm,
            1,
            i18n.language,
          );
          return mapResults(tvResults.results || [], "tv").slice(0, 12);
        }

        const [movieResults, tvResults] = await Promise.all([
          searchMovies(favoriteSearchTerm, 1, i18n.language),
          searchTV(favoriteSearchTerm, 1, i18n.language),
        ]);

        return [
          ...mapResults(movieResults.results || [], "movie"),
          ...mapResults(tvResults.results || [], "tv"),
        ].slice(0, 12);
      },
    });

  const userName =
    displayName ||
    user?.email?.split("@")[0] ||
    t("common.appName", "CineTrekker");
  const shareProfileLink = absoluteSiteUrl("/profile");
  const shouldShowProfileSection = useCallback(
    (section: "overview" | "favorites" | "taste" | "edit") => {
      if (section === "edit") return activeProfileTab === "edit";
      if (activeProfileTab === "edit") return false;
      return activeProfileTab === section;
    },
    [activeProfileTab],
  );

  const watchedThisMonth = useMemo(() => {
    const now = new Date();
    return watched.filter((item) => {
      const when = new Date(item.watchedAt || item.addedAt || 0);
      return (
        when.getFullYear() === now.getFullYear() &&
        when.getMonth() === now.getMonth()
      );
    }).length;
  }, [watched]);

  const recentViewingSummary = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const insightByKey = new Map(
      watchedInsights.map((item) => [item.key, item]),
    );
    const activeDays = new Set<string>();
    let runtimeMinutes = 0;
    let titlesLogged = 0;

    uniqueWatchedEntries.forEach((item) => {
      const watchedAt = new Date(item.watchedAt || item.addedAt || 0);
      if (watchedAt.getTime() < sevenDaysAgo) return;

      titlesLogged += 1;
      activeDays.add(watchedAt.toISOString().slice(0, 10));
      runtimeMinutes += insightByKey.get(`${item.mediaType}-${item.mediaId}`)?.runtimeMinutes || 0;
    });

    return {
      titlesLogged,
      activeDays: activeDays.size,
      hours: Math.round(runtimeMinutes / 60),
    };
  }, [uniqueWatchedEntries, watchedInsights]);

  const latestRatedDateLabel = useMemo(() => {
    const rated = watched
      .filter((item) => typeof item.rating === "number")
      .sort(
        (a, b) =>
          new Date(b.watchedAt || b.addedAt || 0).getTime() -
          new Date(a.watchedAt || a.addedAt || 0).getTime(),
      );

    if (rated.length === 0) return t("profile.noRatingsYet", "No ratings yet");
    const last = new Date(rated[0].watchedAt || rated[0].addedAt || 0);
    const diff = Math.max(
      0,
      Math.floor((Date.now() - last.getTime()) / (24 * 60 * 60 * 1000)),
    );

    if (diff === 0) return t("profile.lastRatedToday", "Last rated today");
    if (diff === 1)
      return t("profile.lastRatedOneDayAgo", "Last rated 1 day ago");
    return t("profile.lastRatedDaysAgo", "Last rated {{days}} days ago", {
      days: diff,
    });
  }, [t, watched]);

  const ratingDistribution = useMemo(() => {
    const bins = Array.from({ length: 10 }, (_, index) => ({
      rating: index + 1,
      count: 0,
    }));

    watched.forEach((item) => {
      if (typeof item.rating !== "number") return;
      const rounded = Math.max(1, Math.min(10, Math.round(item.rating)));
      bins[rounded - 1].count += 1;
    });

    return bins.reverse();
  }, [watched]);

  const mostUsedRating = useMemo(() => {
    if (ratingDistribution.every((entry) => entry.count === 0)) return null;
    return [...ratingDistribution].sort((a, b) => b.count - a.count)[0];
  }, [ratingDistribution]);

  const maxRatingCount = useMemo(
    () => Math.max(...ratingDistribution.map((entry) => entry.count), 0),
    [ratingDistribution],
  );

  const movieWatchDates = useMemo(
    () =>
      uniqueWatchedEntries
        .filter((item) => item.mediaType === "movie")
        .map((item) => new Date(item.watchedAt || item.addedAt || 0))
        .filter((date) => !Number.isNaN(date.getTime()))
        .sort((a, b) => a.getTime() - b.getTime()),
    [uniqueWatchedEntries],
  );

  const ratingDates = useMemo(
    () =>
      uniqueWatchedEntries
        .filter((item) => typeof item.rating === "number")
        .map((item) => new Date(item.watchedAt || item.addedAt || 0))
        .filter((date) => !Number.isNaN(date.getTime()))
        .sort((a, b) => a.getTime() - b.getTime()),
    [uniqueWatchedEntries],
  );



  const formatUnlockMonthYear = useCallback((date: Date | undefined) => {
    if (!date) return null;
    return date.toLocaleDateString(undefined, {
      month: "short",
      year: "numeric",
    });
  }, []);

  const getUnlockLabel = useCallback(
    (dates: Date[], threshold: number) => {
      if (dates.length < threshold) return null;
      return formatUnlockMonthYear(dates[threshold - 1]);
    },
    [formatUnlockMonthYear],
  );

  const cinephileLevel = useMemo(() => {
    if (moviesWatched <= 50)
      return text("profile.levelCasualViewer", "Casual Viewer");
    if (moviesWatched <= 150)
      return text("profile.levelMovieBuff", "Movie Buff");
    if (moviesWatched <= 300)
      return text("profile.levelCinephile", "Cinephile");
    return text("profile.levelFilmHistorian", "Film Historian");
  }, [moviesWatched, text]);

  const achievements = useMemo(
    () => [
      {
        id: "first-log",
        icon: <Trophy className="h-5 w-5 text-muted-foreground" />,
        colorClass: "",
        shortLabel: text("profile.achievementFirstLogShort", "First Log"),
        fullLabel: text("achievements.watchFirst", "First Movie Logged"),
        condition: text("profile.achievementFirstLogCondition", "Log at least 1 movie"),
        progressLabel: t("profile.achievementProgressMovies", "{{count}}/1 movies", {
          count: Math.min(moviesWatched, 1),
        }),
        unlocked: moviesWatched >= 1,
        unlockedLabel: getUnlockLabel(movieWatchDates, 1),
      },
      {
        id: "50-movies",
        icon: <Award className="h-5 w-5 text-muted-foreground" />,
        colorClass: "",
        shortLabel: text("profile.achievement50MoviesShort", "50 Movies"),
        fullLabel: text("achievements.watch50", "50 Movies Watched"),
        condition: text("profile.achievement50MoviesCondition", "Watch 50 movies"),
        progressLabel: t("profile.achievementProgress50Movies", "{{count}}/50 movies", {
          count: Math.min(moviesWatched, 50),
        }),
        unlocked: moviesWatched >= 50,
        unlockedLabel: getUnlockLabel(movieWatchDates, 50),
      },
      {
        id: "100-movies",
        icon: <Star className="h-5 w-5 text-muted-foreground" />,
        colorClass: "",
        shortLabel: text("profile.achievement100MoviesShort", "100 Movies"),
        fullLabel: text("achievements.watch100", "100 Movies Watched"),
        condition: text("profile.achievement100MoviesCondition", "Watch 100 movies"),
        progressLabel: t("profile.achievementProgress100Movies", "{{count}}/100 movies", {
          count: Math.min(moviesWatched, 100),
        }),
        unlocked: moviesWatched >= 100,
        unlockedLabel: getUnlockLabel(movieWatchDates, 100),
      },
      {
        id: "200-ratings",
        icon: <Sparkles className="h-5 w-5 text-muted-foreground" />,
        colorClass: "",
        shortLabel: text("profile.achievement200RatingsShort", "200 Ratings"),
        fullLabel: text("achievements.rate200", "200 Ratings"),
        condition: text("profile.achievement200RatingsCondition", "Rate 200 titles"),
        progressLabel: t("profile.achievementProgress200Ratings", "{{count}}/200 ratings", {
          count: Math.min(ratingsCount, 200),
        }),
        unlocked: ratingsCount >= 200,
        unlockedLabel: getUnlockLabel(ratingDates, 200),
      },
    ],
    [
      getUnlockLabel,
      movieWatchDates,
      moviesWatched,
      ratingDates,
      ratingsCount,
      t,
      text,
    ],
  );

  const countMoviesWatched = useCountUp(moviesWatched, 1100, !!reduceMotion);
  const countRatings = useCountUp(ratingsCount, 1200, !!reduceMotion);
  const countWatchHours = useCountUp(totalWatchHours, 1300, !!reduceMotion);

  const handleCopyProfileLink = async () => {
    const shareTitle = `${userName}'s CineTrekker profile`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: t("profile.shareProfileMessage", "Check out this CineTrekker profile."),
          url: shareProfileLink,
        });
        return;
      }

      await navigator.clipboard.writeText(shareProfileLink);
      setShareCopied(true);
      toast({
        title: t("profile.linkCopiedToClipboard", "Link copied to clipboard!"),
        description: t("profile.profileLinkReady", "Your profile link is ready to share."),

      });
    } catch {
      toast({
        title: t("profile.copyFailed", "Copy failed"),
        description: t("profile.copyFailedDesc", "Could not copy profile link. Please try again."),
        variant: "destructive",
      });
    }
  };

  const openFavoritesPicker = useCallback(
    (type: "movie" | "tv") => {
      setFavoriteSearchType(type);
      setFavoriteSearchQuery("");
      setIsFavoritesPickerOpen(true);
    },
    [],
  );

  const pinFavorite = useCallback(
    (mediaId: number, mediaType: "movie" | "tv", title: string) => {
      const key = `${mediaType}-${mediaId}`;

      setPinnedFavoriteKeys((current) => {
        if (current.includes(key)) return current;
        const next = [...current, key];
        void persistPinnedFavorites(next);
        toast({
          title: t("profile.pinnedToFavorites", "Pinned to favorites"),
          description: t("profile.pinnedToFavoritesDesc", "{{title}} was added to your pinned favorites.", {
            title,
          }),
        });
        setIsFavoritesPickerOpen(false);
        setFavoriteSearchQuery("");
        return next;
      });
    },
    [persistPinnedFavorites, setPinnedFavoriteKeys, t, toast],
  );

  const requestFavoriteRemoval = useCallback(
    (mediaId: number, mediaType: "movie" | "tv", title: string) => {
      setPendingFavoriteRemoval({ mediaId, mediaType, title });
    },
    [],
  );

  const unpinFavorite = useCallback(
    (mediaId: number, mediaType: "movie" | "tv", title: string) => {
      const key = `${mediaType}-${mediaId}`;

      setPinnedFavoriteKeys((current) => {
        if (!current.includes(key)) return current;
        const next = current.filter((entry) => entry !== key);
        void persistPinnedFavorites(next);
        toast({
          title: t("profile.removedFromFavorites", "Removed from favorites"),
          description: t("profile.removedFromFavoritesDesc", "{{title}} was removed from your pinned favorites.", {
            title,
          }),
        });
        return next;
      });
    },
    [persistPinnedFavorites, setPinnedFavoriteKeys, t, toast],
  );

  return (
    <>
      <SEO
        title={t("profile.seoTitle", "My Profile - CineTrekker")}
        description={t("profile.seoDescription", "View your watching statistics and preferences")}
        canonical="https://cinetrekker.vercel.app/profile"
      />
      <motion.div
        className="profile-page page-container ct-page-shell relative mx-auto max-w-6xl overflow-x-hidden px-4 sm:px-6 lg:px-8 pb-24 pt-20 md:pb-12"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Widescreen Cover Backdrop */}
        <div className="absolute inset-x-0 top-0 z-0 h-[200px] md:h-[260px] w-full overflow-hidden border-b border-border">
          {profileCoverBackdrop ? (
            <img
              src={getBackdropUrl(profileCoverBackdrop, "w1280") ?? ""}
              alt="Profile cover backdrop"
              className="h-full w-full object-cover opacity-15"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="h-full w-full bg-muted/40" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background" />
        </div>

        {isLoadingProfile && <PrivateProfileSkeleton />}

        {!isLoadingProfile && (
          <TooltipProvider>
            <div className="relative z-10 mt-10 md:mt-20">
              <motion.section variants={itemVariants} className="mb-8">
                <ProfileIdentityHero
                  profilePhoto={profilePhoto}
                  isAvatarDragActive={isAvatarDragActive}
                  onAvatarDragActiveChange={setIsAvatarDragActive}
                  profilePhotoInputRef={profilePhotoInputRef}
                  onPhotoFile={handlePhotoFile}
                  onPhotoChange={handlePhotoChange}
                  onPhotoRemove={handlePhotoRemove}
                  text={text}
                  userName={userName}
                  bio={bio}
                  cinephileLevel={cinephileLevel}
                  nextLevelRequirement={nextLevelRequirement}
                  moviesWatched={moviesWatched}
                  levelProgress={levelProgress}
                  countMoviesWatched={countMoviesWatched}
                  countRatings={countRatings}
                  totalWatchDaysHoursMinutes={totalWatchDaysHoursMinutes}
                  achievementMilestones={achievementMilestones}
                  userId={user?.id}
                  isEditMode={isEditMode}
                  isInactive={isProfileInactive}
                />
              </motion.section>

              <motion.section variants={itemVariants} className="mb-8">
                <Tabs
                  value={activeProfileTab}
                  onValueChange={(value) => {
                    const nextTab = value as "overview" | "favorites" | "taste" | "edit";
                    setActiveProfileTab(nextTab);
                    setIsEditMode(nextTab === "edit");
                  }}
                >
                  <TabsList className="profile-tabs h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border border-border/70 bg-card/50 p-1 backdrop-blur-md scrollbar-none">
                    <TabsTrigger value="overview" className="shrink-0 rounded-lg px-3.5 py-1.5 gap-2 text-xs sm:text-sm font-medium transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm">
                      <BarChart3 className="h-3.5 w-3.5" />
                      {text("profile.overview", "Overview")}
                    </TabsTrigger>
                    <TabsTrigger value="favorites" className="shrink-0 rounded-lg px-3.5 py-1.5 gap-2 text-xs sm:text-sm font-medium transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm">
                      <Star className="h-3.5 w-3.5" />
                      {text("profile.favorites", "Favorites")}
                    </TabsTrigger>
                    <TabsTrigger value="taste" className="shrink-0 rounded-lg px-3.5 py-1.5 gap-2 text-xs sm:text-sm font-medium transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm">
                      <Sparkles className="h-3.5 w-3.5" />
                      {text("profile.tasteAndStats", "Taste & Stats")}
                    </TabsTrigger>
                    <TabsTrigger value="edit" className="shrink-0 rounded-lg px-3.5 py-1.5 gap-2 text-xs sm:text-sm font-medium transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm">
                      <User className="h-3.5 w-3.5" />
                      {text("profile.editProfile", "Edit Profile")}
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </motion.section>

              <div className="space-y-8">
                <div className="space-y-8">
                  {activeProfileTab === "edit" ? (
                  <ProfileDetailsSection
                    text={text}
                    itemVariants={itemVariants}
                    isEditMode={isEditMode}
                    onStartEditing={() => setIsEditMode(true)}
                    displayName={displayName}
                    onDisplayNameChange={setDisplayName}
                    userAge={userAge}
                    ageInput={ageInput}
                    onAgeInputChange={handleAgeInputChange}
                    dobError={dobError}
                    bio={bio}
                    onBioChange={setBio}
                    profileCompletion={profileCompletion}
                    isSaving={isSaving}
                    onSave={handleSaveProfile}
                    onCancel={handleCancelChanges}
                  />
                  ) : null}

                  {shouldShowProfileSection("overview") ? (
                    <ProfileOverviewStats
                      text={text}
                      itemVariants={itemVariants}
                      isProfileInactive={isProfileInactive}
                      onOpenTasteTab={() => setActiveProfileTab("taste")}
                      watched={watched}
                      watchlist={watchlist}
                      countMoviesWatched={countMoviesWatched}
                      watchedThisMonth={watchedThisMonth}
                      countRatings={countRatings}
                      latestRatedDateLabel={latestRatedDateLabel}
                      totalWatchDaysHoursMinutes={totalWatchDaysHoursMinutes}
                      averageMovieHours={averageMovieHours}
                      cinephilePersona={cinephilePersona}
                      viewingState={viewingState}
                      nextAchievementMilestone={nextAchievementMilestone}
                      moviesWatched={moviesWatched}
                      recentViewingSummary={recentViewingSummary}
                    />
                  ) : null}

                  {shouldShowProfileSection("overview") && topPicks.length > 0 ? (
                  <ProfileTopPicks
                    text={text}
                    itemVariants={itemVariants}
                    topPicks={topPicks}
                    onOpenFavoritesTab={() => setActiveProfileTab("favorites")}
                  />
                  ) : null}

                  {shouldShowProfileSection("overview") && recentlyWatched.length > 0 ? (
                  <ProfileRecentActivity
                    text={text}
                    itemVariants={itemVariants}
                    recentlyWatched={recentlyWatched}
                    previewMap={previewMap}
                    watchedInsights={watchedInsights}
                    isLoadingPreviews={isLoadingPreviews}
                    watchedThisMonth={watchedThisMonth}
                  />
                  ) : null}

                  {shouldShowProfileSection("taste") ? (
                  <motion.section variants={itemVariants}>
                    <div className="mb-4 space-y-1">
                      <h2 className="flex items-center gap-2 text-xl font-bold">
                        <Sparkles className="h-5 w-5 text-primary" />
                        {t("profile.actorMatches")}
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        {text(
                          "profile.actorMatchesIntro",
                          "Discover performers whose age range and genre footprint line up with the movies you rate most.",
                        )}
                      </p>
                    </div>
                    <Suspense
                      fallback={
                        <div className="grid grid-cols-1 gap-3">
                          {[...Array(4)].map((_, index) => (
                            <div
                              key={index}
                              className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-3"
                            >
                              <div className="flex gap-3">
                                <div className="h-32 w-24 rounded-md skeleton-shimmer" />
                                <div className="flex-1 space-y-2">
                                  <div className="h-4 w-1/2 rounded skeleton-shimmer" />
                                  <div className="h-3 w-1/3 rounded skeleton-shimmer" />
                                  <div className="h-3 w-2/3 rounded skeleton-shimmer" />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      }
                    >
                      <ActorMatchesSection
                        dateOfBirth={dateOfBirth}
                        userAge={userAge}
                        language={i18n.language}
                        hasPreferences={favoriteGenres.length > 0}
                        ratingsCount={ratingsCount}
                        favoriteGenres={favoriteGenres}
                      />
                    </Suspense>
                  </motion.section>
                  ) : null}
                </div>

                <div className="space-y-8">
                  {shouldShowProfileSection("favorites") ? (
                  <ProfileFavoritesCarousel
                    itemVariants={itemVariants}
                    icon={<Film className="h-4 w-4 text-muted-foreground" />}
                    title={text("profile.favoriteMovies", "Favorite Movies")}
                    pinnedLabel={t("profile.moviesPinned", {
                      count: pinnedMovieCount,
                      defaultValue: "{{count}} movie pinned",
                      defaultValue_plural: "{{count}} movies pinned",
                    })}
                    emptyTitle={text("profile.startEssentialsShelf", "Start your essentials shelf")}
                    emptyDescription={text(
                      "profile.startEssentialsShelfDesc",
                      "Pin your first favorite films and keep building the shelf as long as you want.",
                    )}
                    addLabel={text("profile.addMovie", "Add a movie")}
                    browseLabel={text("profile.browseFilms", "Browse films")}
                    addTileLabel={text("profile.addMovieShort", "Add Movie")}
                    previousLabel={text("profile.previousFavoriteMovies", "Previous favorite movies")}
                    nextLabel={text("profile.nextFavoriteMovies", "Next favorite movies")}
                    getPageLabel={(pageNumber) => t("profile.goToFavoriteMoviesPage", "Go to favorite movies page {{index}}", { index: pageNumber })}
                    itemKeyPrefix="favorite-"
                    pageKeyPrefix="favorite-movies-page-"
                    entries={favoriteMovies}
                    carouselRef={favoriteMoviesCarouselRef}
                    carouselState={favoriteMoviesCarouselState}
                    onScroll={scrollFavoriteCarousel}
                    onOpenPicker={() => openFavoritesPicker("movie")}
                    onRequestRemoval={requestFavoriteRemoval}
                  />
                  ) : null}

                  {shouldShowProfileSection("favorites") ? (
                  <ProfileFavoritesCarousel
                    itemVariants={itemVariants}
                    sectionId="favorite-series"
                    icon={<Sparkles className="h-4 w-4 text-muted-foreground" />}
                    title={text("profile.favoriteSeries", "Favorite Series")}
                    pinnedLabel={t("profile.seriesPinned", {
                      count: pinnedSeriesCount,
                      defaultValue: "{{count}} series pinned",
                    })}
                    emptyTitle={text("profile.spotlightShows", "Spotlight the shows you always recommend")}
                    emptyDescription={text(
                      "profile.spotlightShowsDesc",
                      "Pin the shows you always recommend and keep the row growing over time.",
                    )}
                    addLabel={text("profile.addSeries", "Add a series")}
                    browseLabel={text("profile.browseShows", "Browse shows")}
                    addTileLabel={text("profile.addSeriesShort", "Add Series")}
                    addTileClassName="w-[132px] flex-shrink-0 snap-start sm:w-[180px] md:w-[200px] lg:w-[220px] xl:w-[240px]"
                    previousLabel={text("profile.previousFavoriteSeries", "Previous favorite series")}
                    nextLabel={text("profile.nextFavoriteSeries", "Next favorite series")}
                    getPageLabel={(pageNumber) => t("profile.goToFavoriteSeriesPage", "Go to favorite series page {{index}}", { index: pageNumber })}
                    itemKeyPrefix="favorite-series-"
                    pageKeyPrefix="favorite-series-page-"
                    entries={favoriteSeries}
                    carouselRef={favoriteSeriesCarouselRef}
                    carouselState={favoriteSeriesCarouselState}
                    onScroll={scrollFavoriteCarousel}
                    onOpenPicker={() => openFavoritesPicker("tv")}
                    onRequestRemoval={requestFavoriteRemoval}
                  />
                  ) : null}

                  <ProfileFavoriteRemovalDialog
                    pendingRemoval={pendingFavoriteRemoval}
                    onClose={() => setPendingFavoriteRemoval(null)}
                    onConfirm={unpinFavorite}
                    text={text}
                  />

                  <ProfileFavoritesPickerDialog
                    open={isFavoritesPickerOpen}
                    onOpenChange={(open) => {
                      setIsFavoritesPickerOpen(open);
                      if (!open) {
                        setFavoriteSearchQuery("");
                      }
                    }}
                    favoriteSearchQuery={favoriteSearchQuery}
                    onSearchQueryChange={(value) => setFavoriteSearchQuery(value)}
                    favoriteSearchTerm={favoriteSearchTerm}
                    favoriteSearchType={favoriteSearchType}
                    favoriteSearchResults={favoriteSearchResults}
                    isSearchingFavorites={isSearchingFavorites}
                    pinnedFavoriteKeys={pinnedFavoriteKeys}
                    onPin={pinFavorite}
                    onRequestRemoval={requestFavoriteRemoval}
                    text={text}
                  />

                  {shouldShowProfileSection("taste") ? (
                    <ProfileTasteBreakdown
                      text={text}
                      itemVariants={itemVariants}
                      favoriteGenres={favoriteGenres}
                      genres={genres}
                      genreWatchCounts={genreWatchCounts}
                      onToggleGenre={toggleGenre}
                      topDecade={topDecade}
                      decadeDistribution={decadeDistribution}
                      mostUsedRating={mostUsedRating}
                      ratingDistribution={ratingDistribution}
                      maxRatingCount={maxRatingCount}
                      ratingsCount={ratingsCount}
                      topDirectors={topDirectors}
                      topCast={topCast}
                    />
                  ) : null}
                </div>
              </div>

            </div>

            <StickySaveBar
              isVisible={hasUnsavedChanges && !isEditMode}
              isSaving={isSaving}
              onSave={handleSaveProfile}
              onCancel={handleCancelChanges}
              saveLabel={text("settings.saveChanges", "Save Changes")}
              cancelLabel={text("common.cancel", "Cancel")}
            />
          </TooltipProvider>
        )}
      </motion.div>
    </>
  );
}
