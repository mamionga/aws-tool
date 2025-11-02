import { app, BrowserWindow, ipcMain, Menu } from "electron";
import * as path from "node:path";
import { registerIpc } from "./main/ipc";

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 800,
    backgroundColor: "#0f172a",
    frame: false,
    autoHideMenuBar: true,
    useContentSize: true,
    movable: true,
    resizable: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // remove menu completely (disables Alt reveal too)
  Menu.setApplicationMenu(null);

  ipcMain.handle("win:toggleMaximize", () => {
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
  });
  ipcMain.handle("win:minimize", () => win.minimize());
  ipcMain.handle("win:close", () => win.close());
  ipcMain.handle("win:isMaximized", () => win.isMaximized());

  win.loadFile(path.join(__dirname, "renderer", "index.html"));
  if (process.env.NODE_ENV !== "production") {
    win.webContents.openDevTools({ mode: "detach" });
  }
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
