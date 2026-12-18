# دار المعارف المهدوية (Dar Al-Maarif Al-Mahdavia)
## الموسوعة العقدية — شرح العقائد المهدوية

### Features Built
1. **Exact Layout of الموسوعة العقدية:**
   - Emerald & gold curved header (`#0d4635` / `#c29225`), rounded pill search bar, 6-tile home launcher, collapsible tree index (`فتح الجميع` / `إغلاق الجميع`), ornate Qur'anic brackets, floating circular gold Next/Prev buttons, and the 7-button bottom reading bar (Zoom +, Reset, Zoom -, Tashkeel toggle, Night Mode, Copy with Citation, Share).
2. **Aqeedah Corpus (`www/data.js`):**
   - Loaded directly from `pilot.zip` (12 Parts, 79 Articles, 87 Doctrinal Comparison entries in *Al-Aqaid Al-Mukhalifa*, and Mahdavia Library Sources).
   - Audio assets removed as requested.
3. **7 Languages Supported (`www/i18n.js`):**
   - **Arabic (`ar`)**, **Farsi (`fa`)**, **Urdu (`ur`)**, **English (`en`)**, **Roman Urdu (`ro`)**, **Hindi (`hi`)**, and **Tamil (`ta`)** with automatic RTL/LTR layout switching.

---

### How to Build the Android `.apk`

#### Option A: Local One-Command Build (Requires Node.js + Android SDK / Java 17)
```bash
chmod +x build_apk.sh
./build_apk.sh
```
On Windows, double-click **`build_apk.bat`**.
The compiled APK will be output to **`DarAlMaarifAlMahdavia-debug.apk`**.

#### Option B: Zero-Setup Cloud Build via GitHub Actions
1. Push this folder to a GitHub repository.
2. Open the **Actions** tab → **Build Android APK**.
3. Download the compiled **`DarAlMaarifAlMahdavia-APK`** artifact directly from GitHub.
