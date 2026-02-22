## Getting Started
This is a React Native app.
### Installation
```bash
npm install
```
### Running the App
In your first terminal, start the Metro bundler:
```bash
npm run
```
Then in a second terminal, launch the app on your target platform:

```bash
npm run ios
# or
npm run android
```
### iOS Troubleshooting
If the iOS build fails due to a CocoaPods issue, run the following and try again:
```bash
cd ios && bundle install && bundle exec pod install && cd ..
```
