/**
 * DateFilter - 日期筛选器组件
 * 提供日期范围筛选功能，支持按文件修改日期筛选
 */
import { useState, useRef, useEffect } from "react";

// 预设日期范围选项
const DATE_PRESETS = [
  { value: "all", label: "全部时间" },
  { value: "today", label: "今天" },
  { value: "week", label: "最近7天" },
  { value: "month", label: "最近30天" },
  { value: "quarter", label: "最近3个月" },
  { value: "year", label: "今年" },
] as const;

export type DatePreset = typeof DATE_PRESETS[number]["value"];

interface DateFilterProps {
  value: DatePreset;
  onChange: (value: DatePreset) => void;
}

export function DateFilter({ value, onChange }: DateFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  // 获取当前选中项的标签
  const selectedLabel = DATE_PRESETS.find((p) => p.value === value)?.label || "全部时间";
  const isFiltering = value !== "all";

  // 点击外部关闭
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (preset: DatePreset) => {
    onChange(preset);
    setIsOpen(false);
  };

  return (
    <div ref={filterRef} className={`date-filter ${isOpen ? "open" : ""}`}>
      {/* 日历图标触发器 */}
      <button
        className={`date-filter-trigger ${isFiltering ? "active" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        title={`日期筛选: ${selectedLabel}`}
      >
        <svg
          className="date-filter-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" strokeLinecap="round" />
          <path d="M3 10h18" strokeLinecap="round" />
          <path d="M8 2v4M16 2v4" strokeLinecap="round" />
          <circle cx="8" cy="15" r="1" fill="currentColor" stroke="none" />
          <circle cx="12" cy="15" r="1" fill="currentColor" stroke="none" />
          <circle cx="16" cy="15" r="1" fill="currentColor" stroke="none" />
        </svg>
        {isFiltering && <span className="date-filter-badge" />}
      </button>

      {/* 下拉面板 */}
      {isOpen && (
        <div className="date-filter-dropdown">
          <div className="date-filter-header">日期筛选</div>
          <div className="date-filter-options">
            {DATE_PRESETS.map((preset) => (
              <div
                key={preset.value}
                className={`date-filter-option ${value === preset.value ? "selected" : ""}`}
                onClick={() => handleSelect(preset.value)}
              >
                {preset.label}
                {value === preset.value && (
                  <svg
                    className="date-filter-check"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M5 12l5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// 工具函数：根据预设获取日期范围
export function getDateRange(preset: DatePreset): { start: Date | null; end: Date | null } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (preset) {
    case "today":
      return { start: today, end: now };
    case "week": {
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      return { start: weekAgo, end: now };
    }
    case "month": {
      const monthAgo = new Date(today);
      monthAgo.setDate(monthAgo.getDate() - 30);
      return { start: monthAgo, end: now };
    }
    case "quarter": {
      const quarterAgo = new Date(today);
      quarterAgo.setMonth(quarterAgo.getMonth() - 3);
      return { start: quarterAgo, end: now };
    }
    case "year": {
      const yearStart = new Date(now.getFullYear(), 0, 1);
      return { start: yearStart, end: now };
    }
    case "all":
    default:
      return { start: null, end: null };
  }
}
