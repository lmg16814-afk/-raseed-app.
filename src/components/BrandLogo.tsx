interface BrandLogoProps {
  showSubtitle?: boolean;
}

export function BrandLogo({ showSubtitle = false }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-3 shrink-0 select-none">
      <div className="w-9 h-9 rounded-lg bg-teal-700 dark:bg-teal-600 flex items-center justify-center shadow-xs shrink-0">
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-5 h-5 text-white"
          aria-hidden="true"
        >
          <path
            d="M7 22.5C7 17.5 11.2 15.5 16 15.5C20.8 15.5 25 13.5 25 8.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M21.5 8.5H25V12"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="22.5" r="2.2" fill="currentColor" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
          دَرْبَك
        </span>
        {showSubtitle && (
          <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
            إدارة المصاريف الشخصية
          </span>
        )}
      </div>
    </div>
  );
}
