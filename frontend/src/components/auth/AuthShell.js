"use client";
export default function AuthShell({ title1, title2, subtitle, children, footer, icon }) {
  return (
    <div className="min-h-screen bg-background dark:bg-darkbg relative overflow-hidden">
      <div className="absolute w-[280px] h-[280px] -top-24 -left-24 rounded-full bg-primary/15 blur-3xl pointer-events-none" />
      <div className="absolute w-[300px] h-[300px] -bottom-28 -right-28 rounded-full bg-secondary/15 blur-3xl pointer-events-none" />
      <div className="w-full max-w-[424px] mx-auto relative z-10 px-4 pt-4 pb-6">
        <div className="text-center mb-3">
          <div className="w-[64px] h-[64px] rounded-[20px] bg-gradient-to-br from-white to-primary/10 border-[1.5px] border-primary/25 shadow-[0_14px_28px_-8px_rgba(79,70,229,0.28)] mx-auto mb-2.5 flex items-center justify-center">
            <div className="w-full h-full rounded-[16px] bg-gradient-to-br from-primary to-secondary text-white font-bold text-[22px] flex items-center justify-center">
              {icon || "P"}
            </div>
          </div>
          <h1 className="text-[24px] leading-tight font-extrabold tracking-tight text-textprimary dark:text-darktext mb-1">
            {title1}{" "}
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              {title2}
            </span>
          </h1>
          <p className="text-[12.5px] text-textsecondary font-medium max-w-[340px] mx-auto">
            {subtitle}
          </p>
        </div>
        <div className="w-full bg-white/95 dark:bg-darksurface/95 backdrop-blur-xl rounded-[24px] p-5 shadow-[0_24px_50px_-14px_rgba(15,23,42,0.12)] border-[1.5px] border-white/85 dark:border-slate-700/60">
          {children}
        </div>
        {footer && (
          <div className="text-center mt-3 text-[11.5px] text-textsecondary leading-relaxed">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
