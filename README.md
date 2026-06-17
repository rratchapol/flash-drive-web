# Flash Drive Web Tester

Static web page for testing the Electron hardware bridge.

## Deploy to Vercel

Deploy this folder:

```powershell
cd "C:\Users\user\Desktop\Desktop App\flash-drive-web"
vercel --prod
```

You can also import this folder/repository in the Vercel dashboard as a static site.

## Use with Electron

After deployment, copy the Vercel URL and run the Electron desktop app:

```powershell
cd "C:\Users\user\Desktop\Desktop App\themplate"
$env:FLASH_DRIVE_WEB_URL='https://your-vercel-url.vercel.app'
npm run dev
```

The deployed web page will show `Browser mode` in a normal browser. It can access `window.flashDrive` only when loaded inside the Electron desktop app.
