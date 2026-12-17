"use client";
import { useEffect } from "react";
import { X } from "lucide-react";

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  size = "md",
  closeOnBackdrop = true,
}) {
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    function esc(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", esc);
    };
  }, [open, onClose]);

  if (!open) return null;

  const sizeClass =
    size === "sm" ? "max-w-sm" :
    size === "lg" ? "max-w-lg" :
    size === "xl" ? "max-w-xl" :
    "max-w-md";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-[fadeIn_.15s_ease]"
        onClick={() => closeOnBackdrop && onClose?.()}
      />
      <div
        className={`relative w-full ${sizeClass} bg-white dark:bg-darksurface rounded-[24px] shadow-2xl border border-slate-100 dark:border-slate-700 overflow-hidden animate-[modalIn_.25s_cubic-bezier(0.34,1.56,0.64,1)]`}
      >
        {icon && (
          <div className="pt-6 flex justify-center">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white shadow-lg shadow-primary/30">
              {icon}
            </div>
          </div>
        )}

        {(title || subtitle) && (
          <div className="px-6 pt-5 pb-2 text-center">
            {title && (
              <h3 className="text-xl font-bold text-textprimary dark:text-darktext leading-tight">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-sm text-textsecondary mt-1.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        )}

        {!title && !subtitle && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-textsecondary hover:bg-slate-200 dark:hover:bg-slate-600 transition"
          >
            <X size={16} />
          </button>
        )}

        <div className="px-6 py-5">{children}</div>

        {footer && (
          <div className="px-6 pb-6 pt-2">{footer}</div>
        )}

        {title && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-textsecondary hover:bg-slate-200 dark:hover:bg-slate-600 transition"
          >
            <X size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
