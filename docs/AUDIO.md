# Audio & Custom Local Music (`docs/AUDIO.md`)

## Built-in Original Soundtrack

`src/audio/soundEngine.ts` synthesizes an original, cheerful, modern dance-pop instrumental soundtrack using the Web Audio API:

- Distinct moods for **Main Menu**, **Adventure Levels** (using each world's tempo and musical scale), **Friendly Bosses**, and **Victory Celebrations**.
- Child-friendly soft-attack envelopes without harsh volume spikes.
- Crisp positive SFX for attacks, flight, collectibles, hero selection, monster transformation, special abilities, and Golden Power.
- Automatically unlocks after the first user tap/click/keypress to satisfy browser autoplay rules, and pauses automatically when the browser tab becomes hidden.

## Adding Your Own Local "Golden" MP3 (For Parents)

Copyrighted music is **never** bundled or committed to this public repository. Two completely private, local-only options are supported:

### Option A — In-Browser File Picker (Recommended on Any Device)
1. Open **Налаштування** (**Settings**) in the game.
2. Tap **🎧 Вибрати музику з пристрою** (**Choose music from this device**).
3. Select your authorized `.mp3` audio file from your phone, tablet, or computer.
4. The file plays locally in the browser and is optionally saved in your browser's local **IndexedDB** so it stays ready on future visits. It is never uploaded to any server.
5. Tap **Повернути стандартну музику** (**Use default music**) anytime to switch back.

### Option B — Local Development File
1. Place an authorized MP3 file at `public/audio/custom/golden.mp3`.
2. `.gitignore` excludes `public/audio/custom/*.mp3` by default so private audio is never pushed to GitHub.
3. The game automatically detects and uses this file during local playback.
