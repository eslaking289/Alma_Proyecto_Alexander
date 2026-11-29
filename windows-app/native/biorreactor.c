#define WIN32_LEAN_AND_MEAN
#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif
#define CINTERFACE
#define COBJMACROS

#include <windows.h>
#include <objbase.h>
#include <shellapi.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <stdio.h>
#include <stdlib.h>

#ifndef _In_
#define _In_
#endif
#ifndef _In_opt_
#define _In_opt_
#endif
#ifndef _Out_
#define _Out_
#endif
#ifndef _Out_opt_
#define _Out_opt_
#endif
#ifndef _Inout_
#define _Inout_
#endif
#ifndef _Outptr_
#define _Outptr_
#endif
#ifndef _Outptr_result_maybenull_
#define _Outptr_result_maybenull_
#endif
#ifndef _COM_Outptr_
#define _COM_Outptr_
#endif
#ifndef _COM_Outptr_opt_
#define _COM_Outptr_opt_
#endif
#ifndef _Ret_maybenull_
#define _Ret_maybenull_
#endif
#ifndef _Ret_notnull_
#define _Ret_notnull_
#endif
#ifndef _Field_size_
#define _Field_size_(x)
#endif

#include "EventToken.h"
#include "WebView2.h"

#define IDI_APPICON    101
#define IDR_APP_HTML   201
#define IDR_WV2_LOADER 202
#define WM_FALLBACK_LAUNCH (WM_APP + 1)

typedef HRESULT (STDAPICALLTYPE *PFN_CreateCoreWebView2EnvironmentWithOptions)(
    PCWSTR browserExecutableFolder,
    PCWSTR userDataFolder,
    ICoreWebView2EnvironmentOptions *environmentOptions,
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *environmentCreatedHandler);

typedef HRESULT (WINAPI *PFN_DwmSetWindowAttribute)(
    HWND hwnd,
    DWORD dwAttribute,
    LPCVOID pvAttribute,
    DWORD cbAttribute);

static HWND g_hwnd = NULL;
static HMODULE g_wv2Module = NULL;
static ICoreWebView2Controller *g_controller = NULL;
static ICoreWebView2 *g_webview = NULL;
static WCHAR g_appDir[MAX_PATH] = {0};
static WCHAR g_htmlPath[MAX_PATH] = {0};
static WCHAR g_loaderPath[MAX_PATH] = {0};
static WCHAR g_userDataDir[MAX_PATH] = {0};
static WCHAR g_htmlUrl[2048] = {0};
static BOOL g_fallbackTriggered = FALSE;

static BOOL FileExistsW(const WCHAR *path) {
  DWORD attr = GetFileAttributesW(path);
  return attr != INVALID_FILE_ATTRIBUTES && !(attr & FILE_ATTRIBUTE_DIRECTORY);
}

static BOOL WriteResourceToFile(WORD resId, const WCHAR *outPath) {
  HRSRC hRes = FindResourceW(NULL, MAKEINTRESOURCEW(resId), RT_RCDATA);
  if (!hRes) return FALSE;
  DWORD size = SizeofResource(NULL, hRes);
  HGLOBAL hData = LoadResource(NULL, hRes);
  if (!hData || size == 0) return FALSE;
  const void *bytes = LockResource(hData);
  if (!bytes) return FALSE;

  WIN32_FILE_ATTRIBUTE_DATA fad;
  if (GetFileAttributesExW(outPath, GetFileExInfoStandard, &fad) &&
      !(fad.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY) &&
      fad.nFileSizeHigh == 0 &&
      fad.nFileSizeLow == size) {
    return TRUE;
  }

  HANDLE hFile = CreateFileW(
      outPath,
      GENERIC_WRITE,
      FILE_SHARE_READ,
      NULL,
      CREATE_ALWAYS,
      FILE_ATTRIBUTE_NORMAL,
      NULL);
  if (hFile == INVALID_HANDLE_VALUE) {
    return FileExistsW(outPath);
  }

  DWORD written = 0;
  BOOL ok = WriteFile(hFile, bytes, size, &written, NULL) && written == size;
  CloseHandle(hFile);
  return ok;
}

static BOOL PrepareAppFiles(void) {
  WCHAR localAppData[MAX_PATH] = {0};
  if (FAILED(SHGetFolderPathW(NULL, CSIDL_LOCAL_APPDATA | CSIDL_FLAG_CREATE, NULL, 0, localAppData))) {
    if (!GetTempPathW(MAX_PATH, localAppData)) return FALSE;
  }

  _snwprintf(g_appDir, MAX_PATH - 1, L"%s\\BiorreactorREDS", localAppData);
  CreateDirectoryW(g_appDir, NULL);

  _snwprintf(g_userDataDir, MAX_PATH - 1, L"%s\\WebView2Data", g_appDir);
  CreateDirectoryW(g_userDataDir, NULL);

  _snwprintf(g_htmlPath, MAX_PATH - 1, L"%s\\Biorreactor_REDS.html", g_appDir);
  _snwprintf(g_loaderPath, MAX_PATH - 1, L"%s\\WebView2Loader.dll", g_appDir);

  if (!WriteResourceToFile(IDR_APP_HTML, g_htmlPath)) return FALSE;
  WriteResourceToFile(IDR_WV2_LOADER, g_loaderPath);

  DWORD urlLen = (DWORD)(sizeof(g_htmlUrl) / sizeof(g_htmlUrl[0]));
  if (FAILED(UrlCreateFromPathW(g_htmlPath, g_htmlUrl, &urlLen, 0))) {
    _snwprintf(g_htmlUrl, urlLen - 1, L"file:///%s", g_htmlPath);
    for (WCHAR *p = g_htmlUrl; *p; p++) {
      if (*p == L'\\') *p = L'/';
    }
  }
  return TRUE;
}

static void LaunchBrowserFallback(void) {
  if (g_fallbackTriggered) return;
  g_fallbackTriggered = TRUE;

  static const WCHAR *candidates[] = {
      L"%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe",
      L"%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe",
      L"%LocalAppData%\\Microsoft\\Edge\\Application\\msedge.exe",
      L"%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe",
      L"%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe",
      L"%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe",
  };

  WCHAR browserPath[MAX_PATH] = {0};
  BOOL found = FALSE;
  for (size_t i = 0; i < sizeof(candidates) / sizeof(candidates[0]); i++) {
    WCHAR expanded[MAX_PATH] = {0};
    if (ExpandEnvironmentStringsW(candidates[i], expanded, MAX_PATH) > 0 && FileExistsW(expanded)) {
      wcsncpy(browserPath, expanded, MAX_PATH - 1);
      found = TRUE;
      break;
    }
  }

  if (found) {
    WCHAR cmdLine[4096] = {0};
    _snwprintf(
        cmdLine,
        4095,
        L"\"%s\" --app=\"%s\" --user-data-dir=\"%s\\BrowserProfile\" --window-size=1360,900",
        browserPath,
        g_htmlUrl,
        g_appDir);

    STARTUPINFOW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof(si));
    ZeroMemory(&pi, sizeof(pi));
    si.cb = sizeof(si);
    if (CreateProcessW(browserPath, cmdLine, NULL, NULL, FALSE, 0, NULL, g_appDir, &si, &pi)) {
      CloseHandle(pi.hThread);
      CloseHandle(pi.hProcess);
      if (g_hwnd) DestroyWindow(g_hwnd);
      return;
    }
  }

  ShellExecuteW(NULL, L"open", g_htmlPath, NULL, g_appDir, SW_SHOWNORMAL);
  if (g_hwnd) DestroyWindow(g_hwnd);
}

static void ResizeWebView(HWND hwnd) {
  if (!g_controller) return;
  RECT bounds;
  GetClientRect(hwnd, &bounds);
  ICoreWebView2Controller_put_Bounds(g_controller, bounds);
}

/* --- COM Callback: Controller Created --- */
typedef struct ControllerHandler {
  const ICoreWebView2CreateCoreWebView2ControllerCompletedHandlerVtbl *lpVtbl;
  LONG refCount;
} ControllerHandler;

static HRESULT STDMETHODCALLTYPE Ctrl_QueryInterface(
    ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *This,
    REFIID riid,
    void **ppvObject) {
  if (!ppvObject) return E_POINTER;
  if (IsEqualIID(riid, &IID_IUnknown) ||
      IsEqualIID(riid, &IID_ICoreWebView2CreateCoreWebView2ControllerCompletedHandler)) {
    *ppvObject = This;
    This->lpVtbl->AddRef(This);
    return S_OK;
  }
  *ppvObject = NULL;
  return E_NOINTERFACE;
}

static ULONG STDMETHODCALLTYPE Ctrl_AddRef(
    ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *This) {
  ControllerHandler *self = (ControllerHandler *)This;
  return (ULONG)InterlockedIncrement(&self->refCount);
}

static ULONG STDMETHODCALLTYPE Ctrl_Release(
    ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *This) {
  ControllerHandler *self = (ControllerHandler *)This;
  ULONG refs = (ULONG)InterlockedDecrement(&self->refCount);
  if (refs == 0) free(self);
  return refs;
}

static HRESULT STDMETHODCALLTYPE Ctrl_Invoke(
    ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *This,
    HRESULT errorCode,
    ICoreWebView2Controller *controller) {
  (void)This;
  if (FAILED(errorCode) || !controller) {
    if (g_hwnd) PostMessageW(g_hwnd, WM_FALLBACK_LAUNCH, 0, 0);
    return S_OK;
  }

  g_controller = controller;
  ICoreWebView2Controller_AddRef(g_controller);

  if (SUCCEEDED(ICoreWebView2Controller_get_CoreWebView2(g_controller, &g_webview)) && g_webview) {
    ICoreWebView2Settings *settings = NULL;
    if (SUCCEEDED(ICoreWebView2_get_Settings(g_webview, &settings)) && settings) {
      ICoreWebView2Settings_put_IsStatusBarEnabled(settings, FALSE);
      ICoreWebView2Settings_put_AreDefaultScriptDialogsEnabled(settings, TRUE);
      ICoreWebView2Settings_put_IsZoomControlEnabled(settings, TRUE);
      ICoreWebView2Settings_Release(settings);
    }
    ResizeWebView(g_hwnd);
    ICoreWebView2Controller_put_IsVisible(g_controller, TRUE);
    ICoreWebView2_Navigate(g_webview, g_htmlUrl);
  }
  return S_OK;
}

static const ICoreWebView2CreateCoreWebView2ControllerCompletedHandlerVtbl g_ctrlVtbl = {
    Ctrl_QueryInterface,
    Ctrl_AddRef,
    Ctrl_Release,
    Ctrl_Invoke,
};

/* --- COM Callback: Environment Created --- */
typedef struct EnvHandler {
  const ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandlerVtbl *lpVtbl;
  LONG refCount;
} EnvHandler;

static HRESULT STDMETHODCALLTYPE Env_QueryInterface(
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *This,
    REFIID riid,
    void **ppvObject) {
  if (!ppvObject) return E_POINTER;
  if (IsEqualIID(riid, &IID_IUnknown) ||
      IsEqualIID(riid, &IID_ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler)) {
    *ppvObject = This;
    This->lpVtbl->AddRef(This);
    return S_OK;
  }
  *ppvObject = NULL;
  return E_NOINTERFACE;
}

static ULONG STDMETHODCALLTYPE Env_AddRef(
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *This) {
  EnvHandler *self = (EnvHandler *)This;
  return (ULONG)InterlockedIncrement(&self->refCount);
}

static ULONG STDMETHODCALLTYPE Env_Release(
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *This) {
  EnvHandler *self = (EnvHandler *)This;
  ULONG refs = (ULONG)InterlockedDecrement(&self->refCount);
  if (refs == 0) free(self);
  return refs;
}

static HRESULT STDMETHODCALLTYPE Env_Invoke(
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *This,
    HRESULT errorCode,
    ICoreWebView2Environment *env) {
  (void)This;
  if (FAILED(errorCode) || !env) {
    if (g_hwnd) PostMessageW(g_hwnd, WM_FALLBACK_LAUNCH, 0, 0);
    return S_OK;
  }

  ControllerHandler *ctrlHandler = (ControllerHandler *)malloc(sizeof(ControllerHandler));
  if (!ctrlHandler) {
    if (g_hwnd) PostMessageW(g_hwnd, WM_FALLBACK_LAUNCH, 0, 0);
    return E_OUTOFMEMORY;
  }
  ctrlHandler->lpVtbl = &g_ctrlVtbl;
  ctrlHandler->refCount = 1;

  HRESULT hr = ICoreWebView2Environment_CreateCoreWebView2Controller(
      env,
      g_hwnd,
      (ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *)ctrlHandler);
  ctrlHandler->lpVtbl->Release((ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *)ctrlHandler);
  if (FAILED(hr) && g_hwnd) {
    PostMessageW(g_hwnd, WM_FALLBACK_LAUNCH, 0, 0);
  }
  return S_OK;
}

static const ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandlerVtbl g_envVtbl = {
    Env_QueryInterface,
    Env_AddRef,
    Env_Release,
    Env_Invoke,
};

static BOOL InitWebView2(void) {
  if (!FileExistsW(g_loaderPath)) return FALSE;
  g_wv2Module = LoadLibraryW(g_loaderPath);
  if (!g_wv2Module) return FALSE;

  PFN_CreateCoreWebView2EnvironmentWithOptions pCreateEnv =
      (PFN_CreateCoreWebView2EnvironmentWithOptions)GetProcAddress(
          g_wv2Module, "CreateCoreWebView2EnvironmentWithOptions");
  if (!pCreateEnv) return FALSE;

  EnvHandler *envHandler = (EnvHandler *)malloc(sizeof(EnvHandler));
  if (!envHandler) return FALSE;
  envHandler->lpVtbl = &g_envVtbl;
  envHandler->refCount = 1;

  HRESULT hr = pCreateEnv(
      NULL,
      g_userDataDir,
      NULL,
      (ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *)envHandler);
  envHandler->lpVtbl->Release((ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *)envHandler);
  return SUCCEEDED(hr);
}

static void EnableDarkTitleBar(HWND hwnd) {
  HMODULE dwm = LoadLibraryW(L"dwmapi.dll");
  if (!dwm) return;
  PFN_DwmSetWindowAttribute pDwm =
      (PFN_DwmSetWindowAttribute)GetProcAddress(dwm, "DwmSetWindowAttribute");
  if (pDwm) {
    BOOL dark = TRUE;
    if (FAILED(pDwm(hwnd, 20, &dark, sizeof(dark)))) {
      pDwm(hwnd, 19, &dark, sizeof(dark));
    }
  }
  FreeLibrary(dwm);
}

static LRESULT CALLBACK WindowProc(HWND hwnd, UINT uMsg, WPARAM wParam, LPARAM lParam) {
  switch (uMsg) {
    case WM_SIZE:
      ResizeWebView(hwnd);
      return 0;

    case WM_DPICHANGED: {
      RECT *suggested = (RECT *)lParam;
      if (suggested) {
        SetWindowPos(
            hwnd,
            NULL,
            suggested->left,
            suggested->top,
            suggested->right - suggested->left,
            suggested->bottom - suggested->top,
            SWP_NOZORDER | SWP_NOACTIVATE);
      }
      ResizeWebView(hwnd);
      return 0;
    }

    case WM_FALLBACK_LAUNCH:
      LaunchBrowserFallback();
      return 0;

    case WM_CLOSE:
      DestroyWindow(hwnd);
      return 0;

    case WM_DESTROY:
      if (g_webview) {
        ICoreWebView2_Release(g_webview);
        g_webview = NULL;
      }
      if (g_controller) {
        ICoreWebView2Controller_Close(g_controller);
        ICoreWebView2Controller_Release(g_controller);
        g_controller = NULL;
      }
      PostQuitMessage(0);
      return 0;

    default:
      return DefWindowProcW(hwnd, uMsg, wParam, lParam);
  }
}

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, PWSTR pCmdLine, int nCmdShow) {
  (void)hPrevInstance;
  (void)pCmdLine;

  if (FAILED(CoInitializeEx(NULL, COINIT_APARTMENTTHREADED))) {
    return 1;
  }

  if (!PrepareAppFiles()) {
    MessageBoxW(
        NULL,
        L"No se pudieron preparar los archivos locales del Biorreactor en AppData.",
        L"Biorreactor REDS",
        MB_ICONERROR | MB_OK);
    CoUninitialize();
    return 1;
  }

  const WCHAR CLASS_NAME[] = L"BiorreactorREDSWindow";
  WNDCLASSEXW wc;
  ZeroMemory(&wc, sizeof(wc));
  wc.cbSize = sizeof(wc);
  wc.lpfnWndProc = WindowProc;
  wc.hInstance = hInstance;
  wc.lpszClassName = CLASS_NAME;
  wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
  wc.hbrBackground = CreateSolidBrush(RGB(20, 20, 20));
  wc.hIcon = (HICON)LoadImageW(hInstance, MAKEINTRESOURCEW(IDI_APPICON), IMAGE_ICON, 32, 32, LR_DEFAULTCOLOR);
  wc.hIconSm = (HICON)LoadImageW(hInstance, MAKEINTRESOURCEW(IDI_APPICON), IMAGE_ICON, 16, 16, LR_DEFAULTCOLOR);

  RegisterClassExW(&wc);

  RECT workArea = {0, 0, 1380, 900};
  SystemParametersInfoW(SPI_GETWORKAREA, 0, &workArea, 0);
  int maxW = workArea.right - workArea.left - 32;
  int maxH = workArea.bottom - workArea.top - 32;
  int winW = maxW < 1380 ? maxW : 1380;
  int winH = maxH < 900 ? maxH : 900;
  if (winW < 800) winW = 800;
  if (winH < 600) winH = 600;
  int posX = workArea.left + ((workArea.right - workArea.left) - winW) / 2;
  int posY = workArea.top + ((workArea.bottom - workArea.top) - winH) / 2;

  g_hwnd = CreateWindowExW(
      0,
      CLASS_NAME,
      L"Biorreactor con serpentín helicoidal · REDS",
      WS_OVERLAPPEDWINDOW,
      posX,
      posY,
      winW,
      winH,
      NULL,
      NULL,
      hInstance,
      NULL);

  if (!g_hwnd) {
    LaunchBrowserFallback();
    CoUninitialize();
    return 0;
  }

  EnableDarkTitleBar(g_hwnd);

  if (!InitWebView2()) {
    LaunchBrowserFallback();
  } else {
    ShowWindow(g_hwnd, nCmdShow);
    UpdateWindow(g_hwnd);
  }

  MSG msg;
  while (GetMessageW(&msg, NULL, 0, 0) > 0) {
    TranslateMessage(&msg);
    DispatchMessageW(&msg);
  }

  if (g_wv2Module) {
    FreeLibrary(g_wv2Module);
    g_wv2Module = NULL;
  }
  CoUninitialize();
  return 0;
}
