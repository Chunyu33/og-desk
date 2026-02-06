/**
 * FilterBar - 搜索和分类筛选栏组件
 * 紧凑布局：搜索框 + 分类下拉 + 日期筛选在一行
 */
import { CustomSelect } from "./CustomSelect";
import { DateFilter } from "./DateFilter";
import type { DatePreset } from "./DateFilter";

// 分类常量定义
export const CATEGORIES = ["All", "Documents", "Images", "Videos", "Archives"] as const;
export type Category = typeof CATEGORIES[number];

// 分类选项配置
const CATEGORY_OPTIONS = [
  { value: "All", label: "全部" },
  { value: "Documents", label: "文档" },
  { value: "Images", label: "图片" },
  { value: "Videos", label: "视频" },
  { value: "Archives", label: "压缩包" },
];

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: Category;
  onCategoryChange: (category: Category) => void;
  dateFilter: DatePreset;
  onDateFilterChange: (value: DatePreset) => void;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  dateFilter,
  onDateFilterChange,
}: FilterBarProps) {
  return (
    <div className="filter-bar">
      {/* 搜索输入框 */}
      <input
        type="text"
        className="search-input"
        placeholder="搜索..."
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      
      {/* 自定义分类下拉选择 */}
      <CustomSelect
        options={CATEGORY_OPTIONS}
        value={selectedCategory}
        onChange={(value) => onCategoryChange(value as Category)}
      />

      {/* 日期筛选器 */}
      <DateFilter value={dateFilter} onChange={onDateFilterChange} />
    </div>
  );
}
