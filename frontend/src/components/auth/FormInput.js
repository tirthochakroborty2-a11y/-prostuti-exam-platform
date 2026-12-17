"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function FormInput({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  error,
  name,
  required = true,
  autoComplete,
  icon: Icon,
}) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword ? (show ? "text" : "password") : type;

  return (
    <div className="mb-3.5">
      {label && (
        <label className="block text-[13px] font-bold text-slate-700 dark:text-slate-300 mb-1.5 ml-0.5">
          {label}
        </label>
      )}
      <div
        className={`h-[50px] rounded-[15px] border-[1.5px] bg-slate-50 dark:bg-slate-800 flex items-center overflow-hidden transition-all duration-200 focus-within:bg-white dark:focus-within:bg-slate-700 focus-within:border-primary focus-within:shadow-[0_0_0_4px_rgba(79,70,229,0.14)] focus-within:-translate-y-[1px] ${
          error ? "border-danger/60" : "border-slate-200 dark:border-slate-700"
        }`}
      >
        {Icon && (
          <div className="w-[46px] min-w-[46px] h-full flex items-center justify-center text-primary text-[16px] border-r border-slate-100 dark:border-slate-700">
            <Icon size={16} />
          </div>
        )}
        <input
          type={inputType}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          className="flex-1 min-w-0 h-full border-0 bg-transparent text-[13.5px] font-semibold text-textprimary dark:text-darktext px-3 outline-none placeholder:text-slate-400 placeholder:font-medium"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="w-[42px] h-full flex items-center justify-center text-slate-400 hover:text-primary transition"
            tabIndex={-1}
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {error && (
        <p className="text-[11px] text-danger mt-1 font-medium flex items-center gap-1">
          <span>⚠</span> {error}
        </p>
      )}
    </div>
  );
}
