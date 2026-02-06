import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { invoke } from "@tauri-apps/api/core";
import "./settings.css";

interface Settings {
  opacity: number;
  width: number;
  height: number;
  always_on_top: boolean;
}

function SettingsApp() {
  const [settings, setSettings] = useState<Settings>({
    opacity: 0.88,
    width: 320,
    height: 450,
    always_on_top: true,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const result = await invoke<Settings>("get_settings");
      setSettings(result);
    } catch (error) {
      console.error("加载设置失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (key: keyof Settings, value: number | boolean) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);

    try {
      await invoke("update_settings", {
        opacity: key === "opacity" ? value : undefined,
        width: key === "width" ? value : undefined,
        height: key === "height" ? value : undefined,
        alwaysOnTop: key === "always_on_top" ? value : undefined,
      });
    } catch (error) {
      console.error("更新设置失败:", error);
    }
  };

  if (loading) {
    return <div className="settings-loading">加载中...</div>;
  }

  return (
    <div className="settings-container">
      {/* <h1 className="settings-title">ogDesk 设置</h1> */}

      <div className="settings-section">
        <h2 className="section-title">窗口外观</h2>

        <div className="setting-item">
          <div className="setting-header">
            <label>透明度</label>
            <span className="setting-value">{Math.round(settings.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min="30"
            max="100"
            value={settings.opacity * 100}
            onChange={(e) => updateSetting("opacity", Number(e.target.value) / 100)}
            className="setting-slider"
          />
          <div className="slider-labels">
            <span>30%</span>
            <span>100%</span>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h2 className="section-title">窗口行为</h2>

        <div className="setting-item toggle-item">
          <div className="setting-header">
            <label>窗口置顶</label>
            <span className="setting-hint">保持窗口在其他窗口之上</span>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={settings.always_on_top}
              onChange={(e) => updateSetting("always_on_top", e.target.checked)}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>
      </div>

      <div className="settings-section">
        <h2 className="section-title">窗口尺寸</h2>

        <div className="setting-item">
          <div className="setting-header">
            <label>宽度</label>
            <span className="setting-value">{settings.width}px</span>
          </div>
          <input
            type="range"
            min="200"
            max="800"
            step="10"
            value={settings.width}
            onChange={(e) => updateSetting("width", Number(e.target.value))}
            className="setting-slider"
          />
          <div className="slider-labels">
            <span>200px</span>
            <span>800px</span>
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-header">
            <label>高度</label>
            <span className="setting-value">{settings.height}px</span>
          </div>
          <input
            type="range"
            min="300"
            max="1000"
            step="10"
            value={settings.height}
            onChange={(e) => updateSetting("height", Number(e.target.value))}
            className="setting-slider"
          />
          <div className="slider-labels">
            <span>300px</span>
            <span>1000px</span>
          </div>
        </div>
      </div>

      <div className="settings-footer">
        <p className="footer-hint">设置会自动保存并实时生效</p>
        <p className="footer-copyright">© {new Date().getFullYear()} ogDesk. All rights reserved.</p>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <SettingsApp />
  </React.StrictMode>
);
