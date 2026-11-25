import { toast } from "sonner";

/** Design-preview stand-in for API calls. Replaced by real fetches phase by phase. */
export function previewSave(message: string) {
  toast.success(message, { description: "Preview only, not saved yet." });
}
