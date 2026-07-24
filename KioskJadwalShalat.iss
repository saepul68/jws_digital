; =====================================================
; Kiosk Jadwal Shalat - Inno Setup Script v2.7
; =====================================================

#define MyAppName "Kiosk Jadwal Shalat"
#define MyAppVersion "2.7"
#define MyAppPublisher "JWS Digital"
#define MySourceDir "C:\Users\user\Downloads\jws_digital-main\jws_digital-main"
#define MyOutputDir "C:\Users\user\Downloads\jws_digital-main"

[Setup]
AppId={{A1B2C3D4-E5F6-7890-ABCD-EF1234567890}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
OutputDir={#MyOutputDir}
OutputBaseFilename=ipoel68_jadwal shalat digital
SetupIconFile={#MySourceDir}\assets\logo.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
UninstallDisplayIcon={app}\assets\logo.ico
MinVersion=6.1
PrivilegesRequired=admin
PrivilegesRequiredOverridesAllowed=dialog

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Buat ikon di Desktop"; GroupDescription: "Ikon Tambahan:"; Flags: checkedonce
Name: "startupicon"; Description: "Jalankan otomatis saat Windows startup"; GroupDescription: "Opsi Startup:"

[Files]
Source: "{#MySourceDir}\index.html";          DestDir: "{app}"; Flags: ignoreversion
Source: "{#MySourceDir}\style.css";           DestDir: "{app}"; Flags: ignoreversion
Source: "{#MySourceDir}\app.js";              DestDir: "{app}"; Flags: ignoreversion
Source: "{#MySourceDir}\server.ps1";          DestDir: "{app}"; Flags: ignoreversion
Source: "{#MySourceDir}\launcher.bat";        DestDir: "{app}"; Flags: ignoreversion
Source: "{#MySourceDir}\download_assets.ps1"; DestDir: "{app}"; Flags: ignoreversion

Source: "{#MySourceDir}\assets\logo.png";             DestDir: "{app}\assets"; Flags: ignoreversion
Source: "{#MySourceDir}\assets\logo.ico";             DestDir: "{app}\assets"; Flags: ignoreversion
Source: "{#MySourceDir}\assets\makkah-bg.png";        DestDir: "{app}\assets"; Flags: ignoreversion
Source: "{#MySourceDir}\assets\mosque-brunei.png";    DestDir: "{app}\assets"; Flags: ignoreversion
Source: "{#MySourceDir}\assets\mosque-indonesia.png"; DestDir: "{app}\assets"; Flags: ignoreversion
Source: "{#MySourceDir}\assets\mosque-medina.png";    DestDir: "{app}\assets"; Flags: ignoreversion
Source: "{#MySourceDir}\assets\mosque-morocco.png";   DestDir: "{app}\assets"; Flags: ignoreversion
Source: "{#MySourceDir}\assets\mosque-turkey.png";    DestDir: "{app}\assets"; Flags: ignoreversion
Source: "{#MySourceDir}\assets\mosque-uae.png";       DestDir: "{app}\assets"; Flags: ignoreversion

Source: "{#MySourceDir}\assets\fonts\fonts.css"; DestDir: "{app}\assets\fonts"; Flags: ignoreversion
Source: "{#MySourceDir}\assets\fonts\*.woff2";   DestDir: "{app}\assets\fonts"; Flags: ignoreversion skipifsourcedoesntexist

Source: "{#MySourceDir}\assets\js\lucide.min.js"; DestDir: "{app}\assets\js"; Flags: ignoreversion skipifsourcedoesntexist

[Icons]
Name: "{group}\{#MyAppName}";          Filename: "{app}\launcher.bat"; WorkingDir: "{app}"; IconFilename: "{app}\assets\logo.ico"
Name: "{group}\Hapus {#MyAppName}";    Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}";   Filename: "{app}\launcher.bat"; WorkingDir: "{app}"; IconFilename: "{app}\assets\logo.ico"; Tasks: desktopicon

[Run]
Filename: "powershell.exe"; Parameters: "-ExecutionPolicy Bypass -WindowStyle Hidden -File ""{app}\download_assets.ps1"" -AppDir ""{app}"""; WorkingDir: "{app}"; Flags: nowait runhidden; StatusMsg: "Mendownload Lucide Icons..."
Filename: "{app}\launcher.bat"; WorkingDir: "{app}"; Description: "Jalankan {#MyAppName} sekarang"; Flags: nowait postinstall skipifsilent

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "{#MyAppName}"; ValueData: """{app}\launcher.bat"""; Flags: uninsdeletevalue; Tasks: startupicon

[UninstallRun]
Filename: "{sys}\taskkill.exe"; Parameters: "/F /FI ""WINDOWTITLE eq Kiosk*"" /IM powershell.exe"; Flags: runhidden; RunOnceId: "KillServer"

[Code]
procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssPostInstall then
  begin
    MsgBox('Kiosk Jadwal Shalat berhasil diinstall!' + #13#10 +
           'Klik shortcut di Desktop untuk membuka aplikasi.' + #13#10 + #13#10 +
           'Catatan: Koneksi internet diperlukan untuk jadwal shalat terbaru.',
           mbInformation, MB_OK);
  end;
end;
