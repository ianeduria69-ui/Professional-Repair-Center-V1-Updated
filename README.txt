# Professional Repair Center

A local-first web app for organizing appliance and device repair topics, photos, and notes.

## Run in VS Code
1. Extract the ZIP to a folder.
2. Open VS Code → File → Open Folder → choose the extracted project folder.
3. Open `index.html` in a browser. Recommended: install the free VS Code extension **Live Server**, right-click `index.html`, then choose **Open with Live Server**.
4. Choose any appliance folder and press **＋ Add Topic**.

## Topic features
- 17 appliance/device categories.
- Each appliance can contain multiple independent topics.
- Every topic has its own title, description/repair notes, and multiple photos.
- Add, edit, and delete topics independently.
- Photos can be added while creating a topic; more photos can be added by editing that topic.
- No application-imposed photo count, file-size, or description word limit.
- Existing saved category descriptions and photos are migrated into a topic named “Previously Saved Notes” the first time the updated app opens.

## Storage notes
The app uses IndexedDB in the browser for topics and photos. There are no app-set photo-size, photo-count, or description-word limits, but actual storage is limited by available device/browser space and browser quota. Very large uploads may fail if the browser runs out of storage. Photos and notes stay in the same browser profile on the same device. Clearing browser data can delete them. Keep separate backups of important photos and notes.

## Existing features retained
- Dark navy / electric-blue dashboard.
- Search and category folders.
- Favorites, recent items, light/dark toggle.
- No AI or paid API.
