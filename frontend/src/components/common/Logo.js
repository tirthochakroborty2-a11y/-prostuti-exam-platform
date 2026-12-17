import Link from "next/link";

export default function Logo({ size = "md" }) {
  const textSize = size === "sm" ? "text-lg" : "text-xl";
  const boxSize = size === "sm" ? "w-8 h-8 text-base" : "w-9 h-9 text-lg";
  return (
    <Link href="/home" className="flex items-center gap-2 select-none">
      <div className={`${boxSize} rounded-xl bg-gradient-to-br from-primary to-secondary text-white font-bold flex items-center justify-center shadow-card`}>
        P
      </div>
      <span className={`${textSize} font-bold text-textprimary dark:text-darktext`}>
        Pro<span className="text-primary">stuti</span>
      </span>
    </Link>
  );
}
