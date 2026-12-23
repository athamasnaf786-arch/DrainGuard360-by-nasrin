# Upload steps

## GitHub (main folder)
1. Open your repo > **Add file** > **Upload files**
2. Upload: `app.js`, `fb.js`, `style.css`, `logo.png`, `icon-192.png`, `icon-512.png`
3. Press **Commit changes**

## GitHub (workflow)
1. Open `.github/workflows/build-apk.yml` > pencil ✏️
2. Delete all, paste the new `build-apk.yml` text > **Commit changes**

## Then
Wait 2 minutes > **Actions** > **Build APK** > uninstall old app > install new app.

## Firebase
Nothing to upload.

## Road map
```mermaid
flowchart LR
  S[Start Cleaning] --> A[Started] --> M[In the middle] --> N[Almost there] --> E[Ended] --> B[Bin Replaced]
```
