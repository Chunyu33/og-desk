/**
 * DropZoneHeader - 拖拽区域头部组件
 * 显示拖入整理图标，支持拖拽移动窗口，包含置顶按钮
 */
import { getCurrentWindow } from "@tauri-apps/api/window";

interface DropZoneHeaderProps {
  isDragOver: boolean;
  isAlwaysOnTop: boolean;
  onToggleAlwaysOnTop: () => void;
}

export function DropZoneHeader({ isDragOver, isAlwaysOnTop, onToggleAlwaysOnTop }: DropZoneHeaderProps) {
  // 鼠标按下时开始拖拽窗口
  const startDrag = async () => {
    try {
      await getCurrentWindow().startDragging();
    } catch (error) {
      console.error("拖拽窗口失败:", error);
    }
  };

  // 点击置顶按钮
  const handlePinClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleAlwaysOnTop();
  };

  return (
    <div
      className={`drop-zone-header ${isDragOver ? "drag-over" : ""}`}
      onMouseDown={startDrag}
    >
      <div className="header-content" title="此区域可拖动窗口">
        <svg className="drop-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 2L12 16M12 16L7 11M12 16L17 11" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M4 20H20" strokeLinecap="round"/>
          <rect x="6" y="18" width="12" height="4" rx="1" strokeLinecap="round"/>
        </svg>
        <span className="drop-text">拖放文件到这里整理</span>
      </div>

      {/* 置顶按钮 */}
      <button
        className={`pin-button ${isAlwaysOnTop ? "active" : ""}`}
        onClick={handlePinClick}
        onMouseDown={(e) => e.stopPropagation()}
        title={isAlwaysOnTop ? "取消置顶" : "窗口置顶"}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 2v8M8 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5 12h14" strokeLinecap="round" />
          <path d="M7 12v6a2 2 0 002 2h6a2 2 0 002-2v-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
