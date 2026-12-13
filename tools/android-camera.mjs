// Adds the camera permission to the Android app made by `npx cap add android`.
import fs from 'fs';
const f = 'android/app/src/main/AndroidManifest.xml';
if (!fs.existsSync(f)) { console.error('No Android project yet. Run: npx cap add android'); process.exit(1); }
let x = fs.readFileSync(f, 'utf8');
const add = ['<uses-permission android:name="android.permission.CAMERA" />', '<uses-feature android:name="android.hardware.camera.front" android:required="false" />'];
const missing = add.filter(l => !x.includes(l.split(' />')[0]));
if (missing.length) { x = x.replace('</manifest>', missing.map(l => '    ' + l).join('\n') + '\n</manifest>'); fs.writeFileSync(f, x); }
console.log(missing.length ? 'Added camera permission to the Android app' : 'Camera permission already present');
