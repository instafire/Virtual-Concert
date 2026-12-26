# Virtual Concert

Direct a live 3D show or host a rap battle in **Cypher Studio 11**. Press **I** to [cue the stage effects](#direct-the-stage-effects). In [Mic Relay](#run-a-mic-relay) the audience chooses who gets the next verse. Choose from 16 artists, choreograph six dancers with 180 moves, and control the cameras, lighting and video wall. Open the [TikTok LIVE guide](#broadcast-with-tiktok-live-studio) to set up a portrait show and chat voting.

[Download for Windows](https://github.com/instafire/Virtual-Concert/releases/download/v11.0.2/Cypher-Studio-11.0.2.exe) · [Download the offline HTML game](https://github.com/instafire/Virtual-Concert/releases/download/v11.0.2/Cypher-Studio-11.0.2.html) · [Watch the stage demo](https://github.com/instafire/Virtual-Concert/releases/download/v11.0.0/Cypher-Studio-11-Stage.mp4) · [All release files](https://github.com/instafire/Virtual-Concert/releases/tag/v11.0.2)

![Kairo and the crew on the animated stage with four flame jets](docs/showtime.jpg)

Use a desktop browser with WebGL 2 and hardware acceleration. The game was tested in Chrome for Windows.

### Local 11.0.6: Rehearse the handoff

In Dance Studio (**B**), open **My routine**, pause the track and select any cue name to rehearse from that step without seeking the song. Expand **Formation map** to see the lead and six numbered dancers move and turn from above, with short trails showing where they came from. The Up next card sketches the coming move, countdown, and assigned effect, including the loop back to cue one. Export routine saves a versioned JSON cue sheet with your moves, beats per move and effects. Import shows a preview; nothing is replaced unless you choose **Use this routine**. Undo restores the previous sequence. Outfits, camera shots, media and show settings are not in the file. In Battle and Cup, MC Knox now shifts his weight onto a planted shoe as the other foot lifts and rolls through his walk between marks.

Launch **Cypher-Studio-11.0.6.exe** locally. The 11.0.5 executable remains available. `npm run test:rehearsal` covers the gait and portable cues. To exercise download, import, preview and undo on the real packaged app, set `APPURL` to its localhost URL and run `npm run test:rehearsal:entry`; it uses temporary Chrome profiles.

### Local 11.0.5: Stage presence

This is an additive acting and stage pass: irregular blinks, softer eyelids, listening and victory reactions, cue-card glances, small weight changes, shoe-relative contact shadows and staggered upper-balcony motion. Existing choreography, costumes, music, camera framing and Battle prop sockets remain in place. Run `node tests/presence.js` for the acting, sole-contact and instancing checks. Launch **Cypher-Studio-11.0.5.exe**; 11.0.4 is kept alongside it for rollback.

### Local 11.0.4: Battle grips

The local Windows build is **Cypher-Studio-11.0.4.exe**. In Battle, performers wrap their costume hands around the microphone shaft, the host pinches the two faces of the cue card, and the Cup winner holds the award by its stem. The previous 11.0.3 executable remains available locally. Run `node tests/prop-grip.js` to check all ten source rigs.

### Local 11.0.3: touring details

The original stage and rigs remain in place. The local Windows package is **Cypher-Studio-11.0.3.exe**. Compare **Close-up** and **Front row**: the cast has dye-aware embroidered patches, cut-specific stitching, stage in-ears, eye and hair finishing, and small hardware on the mics and watches. Equipment labels, monitor grilles, deck tape, case fittings and balcony markers belong to the existing venue. Artist-selector portraits were rendered from the same rigs; original portrait assets remain the build fallback. Version 11.0.2 remains available locally for rollback.

## Run from source

With Git, Node.js and npm installed, run the following commands and open the local address printed in the terminal.

```sh
git clone https://github.com/instafire/Virtual-Concert.git
cd Virtual-Concert
npm ci
npm run build
npm start
```

Press **Ctrl+C** to stop the server. Run `npm test` after building for the choreography, battle and browser checks. The browser tests use a local Chrome installation.

## Launch

- **Windows** • Double-click **Cypher-Studio-11.0.2.exe**. This unsigned portable app hosts the game only on your PC and opens your default browser at `http://localhost:48672/` or another free port. It installs nothing. After the game stops sending heartbeats, the host closes in about two and a half minutes. Reopen the launcher if you need to refresh a long-suspended tab.
- **Offline** • Open **Cypher-Studio-11.0.2.html** directly in Chrome or Edge for the built-in tracks, battles, Mic Relay, local files and recording. The HTML and Windows versions contain the same game. The HTML file needs a local HTTP origin for YouTube.
- **Source build** • The build produces **Cypher.html**. On Windows, `build-windows.ps1` builds the portable launcher with the .NET Framework compiler. The repository includes all runtime assets. No art, voice or external 3D tools are required to build the game.

## Direct the stage effects

Press **I** or click the flame in the top bar to open **Stage effects**. You can keep the panel open during Showcase, Battle and Mic Relay. It stays off the recorded canvas and out of the audience window.

![The stage effects panel with manual cues, floor selection and automatic timing](docs/effects.jpg)

- **Y** fires four flame jets in two pairs. Look for the reflection below each plume and the warm light on the performers.
- **N** releases CO₂ plumes. Adjust **Stage haze and CO₂** to change their density. At zero the plumes and residual smoke disappear.
- **J** triggers sparks in Showcase and Mic Relay. During an active battle, J belongs to the violet player. Click **Sparks** in the panel to trigger them then.
- **K** launches confetti. **Clear bursts** stops the current cues. Set **Automatic cues** to **Manual only** to run the whole show by hand.

The default alternates fire and CO₂ on 16-beat boundaries during playback. Choose **CO₂ every 16 beats** for an automatic sequence without flames. Automatic cues wait at least 3.5 seconds after the previous jets. A manual fire cue replaces CO₂ and vice versa. The short effects finish in real time, even during a pause.

### Floor lighting and camera movement

**Pulse tiles** follows the bass. **Orbit** sends rings of light across the stage. **Runway** moves light in diagonal lanes. **Classic mirror** keeps the original reflective surface. The **Animated stage lights and meters** switch controls the DJ meters, riser and truss lights, woofer rings and illuminated wristbands. Choose **Crane** to see the whole floor or **From backstage** to see the audience.

![Orbit lighting on the reflective deck viewed from above](docs/orbit.jpg)

Choose **One take** in the camera list for a continuous 32-beat loop. The shot glides in from the crowd, moves past the lead and arcs back over the floor. Battle uses a wider path so both artists remain in view. Drag or scroll to take control. For the vertical output, choose **Host camera** in the LIVE panel to follow the same shot.

Each lead draws from eight gestures, including a mic offer, an overhead pump and a sweep across the crowd. The animation blends with the choreography and changes with the artist. Fingers curl on the free hand and relax for floor support. Hair, clothing and accessories react to movement. You can see the details in **Close-up**.

![Close-up of Kairo, the stage microphone and the crew](docs/details.jpg)

## Run a Mic Relay

Press **T** in Showcase or click **Mic Relay**. For a quick first show, click **Clear**, pick **Nova**, **Vesper**, **Vale** and **Atlas** in that order, keep **Night Shift** selected, and click **Start relay**. MC Knox opens the set and introduces the beat. Each artist performs their recorded verse over the same instrumental. The six dancers have a different four-bar sequence for every artist.

![Mic Relay with the numbered performer lineup and the six dancers on stage](docs/relay.jpg)

### Set the running order

- Pick 2–16 performers. Tap a selected portrait to remove it, then tap it again to move it to the end. **Shuffle** reorders the selection. **All 16** fills the stage schedule.
- Choose **Night Shift**, **Aftershock**, **Low end** or **Skyline**. Each beat runs at 96 BPM. A set has a five-second opening and a two-and-a-half-second finale.
- Enable **Dance breaks** for two eight-beat solos after each verse. The director follows each dancer as the rest of the crew answers their moves. Knell and Rin open the rotation, followed by Ace and Lumi, then Dash and Skye.
- Enable **Repeat set** for a continuous show. The next set shuffles the other artists and places the last artist at the end, so nobody takes two consecutive verses. **End set** returns to the lineup. This browser remembers the last valid lineup, beat and show options. Recording is opt-in for each browser session.

| Format | Time per artist | Voting window | Four artists | All 16 |
| --- | --- | --- | --- | --- |
| Verses | 10 s | 8.75 s | 47.5 s | 2 min 47.5 s |
| Verses and dance breaks | 20 s | 18.75 s | 1 min 27.5 s | 5 min 27.5 s |

### Pick the next artist

When two or more artists are waiting, **A** and **B** are the next two in line. A tie or no votes keeps A first. Choosing B moves them ahead of A. Everyone still performs once per set. Tap a candidate to take control or tap your pick again to hand the choice back to chat. The selection locks two beats before the handoff.

To test this without broadcasting, press **L**, choose **Open output** and check **Rehearse without a TikTok connection**. Leave **Artist titles, scores and vote graphics** on. Start the example lineup, press **L** during Nova’s verse, and use **Vote B**. Vale goes next. Choose **B · Atlas** as the host during Vale’s turn and Vesper will close. To use real votes, turn off rehearsal and [connect TikFinity](#let-viewers-participate). Dance breaks give viewers more time if the stream runs behind the game.

| Viewers choose | Host takes control | Crew solo |
| --- | --- | --- |
| ![Nova with a visible rehearsal ballot](docs/relay-vote.jpg) | ![Vale performing with Atlas selected by the host](docs/relay-host.jpg) | ![Knell featured in a dance break](docs/relay-solo.jpg) |

**P** pauses the set. **G** opens manual camera controls. For a local video, check **Record** before starting. Open the LIVE output first for a 720 × 1280 portrait recording, or leave it closed to capture the main stage. The browser saves a file at the finale or when you end the set. For long repeat shows, use **Stop & save** to limit recording memory. Intermission mutes the show but the clock keeps running until you pause.

## Broadcast with TikTok LIVE Studio

The **LIVE** panel creates a separate 9:16 window at 720 × 1280 with a target of 30 frames per second. You control the game from the original browser window. TikTok LIVE Studio handles the actual stream. Cypher never asks for your TikTok login or stream key. You need an account with [TikTok LIVE access](https://support.tiktok.com/en/live-gifts-wallet/tiktok-live/issues-with-tiktok-live) and access to LIVE Studio.

![Operator controls and audio meter in the LIVE panel](docs/live-desk.jpg)

### Start a private rehearsal

1. Open the Windows launcher or HTML game. Press **Space** to start music. Press **L** or click **LIVE** in the top bar and choose **Open output**. Allow pop-ups for the game if prompted.
2. Keep **Cypher LIVE Output** open alongside the game. The green button means the output is open. Only LIVE Studio can tell you whether you are broadcasting.
3. In TikTok LIVE Studio, start a **portrait** scene, add **Window Capture** and select **Cypher LIVE Output**. Fit the image to the scene. Crop browser edges or black bars in the capture preview. Capture only the output window to keep the control panel, local filenames and desktop notifications off the video. Double-click the picture for full screen on a second monitor.
4. Capture audio from the browser playing the game once. If your setup uses desktop audio, disable any duplicate browser audio source and silence other apps. The output window is video-only. Check both the **Game audio** meter in Cypher and the audio meter in LIVE Studio. Add your own microphone in LIVE Studio if desired.
5. Test your layout before broadcasting. In Showcase, press **R**, perform for a few seconds, then press **R** again. The local recording contains the game audio and picture. For a hosted battle, open the output before you select **Record** and start the match.
6. When satisfied, use **Go LIVE** in TikTok LIVE Studio. To end the broadcast, stop streaming there first. Closing the Cypher output only closes the video source.

For a walkthrough of adding a capture window, see [Window capture in LIVE Studio](https://rowdyarena.com/help/capture-live-studio). If you use OBS, its [Window Capture](https://obsproject.com/kb/window-capture-sources) and [Application Audio Capture](https://obsproject.com/kb/application-audio-capture-guide) work with the same window and host audio.

### Direct the picture

| Portrait director | Split view | Battle scores |
| --- | --- | --- |
| ![Kairo in vertical close-up](docs/portrait.jpg) | ![Stage above the performer](docs/split.jpg) | ![Kairo and Nova in the second round](docs/battle.jpg) |

| Setting | What the audience sees |
| --- | --- |
| Portrait director | A vertical camera follows the lead, featured dancers, MC Knox and the active rapper. |
| Full stage + close-up | The operator's stage view above a separate close-up. Use Front row for the whole crew. |
| Host camera | A vertical center crop of the selected shot. Use **G** and the host controls to frame it. |
| Artist titles, scores and vote graphics | Artist and song graphics, round scores, verdicts and optional fan votes. Turn them off for a clean picture. |
| Intermission | A moving break screen with the game muted. Playback and the match clock continue. Pause them separately with **Space** or **P**. Mute any external microphone in LIVE Studio. |

Keep both browser windows open and visible. If the frame rate drops, use **Settings → Graphics quality → Performance**. **YouTube** plays in a separate embedded player on the host screen. The output and recordings cannot include the embedded video. Use the built-in tracks or your own cleared local media. Desktop audio capture can still pick up other sounds, including YouTube.

### Let viewers participate

Streaming works without any event service. For optional chat and reactions, connect [TikFinity Desktop](https://tikfinity.zerody.one/) to your TikTok LIVE on this PC. Check its Event API, then open **LIVE → Audience controls → Connect** in Cypher. This reads events from `ws://localhost:21213/`. **Connected** confirms only the local WebSocket. Check the recognized event count while a viewer sends a vote to verify the full connection. Allow local network access for the game if your browser asks. Use **Disconnect** to stop listening.

- In **Showcase**, chat **A** or **1** for Crew wave, **B** or **2** for Spin out. The winner performs for four beats at the start of the next 16-beat window. Ties keep the current choreography.
- In **Mic Relay**, vote **A** or **B** to choose the next artist. Voting stays open during dance breaks until the final two beats.
- In **Battle**, A and B represent the two performers. The final fan tally stays separate from the rhythm score and MC Knox's verdict. Each viewer gets one vote per poll and can switch sides.
- When effects are enabled, every 100 received likes can cue sparks. Follows and shares can trigger confetti. A shared 5.5-second cooldown limits bursts.
- **Rehearse** tests votes and effects locally with a visible rehearsal label. Start playback before testing. Turn rehearsal off to connect TikFinity. No chat content or usernames appear on the stage. The game keeps voter identifiers in memory for the current poll and clears them when it resets or disconnects.

TikFinity is a separate third-party tool. Cypher does not send messages or request access to your TikTok account. If TikFinity disconnects, the concert continues and the game retries the local connection until you disconnect or close the output.

## Try the new crew

1. Open **Showcase** and press **B**. In **Crew**, click **Pulse Shift**. This starts an original 116 BPM instrumental with 36 four-count phrases. Close the panel and press **H** for a clean view. Press **H** again to restore the controls.
2. Starting from Front row activates **Crew director**. Press **G** to choose a different camera. If you have already picked another angle or taken manual control, the show respects your shot.
3. To dance to your own music, load a track or video first, then choose **Crew → Use current audio**. Set the tempo and first beat in Dance studio. Select **Together** to rehearse the same choreography on all six dancers.
4. To record with music, press **R** at the beginning of a built-in or local track. Press **R** again to save early or let the track finish. Recording is unavailable for YouTube playback.

### How the dancers coordinate

**Adaptive** is the default timing in Freestyle and the six dance shows. The team starts together, passes a ripple across the stage, gives one dancer the lead and then trades moves between trios. The solo rotates through Knell, Ace, Dash, Rin, Lumi and Skye. Watch the numbers on their jerseys to follow one person. In Battle the two trios trade the lead with the vocalists. For a single selected move or an edited routine, Adaptive keeps every dancer on your chosen steps.

**Auto spacing** moves the crew between six layouts. Dancers step forward for solos, look toward the featured performer and shorten their reach in tight spaces. The engine limits travel during floorwork. Choose any of the nine fixed layouts for more precise blocking.

The movement is procedural. Dancers share a beat clock, with individual timing, arm reach, wrist motion and weight shifts. Bass and upper-frequency energy in built-in and local audio affect accents in Adaptive timing. YouTube provides playback time only, so set the tempo manually. The engine does not learn choreography from video.

**Aurora** cycles through teal, violet and pink. **Midnight** pairs blue with gold. Both are in **Show controls**. A moving followspot highlights solos. The illuminated floor tracks and diamond-patterned dance wall follow the beat.

| Crew section | Six moves |
| --- | --- |
| Grooves | Sidewinder, Knock twice, Shoulder switch, Pocket slide, Backbeat clap, Stop on four |
| Footwork | Heel scissors, Knee orbit, Relay run, Hook and travel, Loose laces, Diagonal skip |
| Isolations | Wrist roll, Glass box, Shoulder trace, Double piston, Slow shutter, Signal sweep |
| Turns and reaches | Curtain call, Tilt reach, Bow and rise, Ribbon loop, Half moon, Compass turn |
| Power | Low rider, Switch lunge, Power stomp, Crank pull, Drumline, High voltage |
| Finish | Cross check, Kneel and rebound, Wide sweep, Launch pad, Victory walk, Final salute |

## Artists and stage outfits

Open **Artists** or press **V** in Showcase. The panel uses live 3D models. Choose any portrait and click one of the three clothing swatches for that artist. **Close-up** and **Full body** change the preview. Drag **Turn** to inspect the back or sides. Switch from **Hold pose** to **Perform** to see movement with the stage clock. **Back to stage** or **Esc** keeps the selection and restores the host camera.

Use **Top**, **Pants** and **Trim** to change the fabric colors. The accent affects different details on each cut, including the tie, stripes, logo and seams. **Shades** toggles sunglasses across that artist's outfits. **Reset** restores the selected outfit colors and the artist's original eyewear. The wardrobe remembers the last outfit, custom colors and glasses for each artist in browser storage when available. Choose **Keep this artist when changing tracks** to override the built-in song lineup for this session. The pin and camera preview are session controls. A different browser or origin may have its own wardrobe.

| Performer | Signature | Second | Third |
|---|---|---|---|
| Kairo | Puffer | Overalls | Tailored suit |
| Vesper | Track set | Pinstripe | Short set |
| Rook | Stadium tee | Zip jacket | Club shirt |
| Nyx | Denim | Short set | Pinstripe |
| Vale | Tailored suit | Club shirt | Stadium tee |
| Soleil | Pinstripe | Denim | Track set |
| Jett | Overalls | Puffer | Zip jacket |
| Iris | Short set | Denim | Track set |
| Mace | Club shirt | Tailored suit | Overalls |
| Halo | Track set | Pinstripe | Short set |
| Flint | Zip jacket | Stadium tee | Club shirt |
| Rue | Denim | Pinstripe | Short set |
| Nova | Short set | Pinstripe | Track set |
| Atlas | Tailored suit | Overalls | Puffer |
| Echo | Pinstripe | Track set | Denim |
| Cruz | Zip jacket | Stadium tee | Tailored suit |

All 16 performers are available on either side of a battle. Choose outfits in Showcase, then switch to Battle. Every performer has their own battle verse. Four synthetic voice models supply the voices, with pitch and delivery variations. The original four vocal songs and six instrumental sets are available. Changing the performer preserves the current song or video. The six dancers have coordinated stage wear.

## Dance studio

Press **B** in Showcase. Choose **Hip-hop**, **Pop**, **Jazz**, **Hard rock** or **Breaking**. Use the colored play button for a complete 20-move show with music, a dedicated LED wall design, lighting and formation. **Use current audio** keeps your song or video. Search across all 180 moves by name or use the page arrows. Clear the search to see the genre controls again. See [the genre catalog and references](RESEARCH.md).

The **Originals** tab includes all seven collections below.  In the studio, a paused track lets the performers rehearse silently. Press **Space** to use the music clock. Select any animated tile to repeat that move. Use **[** and **]** to step through the library without opening a panel. Choose **Freestyle** for an automatic set, or use the dice for a single random move.

| Collection | Six moves |
| --- | --- |
| Classics | Two-step, Running man, Reebok, Chest pop, Crew wave, Kick & rock |
| Grooves | Cabbage patch, Body roll, Shoulder bounce, Pendulum, Skate, Scoop |
| Footwork | Heel & toe, V-step, Charleston, Salsa tap, Cross shuffle, Heel dig |
| Popping | Box tut, Tick-tock, Arm wave, Point & lock, Robot, Shadowbox |
| Breaks | Cross toprock, Switch step, Kick-ball-change, Back pedal, T-step, Side glide |
| Power | Drop freeze, Jumping jack, Knee drive, Low sweep, Stomp, Spin out |
| Battle exchanges | Pass the mic, Pull back, Bass catch, Crown sweep, Corner jab, Step through, Double salute, Final stamp |

### Build a routine

1. Select a tile, expand **Routine** and choose **Start fresh** to use that move as the first step. You can also edit the example loop or choose **Shuffle 12** to generate a new lineup from the selected tab. **Edit set** copies all moves from the selected tab with sample effects into the routine. **Undo** restores the previous list.
2. Click **+** on a tile to append that move. Use the arrows to reorder the routine, **×** to remove a step and **Undo** to restore a previous edit. Each routine has 1–48 slots. The step length setting applies to every slot.
3. Set the duration to 4, 8 or 16 dance beats. Give any slot a spark or confetti cue, or both. Effects fire as the step begins during music playback. Click **Run loop** to start the routine from the current playback position.
4. Select **My routine** to return to this sequence at any time. Your latest list, effects and step length save automatically in browser storage when available. Undo history, timing, formation and speed stay in the current session. A different browser, port or offline file may have a different save.
5. In **Show controls → Video wall**, select **Dance cues** for a live count and the names of the current and upcoming moves. Built-in music and local audio support this display. Local video and YouTube use the wall for their own picture.

### Direct the crew

Choose Auto spacing or one of nine fixed formations and adjust **Dance speed** independently of the soundtrack. Half time makes fast footwork easier to study. **Together** keeps the crew in sync, with a traveling accent in Crew wave. **Ripple** staggers the dancers by a quarter beat. **Call & response** trades the featured move between trios every four music beats. **Split crews** gives the right trio a complementary move. The cue display follows the primary move.

**Solo lead** keeps the vocalist's signature motion. **Groove** blends in the crew's steps. **Match crew** follows the dancers while keeping the microphone in the lead's hand. For the power slide and breaking floorwork, the lead uses a standing variation. The routines use procedural movement and joint solvers. Very fast timing, low poses and close cameras can show sliding, clipping or an imperfect grip.

For a custom song, tap **Tap tempo** on several consecutive beats or set the BPM in Show controls. Press **Beat 1 here** on the first beat of a phrase. **Reset** in this row clears the beat offset. Tempo changes within a song require another adjustment.

## Host camera

Open **Host camera** or press **G** in Showcase, Battle or Mic Relay. Start from Front row, Close-up, Stage left, Stage right, Crane, Director, From backstage, Pit cam, Crew left, Crew right, Dance floor, Crew director or One take. In Showcase, Crew director follows the trios and soloists on four-count cuts. Director cycles through shots every eight beats. In Battle, Director uses verse changes for close shots, reverse angles and two-person views. Press **G** and choose **Director** in the camera list. Move the camera to take over a shot. Lower Camera speed for precision work. The controls work while the performance continues.

| Control | Action |
| --- | --- |
| Drag | Orbit the current focus or use the selected drag mode |
| Double-click the stage | Aim at the object under the pointer and make it the orbit point |
| Right-drag | Look around from the current position |
| Shift + drag or middle-drag | Pan |
| Alt + drag or Shift + wheel | Move the camera forward or back |
| Wheel, pinch, + or − | Zoom by changing the vertical field of view from 4° to 122° |
| W A S D | Fly forward, sideways or back |
| Q and E | Lower or raise the camera |
| Z and X | Roll left or right. The Level button straightens the frame |
| Shift while flying | Triple the movement speed |
| Shift + 1 through 4 | Save the current position, focus distance, rotation and lens in that slot |
| 1 through 4 | Recall a saved shot |
| Home | Return to the selected preset |
| H | Hide or restore the interface in Showcase |

Shots save to the browser profile for the current page origin when storage is available. Launching on a different port or changing browser profiles may show an empty set of shots. Free flight allows movement through stage geometry. Use **Home** or the preset menu if the view ends up inside a wall. Very close views can show garment clipping or low-detail crowd geometry.

## YouTube on stage

**Upgrading from 11.0.0** • Open a new tab with the updated launcher. Some music videos returned error 150 when the player loaded from a numeric address. The new launcher uses `localhost` and redirects older numeric links served by the new host. Browsers store shots, outfits, routines and history separately for each hostname and port. Saves from the old address remain there.

1. Start the Windows launcher or local Node server. In **Showcase**, select **YouTube**. Paste a watch, shortened, Shorts, live or embed link to a single video or enter its ID. Start times such as `?t=1m15s` are supported.
2. Select **Play on stage**. The video supplies the soundtrack and fills a raised 16:9 screen across the full width of the rear wall. The original aspect ratio is preserved, so some videos have black bars. If the browser blocks automatic playback, press the native Play button. Click the stage to return keyboard control to the host.
3. Choose the artist and set **Tempo** in **Show controls**. The performers use the video clock and your BPM setting. The app has no access to the YouTube audio signal, so mouth movement and the beat grid are approximations. Tracks with a long intro, tempo changes or a beat offset may drift.
4. Use the transport for play, pause, seek, loop, volume and mute. The actual YouTube player stays interactive. Select **Crew director**, **Director** or **One take** before or during playback. These automatic cameras keep the whole screen visible as the shot changes. Use **H** to hide the controls and **F** for full screen. A deliberate close-up, backstage shot, wardrobe preview or manual camera move can still take you away from the wall. In that case the player moves to a monitor until you return to a stage view.
5. Choose **YouTube → Return to built-in music** or select another track to unload the player. Starting a battle also unloads it.

If YouTube rejects the video before playback, Studio keeps your local or built-in track, its playback position and the current camera. **Open on YouTube** opens the selected video at its requested time in another tab. **Use local file** plays an audio or video file from your computer on stage. If a link includes a playlist or radio mix, Studio plays the selected video only.

The [official YouTube player](https://developers.google.com/youtube/iframe_api_reference) loads over the internet only when you submit a link. Sign-in, region, embedding permissions and availability are controlled by YouTube and the publisher. The [player display requirements](https://developers.google.com/youtube/terms/required-minimum-functionality) govern its minimum size and visibility. The engine projects the native player over the wall. Its pixels do not appear in floor reflections or recordings. The reserved wall space may overlap a performer in extreme user-controlled shots. Local video uses a separate native 3D texture and can be recorded.

## Run a show

1. Press **Play** or **Space**. The cover opens the setlist of four vocal tracks and six dance shows. The arrows switch tracks. Loop repeats the current track. Otherwise the built-in playlist advances automatically.
2. **Show controls** changes the lead independently of the track, the dance, the formation, the lighting and the stage haze. Switching tracks loads that song's default artist and color. Each lead gets all six dancers.
3. Use **Host camera** to save or frame your own shots. Use **Laser fans** and **Stage haze** in Show controls to adjust the lighting effects.
4. **Sparks** fires the two front jets and cues a synthesized cheer in Showcase. The stage includes moving lights, a video wall, a DJ, PA arrays, floor wedges, subwoofers, cabling, risers, truss, audience barriers and an animated crowd.
5. Choose **Show controls → Record show** with a built-in song or local file to capture the canvas and audio. **Stop & save** sends the recording to your browser downloads. The interface stays out of the recording. Recording uses the browser's media encoder, usually WebM with Opus in Chrome. Keep the tab active. Long takes use memory until saved. A track ending with loop off stops and saves the take.

## Use your own song

Choose **Local file** or drop a local file on the stage. A music video supplies both picture and audio. The screen fits the entire video inside the wide wall. Use an MP4 with H.264 and AAC, WebM, MP3 or WAV if your browser supports it. The file stays in the tab and is released on replacement or close. Video playback overrides the wall effects. For audio, use the music-video cuts, the live camera or the artist graphic.

Set **Tempo** under Show controls to match your file. Use Beat 1 here to compensate for an intro. The dance clock assumes a steady tempo. Voice-driven mouth motion is approximate. Custom files have no automatic transcription. Built-in tracks have timed captions on selected camera cuts.

## Run a hosted battle

1. Select **Battle**. In **Duel**, pick two artists or press **Draw** to have MC Knox arrange a random match. Choosing an artist who is already booked swaps the two slots.
2. Choose **Solo**, **2 players** or **Watch CPU**. The beat selector offers **Aftershock**, **Low end** and **Skyline** at 96 BPM. Each round gives both sides four beats.
3. To direct the cameras automatically, press **G**, choose **Director** and close the camera panel. The camera follows Knox as he introduces each corner, cuts to the performers during the verses and returns to the host for the decision. Manual camera controls still work.
4. For a video with the host, music and the live LED scoreboard, check **Record**. Choose **Start battle**. Knox introduces the artists and explains the format. **Skip** advances past the current announcement.
5. Listen for the four-beat count. Tap when a dot reaches the white ring. **Solo** uses Space or the colored pad. In **2 players**, amber uses **F** and violet uses **J**. Each player can also hit their own pad. Knox returns at halftime to call the leader. Listen for another count-in before round three.
6. After the fourth round, Knox announces his verdict. The scorecard lists round totals, perfect hits, longest streak and the final score. It shows average early or late timing for human taps. A recording saves to the browser's Downloads folder after the victory scene. Press **Stop & save** to finish it early.

### Host desk

Open **Host desk** under the logo to run both corners. Assign each artist to a local key or to a computer player at Rookie, Pro or Ace difficulty. You can take over a side during a verse. The new controller inherits its score. Previously judged beats stay locked. All computer players receive timing errors and use the human scoring thresholds.

Use the three mic sliders to mix the two artists and Knox independently. The fourth fader controls the music and crowd. These settings affect playback and the recording. **Spoken introductions and judging** turns upcoming speech segments on or off. The **Pause** button or **P** pauses the show and recording. The last 12 completed scorecards are summarized under **Recent results** when local browser storage is available. Use **Clear results** to remove them.

### Cypher Cup

Select **Cypher Cup** for a four-artist elimination bracket. The top pair play the first semifinal, the bottom pair play the second, and the winners meet for the gold microphone trophy. Click **Next battle** to continue. A tie calls for a replay. Roles, levels and faders belong to each corner, so in Solo you play the amber side in each match. For a hands-free show, choose **Watch CPU** and check **Auto advance**. **Stop auto** holds the scorecard after the match. Recordings save as separate files for each battle. Your browser may ask whether to allow multiple downloads.

### Judging

| Absolute timing error | Points |
|---|---|
| Under 87 ms | 100 |
| 87 to under 169 ms | 72 |
| 169 to under 250 ms | 42 |
| 250 ms or more, or no tap | 0 |

Each beat accepts one attempt. Both sides have 16 beats for a maximum of 1,600 points. A run of four successful taps cues sparks. The higher total wins. Knox uses game scores and streaks for his prewritten calls. The microphones in the desk adjust prerecorded performances. The game does not listen to the player or assess lyrics.

Mouth shapes follow jaw, rounding and width estimates from the original vocals at 60 Hz. Local music uses a simpler audio response, and YouTube follows the beat clock. These animations are approximate.

## Shortcuts

| Key | Action |
| --- | --- |
| Space | Play or pause in Showcase and Mic Relay, tap your corner in Solo |
| Left and right | Seek five seconds in Showcase |
| C | Cycle cameras |
| T | Open Mic Relay from Showcase |
| L | TikTok LIVE output and audience controls |
| G | Host camera |
| B | Dance studio |
| [ and ] | Previous and next move |
| K | Trigger confetti |
| O | Show controls |
| R | Record or stop and save a showcase |
| I | Stage effects |
| Y | Flame jets |
| N | CO₂ jets |
| J | Violet beat during a match, spark jets in Showcase and Mic Relay |
| H | Hide or restore the interface |
| M | Mute or unmute |
| F | Amber beat during a match, full screen in Showcase |
| P | Pause or resume a hosted battle or relay |
| Escape | Close a menu, leave Battle or Mic Relay, or reset the view |

If performance drops, choose **Settings → Graphics quality → Performance**. This lowers the render resolution and turns off bloom and dynamic shadows. Stage geometry and motions are designed for the performance cameras. At extreme angles you may see clipping at clothing seams or through the venue. The characters and crowd are stylized real-time models.

## Voice and music assets

The game includes the finished **Night Shift** beat. Run `node nocturne.cjs` with FFmpeg installed to regenerate the 20-second stereo loop in `assets/night-shift.mp3`.

The game build uses the finished audio and mouth curves from **assets**. Python and a speech model are optional authoring dependencies. Run **articulation.py** to regenerate the original vocal envelopes using the included dry phrases. **beds.py** writes the two additional instrumentals. These scripts use NumPy, SciPy, SoundFile and FFmpeg.

**host_audio.py** contains the MC script and the additional performers' lyrics. It creates the host audio, timestamps, mouth curves and 12 additional battle verses. Run `python host_audio.py MODEL_FOLDER` with the separately obtained Kokoro v1.0 ONNX files **model_quantized.onnx**, **tokenizer.json**, **am_fenrir.bin**, **af_bella.bin**, **am_echo.bin** and **af_heart.bin** in that folder. The script also uses ONNX Runtime, espeakng-loader and phonemizer. It caches dry takes in **takes**. For edits, remove the relevant cached take before regenerating. Then rebuild the HTML.

## Tests

Run `npm run test:graphics` to check the camera path, hand geometry, gestures and secondary animation, then exercise the controls and record two live renders in Chrome. Set `SNAPS=1` to save the two recordings and screenshots.

Run `npm run test:relay` after building to test the set schedule, all roster sizes, repeating shows, dancer solos, audience voting and host overrides. Chrome also records a four-artist performance and checks saved settings and switching modes. Set `SNAPS=1` to keep the recording and screenshots.

Run `npm run test:live` after building for audience event parsing, simulated TikFinity events, local connection retry, two-window rendering, intermission, audio metering, portrait capture and battle controls. These tests do not broadcast or use a TikTok account.

Run `npm run test:duo` to check the two keyboard controls, live takeovers and mixing. Run `npm run test:cup` to play a complete three-match automatic cup and verify the advancing artists.

Run `npm run test:artists` after building to check all 48 outfit selections, color and glasses persistence, resetting an outfit, live switching, phone width, the track pin and the extended battle roster.

Run `npm test` after the web build to launch a temporary Chrome session with page network requests blocked. The motion test samples all 180 moves for discontinuities, numerical errors and foot contacts. The browser test checks the editor, routine persistence, the camera panel and movement, setlist, choreography, recording, local audio, battle and rematch. The timing checks assume a machine fast enough to play the game. For Edge set the CHANNEL environment variable to msedge.

Run `node tests/crew-ui.cjs` to check the new controls at desktop and phone widths, camera preference and a full saved routine. Run `node tests/crew.cjs` after building to record the complete Crew show as `crewCapture.webm`. The dance checks test all six solo turns, the spacing between formation targets, forward playback through ripples and energy accents.

Run `npm run test:battle` for a recorded match in Director mode with the expanded lineup. Setting SNAPS=1 also saves the recording and stills in the build directory.

Run `npm run test:youtube:offline` after building to check the local redirect, host validation, heartbeat and recovery from simulated player errors 101, 150 and 153. It also checks a full Crew director cycle, all six soloist shots, Director and One take, plus panel placement at desktop and mobile widths. It starts a temporary local server unless you set `APPURL` to a running launcher.

The optional `npm run test:youtube` check needs the local server and internet access. It plays YouTube’s developer demonstration and a music video on the wall. Set `APPURL` for a different local port or `MUSIC_IDS` for a comma-separated list of video IDs. Video availability can change. To check a full minute of real Crew Director playback against the Windows launcher, run `node tests/youtube-crew-minute.cjs`; optionally set `MUSIC_ID` to an embeddable video at least 65 seconds long. The check watches the playhead, camera, full-wall bounds and player identity. An HTML5 playback error (5) after a song has started triggers one same-player retry from the last playback time; a persistent error offers another upload or a local file. Embedding restrictions are not retried.

## Engine map

| File | Responsibility |
| --- | --- |
| src/main.js | Media transport, waveform, menus, tempo and per-frame state |
| src/relay.js | Mic Relay lineup, show controls and recording |
| src/relay-score.js | Verse order, votes, dance breaks and repeat timing |
| src/relay-audio.js | Music, spoken cues, crowd and verse playback |
| src/live.js | LIVE panel, output window, audio meter and capture lifecycle |
| src/program.js | Portrait camera, split layout and audience graphics |
| src/audience.js | Optional TikFinity connection, voting and rate-limited effects |
| src/dolly.js | One take camera path and performer tracking |
| src/pyrotechnics.js | Volumetric flames, fog, sparks and floor glows |
| src/stage-lighting.js | LED meters, speaker accents, risers and trusses |
| src/hands.js | Finger landmarks and hand poses for the ten rigs |
| src/performance.js | Vocalist gestures and damped secondary movement |
| src/engine.js | Camera movement, reflection, shadows, bloom, quality and second-camera feed |
| src/lens.js | Free camera navigation, pointer picking, zoom and saved shots |
| src/wardrobe.js | Skinned apparel, body geometry, materials and bone retargeting |
| src/hall.js | Balcony seating, audience instancing, phone lights and overhead bridge |
| src/youtube.js | Link parsing, player lifecycle and interactive video projection |
| src/video-frame.js | Stage screen dimensions and camera framing for YouTube |
| Studio.cs and serve.cjs | Windows and Node loopback servers |
| src/artists.js | Stage personas, body proportions, hair, skin, colors and outfit tuples |
| src/faces.js | Textured heads, eye and mouth targets, hair, brows and accessories |
| src/cast.js | Body and microphone assembly, jewelry and rig joints |
| src/lineup.js | Live wardrobe controls and saved selections |
| src/steps.js | The original 36 moves and nine formations |
| src/genres.js | Five themed sets, eight battle exchanges, hand support targets and floor movement |
| src/crew.js | The 36 Crew phrases with body, foot and wrist targets |
| src/director.js | Musical roles, adaptive timing and formation changes |
| src/score.js | Timing, pose blending and choreography selection |
| src/studio.js | Animated move tiles, editing, saved routines and beat alignment |
| src/effects.js | Stage confetti, air drag and illuminated floor rings |
| src/motion.js | Beat-based pose functions, IK solvers, mirrored formations and DJ |
| src/parts.js | Geometry helpers, mesh batching, surface shading and procedural maps |
| src/stage.js | Stage deck, trusses, speaker arrays, equipment and wings |
| src/gig.js | Show lights, beams, haze, crowd, sparks and ground shadows |
| src/wall.js | Screen shaders, camera cuts, art, live video and lyrics |
| src/battle.js | Match transitions, controller desk, scorecards and tournament progression |
| src/booth.js | Music cues, vocal mix, host calls and playback clock |
| src/referee.js | Beat judging, tournament pairings and announcer scripts |
| src/recorder.js | Canvas recording and direct audio capture |
| src/index.html and src/style.css | Interface markup and responsive layout |
| build.cjs | Bundling of code, audio, faces, fonts, credits and art into one HTML file |

Edit `src/artists.js` to design a look. The ten rig files contain clothing, skin and shoe data, UV coordinates, joint locations and weights. The other shoe meshes are in `assets/footwear.json`. Faces use indexed geometry in `assets/headN.json` with facial textures in `assets/faceN.jpg`. The sixteen performers vary five head bases with shape adjustments, hair and surface details. Run `node gallery.cjs artist base second third` to render portraits and the three outfit rows in Chrome, then `node guide.mjs` to rebuild the catalog. To use updated artist portraits in the UI, copy the sixteen numbered artist WebP files to assets and rebuild. This is optional.

To change a step, start at the move() function in src/steps.js. The Crew moves live in src/crew.js. The freestyle order and per-artist starting offsets live in src/score.js. Keep step indexes stable for previously saved routines. Local coordinates use metres, Y up and positive Z toward the audience. Use hand and ankle targets in root space.

The original four tracks use 96 beats each. The five genre instrumentals run for 80 beats each. Pulse Shift runs for 144 beats. Run `python pulse.py` with NumPy, SciPy and FFmpeg to regenerate its stereo MP3 and waveform. assets/envelope.json holds per-song vocal levels at 30 samples per second and waveform summaries. Each lyrics.json phrase spans two beats. The 96 BPM battle uses a four-beat countdown and 32 beats of backing, with 16 beats per voice. All audio is pre-rendered. The source archive supplies the complete runtime and its production assets.

## Movement references and credits

The choreography is an original procedural interpretation of social dance steps and battle gestures. The two-step transfers weight before the trailing foot closes. The running man raises one knee as the other foot slides back. The Reebok rocks forward and backward before a shoulder shimmy and pivot. The crew alternates those steps with chest pops, waves and kick accents.

- [STEEZY, Cabbage Patch tutorial on alternating heel lifts, arm circles and bounce](https://www.steezy.co/posts/how-to-do-the-cabbage-patch)
- [Red Bull, Basic elements of breaking](https://www.redbull.com/us-en/understand-the-basic-elements-of-breaking)
- [STEEZY, How to Do the Reebok](https://www.steezy.co/posts/how-to-do-the-reebok)
- [Howcast, How to Do the Running Man, tutorial transcript](https://thedancechannel.net/video/how-to-do-the-running-man-hip-hop-dancing-73.html)
- [Versa-Style Dance Repertory Guide, rhythm, bounce and popping](https://www.carpenterarts.org/sites/cpac/files/document/vs_generalpd_studyguide.pdf)
- [Red Bull, Juste Debout hip-hop final, battle context](https://www.redbull.com/mea-en/videos/hip-hop-final-juste-debout-2017)

See NOTICES.txt for the dependency licenses, MakeHuman asset credits and the speech model, and ARTWORK.md for the five generated stage graphics and their prompts.
