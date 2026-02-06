/**
 * ContextMenu - 右键上下文菜单组件
 * 提供打开文件和打开所在目录功能
 */
import { invoke } from "@tauri-apps/api/core";
import { useEffect, useRef, useState } from "react";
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
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: state.x, y: state.y });

  // 计算菜单位置，防止超出窗口边界
  useEffect(() => {
    if (state.visible && menuRef.current) {
      const menu = menuRef.current;
      const menuRect = menu.getBoundingClientRect();
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight;

      let newX = state.x;
      let newY = state.y;

      // 右边界检测
      if (state.x + menuRect.width > windowWidth - 8) {
        newX = windowWidth - menuRect.width - 8;
      }
      // 下边界检测
      if (state.y + menuRect.height > windowHeight - 8) {
        newY = windowHeight - menuRect.height - 8;
      }
      // 左边界检测
      if (newX < 8) {
        newX = 8;
      }
      // 上边界检测
      if (newY < 8) {
        newY = 8;
      }

      setPosition({ x: newX, y: newY });
    }
  }, [state.visible, state.x, state.y]);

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
      ref={menuRef}
      className="context-menu"
      style={{ left: position.x, top: position.y }}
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
