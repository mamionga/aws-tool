import type { Api, WinAPI } from "../shared/apiTypes";

declare global {
  interface Window {
    win: WinAPI;
    api: Api;
  }
}
export {};
