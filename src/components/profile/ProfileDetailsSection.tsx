import type { ChangeEvent } from "react";
import { motion, type Variants } from "framer-motion";
import { CalendarDays, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { ProfileTextFn } from "./profileTypes";

export interface ProfileDetailsSectionProps {
  text: ProfileTextFn;
  itemVariants: Variants;
  isEditMode: boolean;
  onStartEditing: () => void;
  displayName: string;
  onDisplayNameChange: (value: string) => void;
  userAge: number | null;
  ageInput: string;
  onAgeInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  dobError: string;
  bio: string;
  onBioChange: (value: string) => void;
  profileCompletion: number;
  isSaving: boolean;
  onSave: () => void;
  onCancel: () => void;
}

// Onglet « Modifier le profil » : lecture des informations ou formulaire nom / âge / bio.
export function ProfileDetailsSection({
  text,
  itemVariants,
  isEditMode,
  onStartEditing,
  displayName,
  onDisplayNameChange,
  userAge,
  ageInput,
  onAgeInputChange,
  dobError,
  bio,
  onBioChange,
  profileCompletion,
  isSaving,
  onSave,
  onCancel,
}: ProfileDetailsSectionProps) {
  const { t } = useTranslation();

  return (
    <motion.section
      variants={itemVariants}
      id="profile-details"
      className="mb-2"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <User className="h-5 w-5 text-muted-foreground" />
          {text("profile.profileDetails", "Profile Details")}
        </h2>
      </div>

      <Card className="ct-panel">
        <CardContent className="space-y-6 pt-6">
          {!isEditMode ? (
            <div className="space-y-5">
              {/* Name + Age row */}
              <div className="flex flex-wrap gap-4">
                <div className="min-w-[120px] flex-1 rounded-xl border border-border/50 bg-background/50 px-4 py-3">
                  <p className="mb-0.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    {text("profile.displayName", "Display Name")}
                  </p>
                  <p className="text-base font-semibold text-foreground">
                    {displayName || <span className="italic text-muted-foreground">{text("profile.notSet", "Not set")}</span>}
                  </p>
                </div>
                {userAge !== null && (
                  <div className="min-w-[80px] rounded-xl border border-border/50 bg-background/50 px-4 py-3">
                    <p className="mb-0.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      {text("profile.age", "Age")}
                    </p>
                    <p className="text-base font-semibold text-foreground">{userAge}</p>
                  </div>
                )}
              </div>
              {/* Bio */}
              {bio ? (
                <blockquote className="relative rounded-xl border border-border bg-muted/30 px-5 py-4">
                  <p className="text-sm leading-relaxed text-foreground/90">{bio}</p>
                </blockquote>
              ) : (
                <div className="rounded-lg border border-dashed border-border px-5 py-4 text-center">
                  <p className="text-sm text-muted-foreground italic">
                    {text("profile.noBioYet", "No bio yet. Tell people about your cinematic journey.")}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="mt-3 text-xs"
                    onClick={onStartEditing}
                  >
                    {text("profile.addBio", "Add a bio")}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Profile Completion Indicator */}
              {profileCompletion < 100 && (
                <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-foreground">
                      {text("profile.profileCompletion", "Profile Completion")}
                    </span>
                    <span className="text-muted-foreground font-medium">{Math.round(profileCompletion)}%</span>
                  </div>
                  <Progress
                    value={profileCompletion}
                    className="h-1.5"
                  />
                  <p className="mt-1.5 text-[10px] text-muted-foreground">
                    {text("profile.addPhotoNameBio", "Add a photo, name, age, bio, and select genre preferences to complete your profile.")}
                  </p>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="displayName"
                    className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground"
                  >
                    <User className="h-3.5 w-3.5" />
                    {text("profile.displayName", "Display Name")}
                  </Label>
                  <Input
                    id="displayName"
                    type="text"
                    value={displayName}
                    onChange={(e) => onDisplayNameChange(e.target.value)}
                    placeholder={text(
                      "profile.displayNamePlaceholder",
                      "How should we call you?",
                    )}
                    maxLength={50}
                    className="h-11 border-border bg-background px-4 text-sm"
                  />
                  <p className="text-[10px] text-muted-foreground">{displayName.length}/50</p>
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="ageInput"
                    className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground"
                  >
                    <CalendarDays className="h-3.5 w-3.5" />
                    {text("profile.currentAge", "Current age")}
                  </Label>
                  <Input
                    id="ageInput"
                    type="number"
                    min={13}
                    max={120}
                    step={1}
                    inputMode="numeric"
                    value={ageInput}
                    onChange={onAgeInputChange}
                    placeholder={t("profile.agePlaceholder", "22")}
                    className={cn(
                      "h-11 border-border bg-background px-4 text-sm",
                      dobError && "border-destructive",
                    )}
                  />
                  {dobError ? (
                    <p className="text-xs text-destructive">
                      {dobError}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bio" className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  {text("profile.bio", "Bio")}
                </Label>
                <textarea
                  id="bio"
                  value={bio}
                  onChange={(e) => onBioChange(e.target.value)}
                  placeholder={text(
                    "profile.bioPlaceholder",
                    "Tell us about your cinematic journey...",
                  )}
                  className="min-h-[110px] w-full resize-y rounded-lg border border-border bg-background p-4 text-base md:text-sm"
                  maxLength={500}
                />
                <p className="text-[10px] text-muted-foreground">
                  <span className={cn(bio.length > 450 && "text-destructive font-semibold")}>{bio.length}</span>/500{" "}
                  {text("profile.characters", "characters")}
                </p>
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  onClick={onSave}
                  disabled={isSaving}
                  className="flex-1 rounded-xl sm:flex-none"
                >
                  {isSaving ? (
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      {text("profile.saving", "Saving…")}
                    </span>
                  ) : (
                    t("settings.saveChanges", "Save Changes")
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancel}
                  disabled={isSaving}
                  className="rounded-xl"
                >
                  {t("common.cancel", "Cancel")}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </motion.section>
  );
}
