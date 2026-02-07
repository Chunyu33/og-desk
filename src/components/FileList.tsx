/**
 * FileList - 文件列表组件
 * 显示已归档的文件，支持单击打开、右键菜单
 */
import { invoke } from "@tauri-apps/api/core";

// 归档文件类型定义
export interface ArchivedFile {
  name: string;
  path: string;
  category: string;
  date_folder: string;
}

interface FileListProps {
  files: ArchivedFile[];
  onContextMenu: (e: React.MouseEvent, file: ArchivedFile) => void;
  onFileNotFound?: () => void;
}

/**
 * 根据文件分类返回对应图标
 */
function getCategoryIcon(category: string): string {
  switch (category) {
    case "Documents":
      return "📄";
    case "Images":
      return "🖼️";
    case "Videos":
      return "🎬";
    case "Archives":
      return "📦";
    default:
      return "📁";
  }
}

export function FileList({ files, onContextMenu, onFileNotFound }: FileListProps) {
  // 单击打开文件
  const handleClick = async (file: ArchivedFile) => {
    try {
      await invoke("open_file", { filePath: file.path });
    } catch (error: unknown) {
      const errorMsg = String(error);
      // 文件不存在时刷新列表
      if (errorMsg.includes("不存在") || errorMsg.includes("not found")) {
        onFileNotFound?.();
      }
      console.error("打开文件失败:", error);
    }
  };

  if (files.length === 0) {
    return <p className="empty-hint">暂无归档文件</p>;
  }

  return (
    <div className="files-list">
      {files.map((file, index) => (
        <div
          key={`${file.path}-${index}`}
          className="file-item"
          onClick={() => handleClick(file)}
          onContextMenu={(e) => onContextMenu(e, file)}
          title={file.path}
        >
          <span className="file-icon">{getCategoryIcon(file.category)}</span>
          <span className="file-name">{file.name}</span>
          <span className="file-date">{file.date_folder}</span>
        </div>
      ))}
    </div>
  );
}
