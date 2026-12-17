"use client";
import { Inbox } from "lucide-react";

export default function EmptyState({ icon: Icon, title, description, action }) {
  const I = Icon || Inbox;
  return (
    <div className="bg-white dark:bg-darksurface rounded-card-lg p-10 text-center shadow-card border border-slate-100 dark:border-slate-700">
      <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
        <I size={36} className="text-primary" />
      </div>
      <h3 className="text-lg font-bold text-textprimary dark:text-darktext mb-2">
        {title || "কিছু নেই"}
      </h3>
      {description && (
        <p className="text-sm text-textsecondary max-w-md mx-auto leading-relaxed mb-4">
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
