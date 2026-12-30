# IRS Team App (Login screen)

Expo SDK 58, React Native, TypeScript, react-hook-form. Android aur iOS.

## Chalane ka tareeqa
Node 22.13 ya naya chahiye.

    npm install
    npx expo start

Phone par **Expo Go** install karke QR scan karein (phone aur computer same Wi-Fi par).
Expo Go store version sirf ek SDK chalata hai. Agar "incompatible SDK" aaye to neeche wali preview build use karein.

## EAS builds (https://docs.expo.dev/eas/)

    npx eas-cli@latest login
    npx eas-cli@latest build:configure

### Android (APK, direct install)

    npx eas-cli@latest build -p android --profile preview

Build complete hone par link/QR se APK phone par install karein.

### iOS
Real iPhone (paid Apple Developer account zaroori):

    npx eas-cli@latest device:create
    npx eas-cli@latest build -p ios --profile preview

iOS Simulator (chalane ke liye Mac chahiye):

    npx eas-cli@latest build -p ios --profile ios-simulator

### Store release

    npx eas-cli@latest build -p all --profile production
    npx eas-cli@latest submit -p android
    npx eas-cli@latest submit -p ios

## Zaroori: release se pehle
- `src/services/auth.ts` DEMO hai: koi bhi valid email aur password accept hota hai. Apni API lagayein.
- "Session auto-expires after inactivity" abhi sirf text hai, logic nahi.
- `app.json` mein `com.irsroofing.teamapp` ko apne bundle ID / package name se confirm karein.
- `src/utils/Utils.ts` ka `onlyPhone` naya likha hai (US format); apna asli logic ho to replace karein.

## Structure
    App.tsx                  fonts + root
    src/screens/             LoginScreen
    src/components/          ActionButton, InputFields, SelectFields, TextAreaField, CheckboxField, Badge
    src/theme/               colors, fonts

## Web components se farq
- `className` -> `style`
- `onClick` -> `onPress`
- `SelectFields` native bottom sheet (Modal) use karta hai
- `control` / `fieldName` ab typed hain
