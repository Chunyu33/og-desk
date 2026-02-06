/**
 * FilterBar - 搜索和分类筛选栏组件
 * 包含搜索输入框和分类标签按钮
 */

// 分类常量定义
export const CATEGORIES = ["All", "Documents", "Images", "Videos", "Archives"] as const;
export type Category = typeof CATEGORIES[number];

// 分类中文映射
const CATEGORY_LABELS: Record<Category, string> = {
  All: "全部",
  Documents: "文档",
  Images: "图片",
  Videos: "视频",
  Archives: "压缩包",
};

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: Category;
  onCategoryChange: (category: Category) => void;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
}: FilterBarProps) {
  return (
    <div className="filter-bar">
      {/* 搜索输入框 */}
      <input
        type="text"
        className="search-input"
        placeholder="搜索文件..."
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      
      {/* 分类标签 */}
      <div className="category-tabs">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`category-tab ${selectedCategory === cat ? "active" : ""}`}
            onClick={() => onCategoryChange(cat)}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>
    </div>
  );
}
