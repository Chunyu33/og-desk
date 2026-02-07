/**
 * ogDesk - 桌面文件整理应用
 * 主应用组件，负责整体布局和状态管理
 */
import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import {
  DropZoneHeader,
  FilterBar,
  FileList,
  ContextMenu,
  getDateRange,
} from "./components";
import type { ArchivedFile, Category, ContextMenuState, DatePreset } from "./components";
import "./App.css";

// 整理结果类型
interface OrganizeResult {
  success: boolean;
  source_path: string;
  target_path: string;
  message: string;
}

// Tauri 拖放事件载荷类型
interface DragDropPayload {
  paths: string[];
  position: { x: number; y: number };
}

// 设置类型
interface Settings {
  opacity: number;
  width: number;
  height: number;
  always_on_top: boolean;
}

function App() {
  // ========== 状态定义 ==========
  const [files, setFiles] = useState<ArchivedFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category>("All");
  const [dateFilter, setDateFilter] = useState<DatePreset>("all");
  const [opacity, setOpacity] = useState(0.88);
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(true);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    file: null,
  });

  // ========== 计算属性 ==========
  // 根据搜索、分类和日期过滤文件列表
  const filteredFiles = files.filter((file) => {
    const matchesSearch = file.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || file.category === selectedCategory;
    
    // 日期筛选 - 使用 date_folder 字段 (格式: "2026-02")
    let matchesDate = true;
    if (dateFilter !== "all" && file.date_folder) {
      const { start } = getDateRange(dateFilter);
      if (start) {
        // 将 date_folder (如 "2026-02") 转换为该月第一天
        const [year, month] = file.date_folder.split("-").map(Number);
        const fileDate = new Date(year, month - 1, 1);
        matchesDate = fileDate >= start;
      }
    }
    
    return matchesSearch && matchesCategory && matchesDate;
  });

  // ========== 数据加载 ==========
  // 从后端加载已归档文件列表
  const loadArchivedFiles = useCallback(async () => {
    try {
      const archivedFiles = await invoke<ArchivedFile[]>("get_archived_files");
      setFiles(archivedFiles);
    } catch (error) {
      console.error("加载归档文件失败:", error);
    }
  }, []);

  // 初始加载
  useEffect(() => {
    loadArchivedFiles();
    // 加载初始设置
    invoke<Settings>("get_settings").then((settings) => {
      setOpacity(settings.opacity);
      setIsAlwaysOnTop(settings.always_on_top);
    }).catch(console.error);
  }, [loadArchivedFiles]);

  // 监听设置变化事件
  useEffect(() => {
    const setupSettingsListener = async () => {
      const unlisten = await listen<Settings>("settings-changed", (event) => {
        setOpacity(event.payload.opacity);
        setIsAlwaysOnTop(event.payload.always_on_top);
      });
      return unlisten;
    };
    
    const unlistenPromise = setupSettingsListener();
    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  // 切换窗口置顶状态
  const toggleAlwaysOnTop = async () => {
    const newValue = !isAlwaysOnTop;
    try {
      await invoke("update_settings", { alwaysOnTop: newValue });
      setIsAlwaysOnTop(newValue);
    } catch (error) {
      console.error("切换置顶状态失败:", error);
    }
  };

  // ========== 事件监听 ==========
  // 点击任意位置关闭右键菜单
  useEffect(() => {
    const handleClick = () => {
      setContextMenu((prev) => ({ ...prev, visible: false }));
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  // 监听 Tauri 原生拖放事件
  useEffect(() => {
    const setupDragListeners = async () => {
      // 文件拖入窗口
      const unlistenEnter = await listen("tauri://drag-enter", () => {
        setIsDragOver(true);
      });

      // 文件离开窗口
      const unlistenLeave = await listen("tauri://drag-leave", () => {
        setIsDragOver(false);
      });

      // 文件放下 - 执行整理
      const unlistenDrop = await listen<DragDropPayload>("tauri://drag-drop", async (event) => {
        setIsDragOver(false);
        const paths = event.payload.paths;
        
        for (const filePath of paths) {
          try {
            const result = await invoke<OrganizeResult>("organize_file", { filePath });
            if (result.success) {
              // 成功时触发闪烁动画
              setIsFlashing(true);
              setTimeout(() => setIsFlashing(false), 500);
            }
          } catch (error) {
            console.error("整理文件失败:", error);
          }
        }
        // 刷新文件列表
        await loadArchivedFiles();
      });

      return () => {
        unlistenEnter();
        unlistenLeave();
        unlistenDrop();
      };
    };

    const cleanup = setupDragListeners();
    return () => {
      cleanup.then((fn) => fn && fn());
    };
  }, [loadArchivedFiles]);

  // ========== 事件处理 ==========
  // 阻止默认拖放行为
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  // 右键菜单
  const handleContextMenu = (e: React.MouseEvent, file: ArchivedFile) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      file,
    });
  };

  const closeContextMenu = () => {
    setContextMenu((prev) => ({ ...prev, visible: false }));
  };

  // ========== 渲染 ==========
  // 动态计算背景透明度样式
  const dropZoneStyle = {
    backgroundColor: `rgba(18, 24, 20, ${opacity})`,
  };

  return (
    <main className="app-container">
      <div
        className={`drop-zone ${isDragOver ? "drag-over" : ""} ${isFlashing ? "flash" : ""}`}
        style={dropZoneStyle}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {/* 头部拖拽区域 - 支持拖动窗口和置顶切换 */}
        <DropZoneHeader 
          isDragOver={isDragOver} 
          isAlwaysOnTop={isAlwaysOnTop}
          onToggleAlwaysOnTop={toggleAlwaysOnTop}
        />

        {/* 搜索和分类筛选栏 */}
        <FilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          dateFilter={dateFilter}
          onDateFilterChange={setDateFilter}
        />

        {/* 文件列表 */}
        <div className="files-container">
          {filteredFiles.length === 0 ? (
            <p className="empty-hint">
              {files.length === 0 ? "暂无归档文件" : "无匹配结果"}
            </p>
          ) : (
            <FileList 
              files={filteredFiles} 
              onContextMenu={handleContextMenu} 
              onFileNotFound={loadArchivedFiles}
            />
          )}
        </div>
      </div>

      {/* 右键上下文菜单 */}
      <ContextMenu state={contextMenu} onClose={closeContextMenu} />
    </main>
  );
}

export default App;
