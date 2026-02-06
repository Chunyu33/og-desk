/**
 * ContextMenu - 右键上下文菜单组件
 * 提供打开文件和打开所在目录功能
 */
import { invoke } from "@tauri-apps/api/core";
import type { ArchivedFile } from "./FileList";

export interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  file: ArchivedFile | null;
}

interface ContextMenuProps {
  state: ContextMenuState;
  onClose: () => void;
}

export function ContextMenu({ state, onClose }: ContextMenuProps) {
  if (!state.visible || !state.file) {
    return null;
  }

  // 打开文件
  const handleOpenFile = async () => {
    try {
      await invoke("open_file", { filePath: state.file!.path });
    } catch (error) {
      console.error("打开文件失败:", error);
    }
    onClose();
  };

  // 打开文件所在目录
  const handleOpenLocation = async () => {
    try {
      await invoke("open_file_location", { filePath: state.file!.path });
    } catch (error) {
      console.error("打开文件位置失败:", error);
    }
    onClose();
  };

  return (
    <div
      className="context-menu"
      style={{ left: state.x, top: state.y }}
    >
      <div className="context-menu-item" onClick={handleOpenFile}>
        打开文件
      </div>
      <div className="context-menu-item" onClick={handleOpenLocation}>
        打开所在目录
      </div>
    </div>
  );
}
