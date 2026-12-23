# Fonts — Carnet élégant

Six original static TTF files from the Expo Google Fonts repository at commit `2b452f47b1d4766654eb45ff90c0e89960f0f039`, verified byte-for-byte against Git blob hashes (see typography tests). No runtime font downloads. Inter regular, medium, semibold and bold; Lora regular and semibold. SIL Open Font License 1.1 texts are included in this folder and in the in-app legal notices. Source: https://github.com/expo/google-fonts/tree/2b452f47b1d4766654eb45ff90c0e89960f0f039/font-packages/inter and https://github.com/expo/google-fonts/tree/2b452f47b1d4766654eb45ff90c0e89960f0f039/font-packages/lora . Files are unmodified.

Android's native config plugin embeds the fonts; the FontGate verifies every face before rendering and uses only packaged assets as fallback for Expo Go/web. Typography resolves each requested weight to a precise static face and resets the native weight to normal, avoiding unreliable system font selection on customized Android devices. All app-owned Text/TextInput are wrapped, including the demo banner. OS-owned dialogs (e.g. platform date/time picker, permission dialog, system keyboard) may continue to use OS typography.

No React Native Paper UI components are used in this application. The regression test rejects new unthemed imports; if introduced, configure them with explicit faces.
