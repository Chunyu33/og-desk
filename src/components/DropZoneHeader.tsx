/**
 * DropZoneHeader - 拖拽区域头部组件
 * 显示拖入整理图标，支持拖拽移动窗口
 */
import { getCurrentWindow } from "@tauri-apps/api/window";

interface DropZoneHeaderProps {
  isDragOver: boolean;
}

export function DropZoneHeader({ isDragOver }: DropZoneHeaderProps) {
  // 鼠标按下时开始拖拽窗口
  const startDrag = async () => {
    try {
      await getCurrentWindow().startDragging();
    } catch (error) {
      console.error("拖拽窗口失败:", error);
    }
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
    </div>
  );
}
