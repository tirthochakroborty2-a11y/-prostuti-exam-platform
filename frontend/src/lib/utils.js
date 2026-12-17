export function cn(...classes) { return classes.filter(Boolean).join(" "); }
export function formatDate(date, locale = "bn-BD") {
  if (!date) return "-";
  return new Date(date).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
}
export function formatDateTime(date, locale = "bn-BD") {
  if (!date) return "-";
  return new Date(date).toLocaleString(locale, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
export function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return "০ সেকেন্ড";
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = seconds % 60;
  const pad = (n) => String(n).padStart(2, "0");
  if (h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}
export function toBanglaNumber(num) {
  const bn = ["০","১","২","৩","৪","৫","৬","৭","৮","৯"];
  return String(num).replace(/[0-9]/g, (d) => bn[d]);
}
export function getErrorMessage(error) {
  return error?.response?.data?.message || error?.message || "কিছু একটা ভুল হয়েছে";
}
