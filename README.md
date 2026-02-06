# ogDesk

一款轻量级桌面文件整理工具，帮助你快速归档和管理桌面文件。

![ogDesk](https://img.shields.io/badge/version-1.0.0-green)
![Tauri](https://img.shields.io/badge/Tauri-2.0-blue)
![React](https://img.shields.io/badge/React-18-61dafb)

## 功能特性

- **拖放整理** - 将文件拖入窗口，自动按类型和日期归档
- **智能分类** - 根据文件扩展名自动分类到 Documents、Images、Videos、Archives
- **日期归档** - 按年月（YYYY-MM）自动创建子文件夹
- **快速访问** - 单击打开文件，右键打开所在目录
- **搜索筛选** - 支持文件名搜索和分类筛选
- **桌面组件** - 透明无边框窗口，始终置顶，可自由拖动位置
- **系统托盘** - 最小化到托盘，右键菜单控制

## 技术栈

- **前端**: React + TypeScript + Tailwind CSS
- **后端**: Rust + Tauri 2
- **构建**: Vite

## 项目结构

```
ogDesk/
├── src/                          # React 前端
│   ├── components/               # UI 组件
│   │   ├── DropZoneHeader.tsx    # 拖放区域头部
│   │   ├── FilterBar.tsx         # 搜索和分类筛选
│   │   ├── FileList.tsx          # 文件列表
│   │   └── ContextMenu.tsx       # 右键菜单
│   ├── App.tsx                   # 主应用组件
│   └── App.css                   # 样式表
├── src-tauri/                    # Rust 后端
│   ├── src/lib.rs                # 核心逻辑
│   ├── capabilities/             # 权限配置
│   └── tauri.conf.json           # Tauri 配置
└── package.json
```

## 金库目录结构

文件归档到用户文档目录下的 `ogDesk_Vault` 文件夹：

```
Documents/
└── ogDesk_Vault/
    ├── Documents/
    │   └── 2026-02/
    │       └── report.docx
    ├── Images/
    │   └── 2026-02/
    │       └── photo.jpg
    ├── Videos/
    │   └── 2026-02/
    │       └── video.mp4
    └── Archives/
        └── 2026-02/
            └── backup.zip
```

## 开发

### 环境要求

- Node.js 18+
- Rust 1.70+
- Tauri CLI

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run tauri dev
```

### 构建发布

```bash
npm run tauri build
```

## 使用说明

1. **启动应用** - 窗口出现在屏幕左上角
2. **拖动窗口** - 按住顶部区域拖动调整位置
3. **整理文件** - 将文件拖入窗口即可自动归档
4. **查看文件** - 单击文件名打开，右键查看更多选项
5. **搜索筛选** - 使用搜索框或分类标签过滤文件
6. **托盘控制** - 右键托盘图标可显示/隐藏窗口或退出

## 支持的文件类型

| 分类 | 扩展名 |
|------|--------|
| Documents | doc, docx, pdf, txt, rtf, xls, xlsx, ppt, pptx, csv, md, json, xml, html |
| Images | jpg, jpeg, png, gif, bmp, webp, svg, psd, ai, raw, heic |
| Videos | mp4, avi, mkv, mov, wmv, flv, webm, mpeg |
| Archives | zip, rar, 7z, tar, gz, iso |

## 许可证

MIT License
